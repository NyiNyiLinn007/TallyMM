import { roundMmk } from '@/lib/saleCalculator';
import type { PromotionType } from '@/types';

export interface PromoCartLine {
  productId: string;
  categoryId?: string | null;
  quantity: number;
  unitFactor?: number;
  unitPrice: number;
  lineTotal: number; // after line item discount
}

export interface EvaluablePromotion {
  id: string;
  name: string;
  nameMm?: string | null;
  code: string | null;
  type: PromotionType;
  discountValue: number;
  minSpend?: number | null;
  buyQty?: number | null;
  getQty?: number | null;
  categoryId?: string | null;
  productId?: string | null;
  startDate: string | Date;
  endDate: string | Date;
  usageLimit?: number | null;
  usedCount?: number;
  isActive: boolean;
}

export interface AppliedPromotionResult {
  promotion: EvaluablePromotion;
  discountAmount: number;
}

export type PromoCodeFailureReason =
  | 'NOT_FOUND'
  | 'MIN_SPEND_NOT_MET'
  | 'NO_ELIGIBLE_ITEMS'
  | 'OUTPERFORMED'
  | null;

export interface PromotionEvaluationOutput {
  best: AppliedPromotionResult | null;
  codeMatched: boolean;
  matchedPromo: EvaluablePromotion | null;
  matchedPromoDiscount: number;
  codeFailureReason: PromoCodeFailureReason;
}

function getEligibleLines(
  lines: PromoCartLine[],
  promo: EvaluablePromotion
): PromoCartLine[] {
  if (promo.productId) {
    return lines.filter((l) => l.productId === promo.productId);
  }
  if (promo.categoryId) {
    return lines.filter((l) => l.categoryId === promo.categoryId);
  }
  return lines;
}

export function calculateSinglePromotionDiscount(
  lines: PromoCartLine[],
  promo: EvaluablePromotion,
  cartDiscountAmount = 0
): number {
  if (lines.length === 0) return 0;

  const totalCartNet = roundMmk(
    lines.reduce((sum, l) => sum + Math.max(0, l.lineTotal), 0)
  );
  if (totalCartNet <= 0) return 0;

  // Evaluate order-level minimum spend against post-cart-discount subtotal
  const postCartDiscountSpend = Math.max(
    0,
    roundMmk(totalCartNet - Math.max(0, roundMmk(cartDiscountAmount)))
  );

  const eligibleLines = getEligibleLines(lines, promo);
  const eligibleSubtotal = roundMmk(
    eligibleLines.reduce((sum, l) => sum + Math.max(0, l.lineTotal), 0)
  );

  switch (promo.type) {
    case 'PERCENT_OFF': {
      if (eligibleSubtotal <= 0 || promo.discountValue <= 0) return 0;
      const pct = Math.min(100, Math.max(0, promo.discountValue));
      const scaledEligibleSubtotal =
        totalCartNet > 0
          ? roundMmk((eligibleSubtotal * postCartDiscountSpend) / totalCartNet)
          : 0;
      if (scaledEligibleSubtotal <= 0) return 0;
      return roundMmk(Math.min(scaledEligibleSubtotal, (scaledEligibleSubtotal * pct) / 100));
    }
    case 'FIXED_OFF': {
      if (eligibleSubtotal <= 0 || promo.discountValue <= 0) return 0;
      const scaledEligibleSubtotal =
        totalCartNet > 0
          ? roundMmk((eligibleSubtotal * postCartDiscountSpend) / totalCartNet)
          : 0;
      if (scaledEligibleSubtotal <= 0) return 0;
      return roundMmk(Math.min(scaledEligibleSubtotal, promo.discountValue));
    }
    case 'BUY_X_GET_Y': {
      const buyQty = promo.buyQty ?? 0;
      const getQty = promo.getQty ?? 0;
      if (buyQty <= 0 || getQty <= 0 || eligibleLines.length === 0) return 0;
      const bundleSize = buyQty + getQty;
      // Normalize quantities into base units (quantity * unitFactor) and use net price per base unit
      // so multi-unit cartons cannot be exploited by 1 loose piece and line discounts cannot double-stack to 0 K.
      const normalizedLines = eligibleLines
        .map((l) => {
          const factor = l.unitFactor && l.unitFactor > 0 ? l.unitFactor : 1;
          const baseQty = Math.floor(l.quantity * factor + 1e-6);
          const netPerBaseUnit = baseQty > 0 ? l.lineTotal / baseQty : 0;
          return { lineTotal: l.lineTotal, baseQty, netPerBaseUnit };
        })
        .filter((l) => l.baseQty > 0 && l.lineTotal > 0 && l.netPerBaseUnit > 0);
      const totalEligibleBaseQty = normalizedLines.reduce((sum, l) => sum + l.baseQty, 0);
      const bundles = Math.floor(totalEligibleBaseQty / bundleSize);
      if (bundles <= 0) return 0;
      let remainingFree = bundles * getQty;
      // Discount cheapest eligible base units first (standard retail practice)
      const sortedByPrice = [...normalizedLines].sort(
        (a, b) => a.netPerBaseUnit - b.netPerBaseUnit
      );
      let totalFreeDiscount = 0;
      for (const line of sortedByPrice) {
        if (remainingFree <= 0) break;
        const takeFree = Math.min(remainingFree, line.baseQty);
        const lineDiscount = roundMmk(Math.min(line.lineTotal, takeFree * line.netPerBaseUnit));
        totalFreeDiscount += lineDiscount;
        remainingFree -= takeFree;
      }
      return roundMmk(Math.min(postCartDiscountSpend, totalFreeDiscount));
    }
    case 'MIN_SPEND_PERCENT': {
      const threshold = promo.minSpend ?? 0;
      if (postCartDiscountSpend < threshold || promo.discountValue <= 0) return 0;
      const pct = Math.min(100, Math.max(0, promo.discountValue));
      return roundMmk(Math.min(postCartDiscountSpend, (postCartDiscountSpend * pct) / 100));
    }
    case 'MIN_SPEND_FIXED': {
      const threshold = promo.minSpend ?? 0;
      if (postCartDiscountSpend < threshold || promo.discountValue <= 0) return 0;
      return roundMmk(Math.min(postCartDiscountSpend, promo.discountValue));
    }
    default:
      return 0;
  }
}

