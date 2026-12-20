/**
 * High-contrast 203-DPI HTML Canvas 2D renderer for ESC/POS thermal printers.
 *
 * Why Canvas 2D rasterization?
 * Thermal ESC/POS printers do NOT have built-in Myanmar Unicode shaping fonts.
 * Rendering structured blocks onto an off-screen Canvas leverages the browser's
 * HarfBuzz/DirectWrite/CoreText shaping engine (Padauk / Noto Sans Myanmar)
 * so both English and stacked Myanmar glyphs print razor-sharp at exact
 * 58mm (384 dots) or 80mm (576 dots) thermal head widths.
 */
import {
  getPaperDotsWidth,
  rgbaToMonochromeRaster,
  type BluetoothPaperWidth,
  type MonochromeRaster,
} from '@/lib/bluetoothPrinter';
import type { ThermalBlock, ThermalTextSize } from '@/lib/thermalDocuments';

const THERMAL_FONT_FAMILY =
  "'Padauk', 'Noto Sans Myanmar', 'Myanmar Text', 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";

interface TypographyScale {
  paddingX: number;
  paddingY: number;
  sizes: Record<ThermalTextSize, number>;
  lineHeightMultiplier: number;
  blockGap: number;
}

function getScaleForPaper(paperWidth: BluetoothPaperWidth): TypographyScale {
  if (paperWidth === '58mm') {
    return {
      paddingX: 8,
      paddingY: 12,
      sizes: { xs: 18, sm: 21, md: 23, lg: 26, xl: 30 },
      lineHeightMultiplier: 1.38,
      blockGap: 5,
    };
  }
  return {
    paddingX: 12,
    paddingY: 14,
    sizes: { xs: 20, sm: 23, md: 26, lg: 30, xl: 36 },
    lineHeightMultiplier: 1.4,
    blockGap: 6,
  };
}

function buildFontString(fontSize: number, bold?: boolean): string {
  return `${bold ? 700 : 500} ${fontSize}px ${THERMAL_FONT_FAMILY}`;
}

/** Split text into grapheme clusters so Myanmar combining marks never detach across lines. */
function splitGraphemes(text: string): string[] {
  if (typeof Intl !== 'undefined' && 'Segmenter' in Intl) {
    const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
    return Array.from(segmenter.segment(text), (s) => s.segment);
  }
  return Array.from(text);
}

/**
 * Word- and grapheme-safe line wrapper for English + Myanmar strings
 * (Myanmar text often has no ASCII spaces between words, so falls back cleanly to grapheme cluster splits).
 */
function wrapTextToWidth(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
): string[] {
  const safeMax = Math.max(40, maxWidth);
  const paragraphs = text.split(/\r?\n/);
  const lines: string[] = [];

  for (const para of paragraphs) {
    if (!para) {
      lines.push('');
      continue;
    }
    if (ctx.measureText(para).width <= safeMax) {
      lines.push(para);
      continue;
    }

    const words = para.split(/(\s+)/);
    let current = '';

    for (const token of words) {
      const candidate = current + token;
      if (ctx.measureText(candidate).width <= safeMax) {
        current = candidate;
        continue;
      }

      if (current.trim().length > 0) {
        lines.push(current.trimEnd());
        current = token.trimStart();
      } else {
        current = token;
      }

      // Break single long tokens along grapheme boundaries (preserves Myanmar consonant+vowel stacks)
      if (ctx.measureText(current).width > safeMax) {
        let graphemes = splitGraphemes(current);
        while (graphemes.length > 1 && ctx.measureText(graphemes.join('')).width > safeMax) {
          let cut = graphemes.length - 1;
          while (cut > 1 && ctx.measureText(graphemes.slice(0, cut).join('')).width > safeMax) {
            cut -= 1;
          }
          lines.push(graphemes.slice(0, cut).join(''));
          graphemes = graphemes.slice(cut);
        }
        current = graphemes.join('');
      }
    }

    if (current.length > 0) {
      lines.push(current.trimEnd());
    }
  }

  return lines.length > 0 ? lines : [''];
}