/**
 * Evaluates all active promotions against the cart and selects the
 * Best Single Discount (non-stacking) to protect store margins.
 */
export function evaluateBestPromotion(
  lines: PromoCartLine[],
  promotions: EvaluablePromotion[],
  promoCode?: string | null,
  now: Date = new Date(),
  cartDiscountAmount = 0
): PromotionEvaluationOutput {
  const normalizedCode = promoCode?.trim().toUpperCase() || '';
  let codeMatched = false;
  let matchedPromo: EvaluablePromotion | null = null;
  let matchedPromoDiscount = 0;
  let best: AppliedPromotionResult | null = null;

  for (const promo of promotions) {
    if (!promo.isActive) continue;

    const start = new Date(promo.startDate);
    const end = new Date(promo.endDate);
    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime())) continue;
    if (now < start || now > end) continue;

    if (
      promo.usageLimit !== null &&
      promo.usageLimit !== undefined &&
      (promo.usedCount ?? 0) >= promo.usageLimit
    ) {
      continue;
    }

    const pCode = promo.code?.trim().toUpperCase() || '';
    const isCodePromo = Boolean(pCode);
    if (isCodePromo) {
      if (!normalizedCode || normalizedCode !== pCode) continue;
      codeMatched = true;
      matchedPromo = promo;
    }

    const discountAmount = calculateSinglePromotionDiscount(lines, promo, cartDiscountAmount);
    if (isCodePromo) {
      matchedPromoDiscount = discountAmount;
    }
    if (discountAmount > 0) {
      const isBetter =
        !best ||
        discountAmount > best.discountAmount ||
        (discountAmount === best.discountAmount &&
          ((isCodePromo && !best.promotion.code) ||
            (promo.usageLimit == null && best.promotion.usageLimit != null && !best.promotion.code)));
      if (isBetter) {
        best = { promotion: promo, discountAmount };
      }
    }
  }

  let codeFailureReason: PromoCodeFailureReason = null;
  if (normalizedCode) {
    if (!codeMatched || !matchedPromo) {
      codeFailureReason = 'NOT_FOUND';
    } else if (matchedPromoDiscount <= 0) {
      codeFailureReason =
        matchedPromo.type === 'MIN_SPEND_PERCENT' || matchedPromo.type === 'MIN_SPEND_FIXED'
          ? 'MIN_SPEND_NOT_MET'
          : 'NO_ELIGIBLE_ITEMS';
    } else if (best && best.promotion.id !== matchedPromo.id) {
      codeFailureReason = 'OUTPERFORMED';
    }
  }

  return {
    best,
    codeMatched,
    matchedPromo,
    matchedPromoDiscount,
    codeFailureReason,
  };
}

/**
 * Re-evaluates the net total of kept items after a partial refund when a promotion was originally
 * applied, preventing scoped promo cash-drain exploits and MIN_SPEND/BUY_X_GET_Y threshold bypasses.
 */
export function computePromoAwarePartialRefund(params: {
  keptLines: PromoCartLine[];
  originalNetLinesTotal: number;
  currentSaleTotal: number;
  originalPromotionDiscount: number;
  originalOrderNonPromoDiscount: number;
  effectiveTaxMultiplier: number;
  promotion: EvaluablePromotion;
}): number {
  const {
    keptLines,
    originalNetLinesTotal,
    currentSaleTotal,
    originalPromotionDiscount,
    originalOrderNonPromoDiscount,
    effectiveTaxMultiplier,
    promotion,
  } = params;

  const keptSubtotal = roundMmk(
    keptLines.reduce((sum, l) => sum + Math.max(0, l.lineTotal), 0)
  );
  if (keptSubtotal <= 0 || currentSaleTotal <= 0) {
    return Math.max(0, roundMmk(currentSaleTotal));
  }

  const keepRatio =
    originalNetLinesTotal > 0 ? Math.min(1, keptSubtotal / originalNetLinesTotal) : 0;
  const keptNonPromoDiscount = roundMmk(
    Math.min(keptSubtotal, Math.max(0, originalOrderNonPromoDiscount) * keepRatio)
  );
  const keptPromoDiscount = Math.min(
    Math.max(0, roundMmk(originalPromotionDiscount)),
    Math.max(0, keptSubtotal - keptNonPromoDiscount),
    calculateSinglePromotionDiscount(keptLines, promotion, keptNonPromoDiscount)
  );
  const keptTaxable = Math.max(0, keptSubtotal - keptNonPromoDiscount - keptPromoDiscount);
  const keptTotal = roundMmk(keptTaxable * Math.max(1, effectiveTaxMultiplier));

  return roundMmk(Math.max(0, Math.min(currentSaleTotal, currentSaleTotal - keptTotal)));
}