function loadImageWithTimeout(src: string, timeoutMs = 2500): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    if (typeof Image === 'undefined') {
      resolve(null);
      return;
    }
    const img = new Image();
    if (!src.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    let settled = false;
    const finish = (result: HTMLImageElement | null) => {
      if (settled) return;
      settled = true;
      resolve(result);
    };
    const timer = setTimeout(() => finish(null), timeoutMs);
    img.onload = () => {
      clearTimeout(timer);
      finish(img.naturalWidth > 0 && img.naturalHeight > 0 ? img : null);
    };
    img.onerror = () => {
      clearTimeout(timer);
      finish(null);
    };
    img.src = src;
  });
}

/**
 * Apply Floyd-Steinberg dithering in-place onto a rectangular image region of an ImageData
 * so grayscale/color shop logos print cleanly without turning into solid black blocks.
 */
function applyFloydSteinbergDither(
  imageData: ImageData,
  startX: number,
  startY: number,
  regionW: number,
  regionH: number
) {
  const { data, width, height } = imageData;
  const x0 = Math.max(0, Math.floor(startX));
  const y0 = Math.max(0, Math.floor(startY));
  const x1 = Math.min(width, Math.ceil(startX + regionW));
  const y1 = Math.min(height, Math.ceil(startY + regionH));
  const w = x1 - x0;
  const h = y1 - y0;
  if (w <= 0 || h <= 0) return;

  const gray = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = ((y0 + y) * width + (x0 + x)) * 4;
      const a = data[idx + 3] / 255;
      const r = data[idx] * a + 255 * (1 - a);
      const g = data[idx + 1] * a + 255 * (1 - a);
      const b = data[idx + 2] * a + 255 * (1 - a);
      // Boost logo contrast slightly for thermal clarity
      const lum = 0.299 * r + 0.587 * g + 0.114 * b;
      gray[y * w + x] = Math.max(0, Math.min(255, (lum - 128) * 1.15 + 128));
    }
  }

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const pos = y * w + x;
      const oldVal = gray[pos];
      const newVal = oldVal < 145 ? 0 : 255;
      const err = oldVal - newVal;
      gray[pos] = newVal;

      if (x + 1 < w) gray[pos + 1] += (err * 7) / 16;
      if (y + 1 < h) {
        if (x > 0) gray[pos + w - 1] += (err * 3) / 16;
        gray[pos + w] += (err * 5) / 16;
        if (x + 1 < w) gray[pos + w + 1] += (err * 1) / 16;
      }

      const outIdx = ((y0 + y) * width + (x0 + x)) * 4;
      data[outIdx] = newVal;
      data[outIdx + 1] = newVal;
      data[outIdx + 2] = newVal;
      data[outIdx + 3] = 255;
    }
  }
}

interface ResolvedImage {
  img: HTMLImageElement;
  drawWidth: number;
  drawHeight: number;
}

/**
 * Render structured thermal blocks into a 1-bit monochrome thermal raster ready
 * for `buildEscPosJobSegments()`.
 */
export async function renderThermalBlocksToRaster(
  blocks: ThermalBlock[],
  options: {
    paperWidth: BluetoothPaperWidth;
    densityThreshold?: number;
  }
): Promise<MonochromeRaster> {
  if (typeof document === 'undefined') {
    throw new Error('Thermal canvas rendering requires a browser environment.');
  }

  // Ensure web fonts (Padauk / Inter) are ready so Myanmar shaping measures accurately
  if (document.fonts?.ready) {
    try {
      await Promise.race([document.fonts.ready, new Promise((r) => setTimeout(r, 800))]);
    } catch {
      // Proceed with fallback system fonts
    }
  }

  const dotsWidth = getPaperDotsWidth(options.paperWidth);
  const scale = getScaleForPaper(options.paperWidth);
  const contentWidth = dotsWidth - scale.paddingX * 2;

  // Preload any image blocks (e.g. shop logo)
  const imageCache = new Map<number, ResolvedImage>();
  await Promise.all(
    blocks.map(async (block, index) => {
      if (block.type !== 'image') return;
      const img = await loadImageWithTimeout(block.src);
      if (!img) return;
      const maxW = Math.round(contentWidth * (block.maxWidthRatio ?? 0.48));
      const maxH = block.maxHeight ?? (options.paperWidth === '58mm' ? 84 : 104);
      const ratio = Math.min(maxW / img.naturalWidth, maxH / img.naturalHeight, 1);
      imageCache.set(index, {
        img,
        drawWidth: Math.max(16, Math.round(img.naturalWidth * ratio)),
        drawHeight: Math.max(16, Math.round(img.naturalHeight * ratio)),
      });
    })
  );

  // Measure canvas context for Pass 1 height calculation
  const measureCanvas = document.createElement('canvas');
  measureCanvas.width = dotsWidth;
  measureCanvas.height = 10;
  const mCtx = measureCanvas.getContext('2d');
  if (!mCtx) {
    throw new Error('Could not initialize 2D canvas context for thermal printing.');
  }

  type DrawCommand = (ctx: CanvasRenderingContext2D, ditherRegions: Array<{ x: number; y: number; w: number; h: number }>) => void;
  const drawCommands: DrawCommand[] = [];
  let cursorY = scale.paddingY;

  for (let i = 0; i < blocks.length; i++) {
    const block = blocks[i];

    if (block.type === 'spacer') {
      cursorY += block.height ?? 8;
      continue;
    }

    if (block.type === 'image') {
      const resolved = imageCache.get(i);
      if (!resolved) continue;
      const drawX = Math.round((dotsWidth - resolved.drawWidth) / 2);
      const drawY = cursorY;
      drawCommands.push((ctx, ditherRegions) => {
        ctx.drawImage(resolved.img, drawX, drawY, resolved.drawWidth, resolved.drawHeight);
        ditherRegions.push({ x: drawX, y: drawY, w: resolved.drawWidth, h: resolved.drawHeight });
      });
      cursorY += resolved.drawHeight + scale.blockGap;
      continue;
    }

    if (block.type === 'divider') {
      const dividerY = cursorY + 7;
      const style = block.style ?? 'dashed';
      drawCommands.push((ctx) => {
        ctx.save();
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = style === 'solid' ? 3 : 2;
        if (style === 'dashed') {
          ctx.setLineDash([8, 6]);
        }
        ctx.beginPath();
        ctx.moveTo(scale.paddingX, dividerY);
        ctx.lineTo(dotsWidth - scale.paddingX, dividerY);
        ctx.stroke();

        if (style === 'double') {
          ctx.setLineDash([]);
          ctx.beginPath();
          ctx.moveTo(scale.paddingX, dividerY + 4);
          ctx.lineTo(dotsWidth - scale.paddingX, dividerY + 4);
          ctx.stroke();
        }
        ctx.restore();
      });
      cursorY += style === 'double' ? 18 : 15;
      continue;
    }

    if (block.type === 'banner') {
      const titleSize = scale.sizes.sm;
      const subSize = scale.sizes.xs;
      const boxPadX = 10;
      const boxPadY = 8;

      mCtx.font = buildFontString(titleSize, true);
      const titleLines = wrapTextToWidth(mCtx, block.text, contentWidth - boxPadX * 2);
      const titleLineH = Math.round(titleSize * scale.lineHeightMultiplier);

      let subLines: string[] = [];
      const subLineH = Math.round(subSize * scale.lineHeightMultiplier);
      if (block.subtext) {
        mCtx.font = buildFontString(subSize, false);
        subLines = wrapTextToWidth(mCtx, block.subtext, contentWidth - boxPadX * 2);
      }

      const boxHeight =
        boxPadY * 2 + titleLines.length * titleLineH + subLines.length * subLineH;
      const boxY = cursorY;

      drawCommands.push((ctx) => {
        ctx.save();
        ctx.strokeStyle = '#000000';
        ctx.lineWidth = 2;
        ctx.strokeRect(scale.paddingX, boxY, contentWidth, boxHeight);

        ctx.fillStyle = '#000000';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'top';
        let ty = boxY + boxPadY;
        ctx.font = buildFontString(titleSize, true);
        for (const line of titleLines) {
          ctx.fillText(line, dotsWidth / 2, ty);
          ty += titleLineH;
        }
        if (subLines.length > 0) {
          ctx.font = buildFontString(subSize, false);
          for (const line of subLines) {
            ctx.fillText(line, dotsWidth / 2, ty);
            ty += subLineH;
          }
        }
        ctx.restore();
      });

      cursorY += boxHeight + scale.blockGap + 2;
      continue;
    }

    if (block.type === 'text') {
      const fontSize = scale.sizes[block.size ?? 'sm'];
      const font = buildFontString(fontSize, block.bold);
      const lineH = Math.round(fontSize * scale.lineHeightMultiplier);
      mCtx.font = font;
      const lines = wrapTextToWidth(mCtx, block.text, contentWidth);
      const startY = cursorY;
      const align = block.align ?? 'left';

      drawCommands.push((ctx) => {
        ctx.save();
        ctx.fillStyle = '#000000';
        ctx.font = font;
        ctx.textBaseline = 'top';
        ctx.textAlign = align;
        const drawX =
          align === 'center'
            ? dotsWidth / 2
            : align === 'right'
              ? dotsWidth - scale.paddingX
              : scale.paddingX;
        lines.forEach((line, idx) => {
          ctx.fillText(line, drawX, startY + idx * lineH);
        });
        ctx.restore();
      });

      cursorY += lines.length * lineH + scale.blockGap;
      continue;
    }

    if (block.type === 'kv') {
      const fontSize = scale.sizes[block.size ?? 'sm'];
      const font = buildFontString(fontSize, block.bold);
      const lineH = Math.round(fontSize * scale.lineHeightMultiplier);
      const indent = block.indent ?? 0;
      const gap = 10;

      mCtx.font = font;
      const rightWidth = Math.ceil(mCtx.measureText(block.right).width);
      const availableForLeft = contentWidth - indent - rightWidth - gap;
      const startY = cursorY;

      if (availableForLeft >= 96) {
        const leftLines = wrapTextToWidth(mCtx, block.left, availableForLeft);
        drawCommands.push((ctx) => {
          ctx.save();
          ctx.fillStyle = '#000000';
          ctx.font = font;
          ctx.textBaseline = 'top';
          ctx.textAlign = 'left';
          leftLines.forEach((line, idx) => {
            ctx.fillText(line, scale.paddingX + indent, startY + idx * lineH);
          });
          ctx.textAlign = 'right';
          ctx.fillText(block.right, dotsWidth - scale.paddingX, startY);
          ctx.restore();
        });
        cursorY += leftLines.length * lineH + scale.blockGap;
      } else {
        // Right value is wide (e.g. long timestamp or invoice # on 58mm): stack cleanly without overlap
        const leftLines = wrapTextToWidth(mCtx, block.left, contentWidth - indent);
        const rightLines = wrapTextToWidth(mCtx, block.right, contentWidth - indent);
        drawCommands.push((ctx) => {
          ctx.save();
          ctx.fillStyle = '#000000';
          ctx.font = font;
          ctx.textBaseline = 'top';
          ctx.textAlign = 'left';
          leftLines.forEach((line, idx) => {
            ctx.fillText(line, scale.paddingX + indent, startY + idx * lineH);
          });
          ctx.textAlign = 'right';
          rightLines.forEach((line, idx) => {
            ctx.fillText(line, dotsWidth - scale.paddingX, startY + (leftLines.length + idx) * lineH);
          });
          ctx.restore();
        });
        cursorY += (leftLines.length + rightLines.length) * lineH + scale.blockGap;
      }
    }
  }

  const totalHeight = Math.max(24, Math.ceil(cursorY + scale.paddingY));

  const canvas = document.createElement('canvas');
  canvas.width = dotsWidth;
  canvas.height = totalHeight;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Could not initialize thermal output canvas.');
  }

  // Crisp pure-white background
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, dotsWidth, totalHeight);

  const ditherRegions: Array<{ x: number; y: number; w: number; h: number }> = [];
  for (const cmd of drawCommands) {
    cmd(ctx, ditherRegions);
  }

  const imageData = ctx.getImageData(0, 0, dotsWidth, totalHeight);
  for (const region of ditherRegions) {
    applyFloydSteinbergDither(imageData, region.x, region.y, region.w, region.h);
  }

  return rgbaToMonochromeRaster(
    imageData.data,
    dotsWidth,
    totalHeight,
    options.densityThreshold ?? 165
  );
}
