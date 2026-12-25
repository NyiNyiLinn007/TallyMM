/**
 * TallyMM Telegram Support & AI Assistant Bot Service (@tallymm_bot).
 *
 * Security & Reliability Hardening:
 * - Strict anchored `[#CID:<positive_id>]` + `reply_to_message.from?.is_bot` verification
 *   + untrusted input neutralization preventing arbitrary chat relay injection.
 * - Per-chat DB rate limits on AI Q&A (fail-closed), /support relay, and callback queries,
 *   plus cross-instance `update_id` deduplication.
 * - Gemini API key transmitted via `x-goog-api-key` header (never URL query strings).
 * - Admin alerts scheduled via Next.js `after()` so user API mutations return immediately.
 */
import { after } from 'next/server';
import { getAllPlanConfigs, getPlatformConfig } from '@/lib/planCache';
import { resolveEffectiveTrialOffer } from '@/lib/planHelpers';
import { consumeRateLimit } from '@/lib/rateLimit';
import {
  buildBillingGateTelegramMessage,
  buildBillingInfoTelegramMessage,
  buildLivePricingTelegramMessage,
  buildMenuTopicMessage,
  buildTelegramSystemPrompt,
  buildWelcomeTelegramMessage,
  createTelegramBillingSwitchToken,
  escapeTelegramHtml,
  extractAdminReplyTargetChatId,
  isBillingInfoRequest,
  parseImageDataUrl,
  sanitizeTelegramRelayText,
  verifyTelegramBillingToken,
  type BillingQrProvider,
} from '@/lib/telegramKnowledge';

const TELEGRAM_API_BASE = 'https://api.telegram.org';
const GEMINI_API_BASE = 'https://generativelanguage.googleapis.com/v1beta/models';

export interface TelegramUser {
  id: number;
  is_bot?: boolean;
  first_name?: string;
  last_name?: string;
  username?: string;
}

export interface TelegramChat {
  id: number;
  type: 'private' | 'group' | 'supergroup' | 'channel' | string;
}

export interface TelegramMessage {
  message_id: number;
  from?: TelegramUser;
  chat: TelegramChat;
  text?: string;
  caption?: string;
  photo?: unknown[];
  document?: unknown;
  reply_to_message?: {
    message_id: number;
    from?: TelegramUser;
    text?: string;
    caption?: string;
  };
}

export interface TelegramCallbackQuery {
  id: string;
  from: TelegramUser;
  message?: TelegramMessage;
  data?: string;
}

export interface TelegramUpdate {
  update_id: number;
  message?: TelegramMessage;
  callback_query?: TelegramCallbackQuery;
}

interface InlineButton {
  text: string;
  callback_data?: string;
  url?: string;
}

const MAIN_MENU_KEYBOARD: InlineButton[][] = [
  [
    { text: '💰 ဈေးနှုန်းနှင့် Plan များ', callback_data: 'menu:pricing' },
    { text: '💳 ငွေလွှဲအကောင့်နှင့် QR', callback_data: 'menu:billing' },
  ],
  [
    { text: '🚀 စတင်အသုံးပြုနည်း', callback_data: 'menu:quickstart' },
    { text: '🛒 POS / Shift / အမြတ်', callback_data: 'menu:pos' },
  ],
  [
    { text: '🖨️ Bluetooth ပရင်တာ', callback_data: 'menu:printer' },
    { text: '📱 ဘားကုဒ်စကင်နာ', callback_data: 'menu:scanner' },
  ],
  [
    { text: '📖 User Guide', callback_data: 'menu:guide' },
    { text: '👨‍💻 Admin ဆက်သွယ်ရန်', callback_data: 'menu:contact' },
  ],
  [
    { text: '🌐 tallymm.shop ဖွင့်ရန်', url: 'https://tallymm.shop' },
  ],
];

const PRICING_FOOTER_KEYBOARD: InlineButton[][] = [
  [
    { text: '💳 ငွေလွှဲအကောင့်နှင့် QR ရယူမည်', callback_data: 'menu:billing' },
  ],
  [
    { text: '📋 မီနူး (Menu)', callback_data: 'menu:home' },
    { text: '👨‍💻 Admin ဆက်သွယ်ရန်', callback_data: 'menu:contact' },
  ],
];

const BILLING_GATE_KEYBOARD: InlineButton[][] = [
  [
    { text: '🌐 tallymm.shop/billing ဖွင့်ရန်', url: 'https://tallymm.shop/billing' },
  ],
  [
    { text: '💰 ဈေးနှုန်းများ', callback_data: 'menu:pricing' },
    { text: '👨‍💻 Admin ဆက်သွယ်ရန်', callback_data: 'menu:contact' },
    { text: '📋 မီနူး', callback_data: 'menu:home' },
  ],
];

function buildVerifiedBillingKeyboard(
  provider: BillingQrProvider,
  storeTag: string,
  platform: Awaited<ReturnType<typeof getPlatformConfig>>
): InlineButton[][] {
  const rows: InlineButton[][] = [
    [{ text: '🌐 /billing တွင် Slip တင်မည်', url: 'https://tallymm.shop/billing' }],
  ];

  // Offer 1-tap switch to the sibling provider using a fresh signed callback token (`<= 56` bytes)
  if (provider === 'KBZPAY' && (platform.wavePayName || platform.wavePayPhone || platform.wavePayQrImage)) {
    const waveToken = createTelegramBillingSwitchToken({ provider: 'WAVEPAY', storeTag });
    if (waveToken) {
      rows.push([{ text: '💛 WavePay အကောင့်နှင့် QR ကြည့်မည်', callback_data: `bq:${waveToken}` }]);
    }
  } else if (provider === 'WAVEPAY' && (platform.kbzPayName || platform.kbzPayPhone || platform.kbzPayQrImage)) {
    const kbzToken = createTelegramBillingSwitchToken({ provider: 'KBZPAY', storeTag });
    if (kbzToken) {
      rows.push([{ text: '💙 KBZPay အကောင့်နှင့် QR ကြည့်မည်', callback_data: `bq:${kbzToken}` }]);
    }
  }

  rows.push([
    { text: '💰 ဈေးနှုန်းများ', callback_data: 'menu:pricing' },
    { text: '👨‍💻 Admin ဆက်သွယ်ရန်', callback_data: 'menu:contact' },
    { text: '📋 မီနူး', callback_data: 'menu:home' },
  ]);

  return rows;
}

const COMPACT_FOOTER_KEYBOARD: InlineButton[][] = [
  [
    { text: '📋 မီနူး (Menu)', callback_data: 'menu:home' },
    { text: '💳 ငွေလွှဲ QR', callback_data: 'menu:billing' },
    { text: '👨‍💻 Admin ဆက်သွယ်ရန်', callback_data: 'menu:contact' },
  ],
];

function getBotToken(): string | null {
  return process.env.TELEGRAM_BOT_TOKEN?.trim() || null;
}

function getAdminChatId(): string | null {
  return process.env.TELEGRAM_ADMIN_CHAT_ID?.trim() || null;
}

function stripTelegramHtmlToPlain(html: string): string {
  return html
    .replace(/<[^>]+>/g, '')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&');
}

async function callTelegramApi(
  method: string,
  payload: Record<string, unknown>,
  timeoutMs = 5000
): Promise<{ ok: boolean; status: number }> {
  const token = getBotToken();
  if (!token) return { ok: false, status: 0 };

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${TELEGRAM_API_BASE}/bot${token}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    return { ok: res.ok, status: res.status };
  } catch (err) {
    console.error(`[Telegram] ${method} failed:`, err instanceof Error ? err.message : err);
    return { ok: false, status: 0 };
  } finally {
    clearTimeout(timer);
  }
}

export async function sendTelegramHtmlMessage(
  chatId: number | string,
  htmlText: string,
  inlineKeyboard?: InlineButton[][],
  timeoutMs = 5000
): Promise<boolean> {
  const truncated = htmlText.length > 3900 ? `${htmlText.slice(0, 3890)}…` : htmlText;
  const payload: Record<string, unknown> = {
    chat_id: chatId,
    text: truncated,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    ...(inlineKeyboard ? { reply_markup: { inline_keyboard: inlineKeyboard } } : {}),
  };

  const result = await callTelegramApi('sendMessage', payload, timeoutMs);
  if (result.ok) return true;

  // Only retry as plain text on HTTP 400 (malformed HTML entity/tag); never double-wait on timeouts/5xx/429
  if (result.status !== 400) return false;

  const fallback = await callTelegramApi(
    'sendMessage',
    {
      chat_id: chatId,
      text: stripTelegramHtmlToPlain(truncated),
      disable_web_page_preview: true,
      ...(inlineKeyboard ? { reply_markup: { inline_keyboard: inlineKeyboard } } : {}),
    },
    timeoutMs
  );
  return fallback.ok;
}

/**
 * Send a base64 image data URL (`png`/`jpeg` via `sendPhoto`; `webp` fallback via `sendDocument`)
 * directly to a Telegram chat with an optional HTML caption.
 */
async function sendTelegramPhotoFromDataUrl(
  chatId: number | string,
  dataUrl: string | null | undefined,
  captionHtml: string,
  baseFilename: string,
  timeoutMs = 9000
): Promise<boolean> {
  const token = getBotToken();
  if (!token) return false;

  const parsed = parseImageDataUrl(dataUrl);
  if (!parsed) return false;

  // Telegram Bot API `sendPhoto` rejects WebP with IMAGE_PROCESS_FAILED; use `sendDocument` fallback for WebP
  const useDocument = parsed.mimeType === 'image/webp';
  const method = useDocument ? 'sendDocument' : 'sendPhoto';
  const fieldName = useDocument ? 'document' : 'photo';

  const form = new FormData();
  form.append('chat_id', String(chatId));
  form.append('caption', captionHtml.slice(0, 1000));
  form.append('parse_mode', 'HTML');
  form.append(
    fieldName,
    new Blob([Uint8Array.from(parsed.buffer)], { type: parsed.mimeType }),
    `${baseFilename}.${parsed.extension}`
  );

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${TELEGRAM_API_BASE}/bot${token}/${method}`, {
      method: 'POST',
      body: form,
      signal: controller.signal,
    });
    if (!res.ok) {
      const errBody = await res.text().catch(() => '');
      console.error(`[Telegram] ${method} HTTP ${res.status}:`, errBody.slice(0, 200));
    }
    return res.ok;
  } catch (err) {
    console.error(`[Telegram] ${method} failed:`, err instanceof Error ? err.message : err);
    return false;
  } finally {
    clearTimeout(timer);
  }
}

async function sendBillingGateMessage(
  chatId: number,
  reason: 'UNAUTHENTICATED' | 'EXPIRED'
): Promise<void> {
  const platform = await getPlatformConfig();
  await sendTelegramHtmlMessage(
    chatId,
    buildBillingGateTelegramMessage(reason, platform),
    BILLING_GATE_KEYBOARD,
    5000
  );
}

async function sendVerifiedBillingInfoWithQr(params: {
  chatId: number;
  from?: TelegramUser;
  provider: BillingQrProvider;
  storeTag: string;
}): Promise<void> {
  const { chatId, from, provider, storeTag } = params;

  // Fail-closed per-chat rate limit (5 requests per 10 minutes) protecting bot photo upload quota
  try {
    const rate = await consumeRateLimit(`tg:bill:${chatId}`, {
      limit: 5,
      windowMs: 10 * 60_000,
    });
    if (!rate.allowed) {
      await sendTelegramHtmlMessage(
        chatId,
        `⏳ ငွေလွှဲအချက်အလက် တောင်းယူမှုများနေပါသဖြင့် ${Math.max(1, Math.ceil(rate.retryAfterSeconds / 60))} မိနစ်ခန့် စောင့်ပြီး ထပ်မံတောင်းယူပေးပါ။`,
        COMPACT_FOOTER_KEYBOARD
      );
      return;
    }
  } catch (err) {
    console.error('[Telegram] Billing QR rate limit failed (fail-closed):', err);
    await sendTelegramHtmlMessage(
      chatId,
      `⚠️ ခဏအကြာ ထပ်မံကြိုးစားပေးပါ သို့မဟုတ် /support ဖြင့် Admin ထံ ဆက်သွယ်ပေးပါ။`,
      COMPACT_FOOTER_KEYBOARD
    );
    return;
  }

  // Always bypass 60s in-memory cache for payment accounts/QR so Admin changes apply with 0s staleness
  const [plans, platform] = await Promise.all([
    getAllPlanConfigs({ bypassCache: true }),
    getPlatformConfig({ bypassCache: true }),
  ]);

  const keyboard = buildVerifiedBillingKeyboard(provider, storeTag, platform);
  await sendTelegramHtmlMessage(
    chatId,
    buildBillingInfoTelegramMessage(plans, platform, provider),
    keyboard,
    6000
  );

  const sendKbz = (provider === 'ALL' || provider === 'KBZPAY') && Boolean(platform.kbzPayQrImage);
  const sendWave = (provider === 'ALL' || provider === 'WAVEPAY') && Boolean(platform.wavePayQrImage);

  let anyQrFailed = false;
  if (sendKbz) {
    const kbzCaption = [
      `📲 <b>KBZPay QR — TallyMM</b>`,
      ...(platform.kbzPayName ? [`👤 ${escapeTelegramHtml(platform.kbzPayName)}`] : []),
      ...(platform.kbzPayPhone ? [`📞 <code>${escapeTelegramHtml(platform.kbzPayPhone)}</code>`] : []),
    ].join('\n');
    const ok = await sendTelegramPhotoFromDataUrl(chatId, platform.kbzPayQrImage, kbzCaption, 'tallymm-kbzpay-qr');
    if (!ok) anyQrFailed = true;
  }

  if (sendWave) {
    const waveCaption = [
      `📲 <b>WavePay QR — TallyMM</b>`,
      ...(platform.wavePayName ? [`👤 ${escapeTelegramHtml(platform.wavePayName)}`] : []),
      ...(platform.wavePayPhone ? [`📞 <code>${escapeTelegramHtml(platform.wavePayPhone)}</code>`] : []),
    ].join('\n');
    const ok = await sendTelegramPhotoFromDataUrl(chatId, platform.wavePayQrImage, waveCaption, 'tallymm-wavepay-qr');
    if (!ok) anyQrFailed = true;
  }

  if (anyQrFailed) {
    await sendTelegramHtmlMessage(
      chatId,
      `⚠️ QR ပုံ ပေးပို့မှု ယာယီနှောင့်နှေးနေပါသည်။ အထက်ပါ ဖုန်းနံပါတ်ဖြင့် တိုက်ရိုက်ငွေလွှဲနိုင်ပြီး လိုအပ်ပါက <code>/support</code> ဖြင့် ဆက်သွယ်နိုင်ပါသည်။`,
      COMPACT_FOOTER_KEYBOARD
    );
  }

  // Non-blocking Admin audit alert (skip if Admin is testing with own chat)
  const adminChatId = getAdminChatId();
  if (adminChatId && String(chatId) !== adminChatId) {
    const sender = escapeTelegramHtml(formatSenderDisplay(from));
    notifyAdminTelegram(
      [
        `💳 <b>Billing QR Requested (Verified Store)</b>`,
        `👤 ${sender} (<code>${chatId}</code>)`,
        `🏦 Provider: <b>${provider}</b> • StoreTag: <code>${storeTag}</code>`,
      ].join('\n')
    );
  }
}

/**
 * Non-blocking real-time Admin alert via @tallymm_bot.
 * Uses Next.js `after()` so API responses return immediately without waiting on Telegram HTTP latency.
 */
export function notifyAdminTelegram(htmlText: string): void {
  const adminChatId = getAdminChatId();
  if (!adminChatId || !getBotToken()) return;

  const safeHtml = sanitizeTelegramRelayText(htmlText);
  const task = async () => {
    try {
      await sendTelegramHtmlMessage(adminChatId, safeHtml, undefined, 3500);
    } catch {
      // Never let notification failures affect core business mutations
    }
  };

  try {
    after(task);
  } catch {
    // Fallback when invoked outside Next.js request scope (e.g., scripts or tests)
    void task();
  }
}

async function askGeminiSupport(
  question: string,
  systemPrompt: string
): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const primaryModel = process.env.GEMINI_MODEL?.trim() || 'gemini-flash-latest';
  const attempts: Array<{ model: string; timeoutMs: number }> =
    primaryModel === 'gemini-flash-lite-latest'
      ? [{ model: primaryModel, timeoutMs: 8000 }]
      : [
          { model: primaryModel, timeoutMs: 8000 },
          { model: 'gemini-flash-lite-latest', timeoutMs: 6000 },
        ];

  for (const { model, timeoutMs } of attempts) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const url = `${GEMINI_API_BASE}/${encodeURIComponent(model)}:generateContent`;
      const res = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey,
        },
        body: JSON.stringify({
          systemInstruction: {
            parts: [{ text: systemPrompt }],
          },
          contents: [
            {
              role: 'user',
              parts: [{ text: question.slice(0, 1500) }],
            },
          ],
          generationConfig: {
            temperature: 0.3,
            maxOutputTokens: 700,
          },
        }),
        signal: controller.signal,
      });

      if (!res.ok) {
        console.error(`[Telegram AI] Gemini ${model} HTTP ${res.status}`);
        continue;
      }

      const data = (await res.json()) as {
        candidates?: Array<{
          content?: { parts?: Array<{ text?: string }> };
        }>;
      };
      const text = data.candidates?.[0]?.content?.parts
        ?.map((p) => p.text ?? '')
        .join('')
        .trim();
      if (text) return text;
    } catch (err) {
      console.error(`[Telegram AI] Gemini ${model} error:`, err instanceof Error ? err.message : err);
    } finally {
      clearTimeout(timer);
    }
  }

  return null;
}

function formatSenderDisplay(from?: TelegramUser): string {
  if (!from) return 'Customer';
  const fullName = [from.first_name, from.last_name].filter(Boolean).join(' ').trim();
  const handle = from.username ? ` (@${from.username})` : '';
  return sanitizeTelegramRelayText(`${fullName || 'Customer'}${handle}`);
}

async function handleCustomerSupportRelay(
  chatId: number,
  from: TelegramUser | undefined,
  body: string
): Promise<void> {
  const adminChatId = getAdminChatId();
  const trimmed = body.trim();
  if (!trimmed) {
    const platform = await getPlatformConfig();
    await sendTelegramHtmlMessage(
      chatId,
      buildMenuTopicMessage('contact', platform),
      COMPACT_FOOTER_KEYBOARD
    );
    return;
  }

  // Rate-limit customer support relay (fail-closed) to protect Admin chat from spam floods
  try {
    const rate = await consumeRateLimit(`tg:sup:${chatId}`, {
      limit: 5,
      windowMs: 10 * 60_000,
    });
    if (!rate.allowed) {
      await sendTelegramHtmlMessage(
        chatId,
        `⏳ Admin ထံ စာပို့မှုများနေပါသဖြင့် ${Math.max(1, Math.ceil(rate.retryAfterSeconds / 60))} မိနစ်ခန့် စောင့်ပြီး ထပ်ပို့ပေးပါ။`,
        COMPACT_FOOTER_KEYBOARD
      );
      return;
    }
  } catch (err) {
    console.error('[Telegram] Support relay rate limit failed:', err);
    await sendTelegramHtmlMessage(
      chatId,
      `⚠️ ခဏအကြာ ထပ်မံကြိုးစားပေးပါ သို့မဟုတ် support@tallymm.shop သို့ အီးမေးလ်ပို့ပေးပါ။`,
      COMPACT_FOOTER_KEYBOARD
    );
    return;
  }

  if (!adminChatId) {
    const platform = await getPlatformConfig();
    await sendTelegramHtmlMessage(
      chatId,
      `🙏 ကျေးဇူးတင်ပါတယ်။ လက်ရှိ Admin live relay မချိတ်ဆက်ရသေးပါသဖြင့် <b>${escapeTelegramHtml(platform.supportEmail || 'support@tallymm.shop')}</b> သို့မဟုတ် Dashboard ရှိ <b>Send Feedback (/feedback)</b> မှ ဆက်သွယ်ပေးပါ။`,
      COMPACT_FOOTER_KEYBOARD
    );
    return;
  }

  const sender = escapeTelegramHtml(formatSenderDisplay(from));
  const safeBody = escapeTelegramHtml(sanitizeTelegramRelayText(trimmed.slice(0, 2000)));

  const adminMsg = [
    `📩 <b>TallyMM Customer Support Message</b>`,
    `[#CID:${chatId}]`,
    `👤 <b>From:</b> ${sender}`,
    ``,
    safeBody,
    ``,
    `<i>↩️ ဤစာကို Reply ပြန်လိုက်ရုံဖြင့် ဖောက်သည်ဆီ Bot မှတစ်ဆင့် တိုက်ရိုက်ပြန်ပို့ပေးပါမည်။</i>`,
  ].join('\n');

  const sent = await sendTelegramHtmlMessage(adminChatId, adminMsg);
  if (sent) {
    await sendTelegramHtmlMessage(
      chatId,
      `✅ <b>သင့်စာကို TallyMM Admin ထံ ပေးပို့ပြီးပါပြီ!</b>\n\nAdmin မှ ဤ Bot မှတစ်ဆင့် အမြန်ဆုံး ပြန်လည်ဖြေကြားပေးပါမည်။`,
      COMPACT_FOOTER_KEYBOARD
    );
  } else {
    await sendTelegramHtmlMessage(
      chatId,
      `⚠️ လောလောဆယ် Admin ထံ ပေးပို့၍ မရပါ။ support@tallymm.shop သို့ အီးမေးလ်ပို့ပေးပါ။`,
      COMPACT_FOOTER_KEYBOARD
    );
  }
}

async function handleCallbackQuery(query: TelegramCallbackQuery): Promise<void> {
  await callTelegramApi('answerCallbackQuery', { callback_query_id: query.id }, 3000);

  if (query.from?.is_bot) return;
  if (query.message?.chat.type !== 'private') return;

  const chatId = query.message?.chat.id;
  if (!chatId || !query.data) return;

  try {
    const rate = await consumeRateLimit(`tg:cb:${chatId}`, {
      limit: 30,
      windowMs: 60_000,
    });
    if (!rate.allowed) return;
  } catch {
    return;
  }

  // Signed callback token allowing verified Store Owners to switch KBZPay <-> WavePay QR
  if (query.data.startsWith('bq:')) {
    const token = query.data.slice(3);
    const verified = verifyTelegramBillingToken(token);
    if (!verified.valid) {
      await sendBillingGateMessage(chatId, verified.reason === 'EXPIRED' ? 'EXPIRED' : 'UNAUTHENTICATED');
      return;
    }
    await sendVerifiedBillingInfoWithQr({
      chatId,
      from: query.from,
      provider: verified.provider,
      storeTag: verified.storeTag,
    });
    return;
  }

  const [plans, platform] = await Promise.all([
    getAllPlanConfigs(),
    getPlatformConfig(),
  ]);
  const offer = resolveEffectiveTrialOffer(platform, plans);

  switch (query.data) {
    case 'menu:home':
      await sendTelegramHtmlMessage(
        chatId,
        buildWelcomeTelegramMessage(offer.canSelfRegister ? offer.days : 0),
        MAIN_MENU_KEYBOARD
      );
      return;
    case 'menu:pricing':
      await sendTelegramHtmlMessage(
        chatId,
        buildLivePricingTelegramMessage(plans, platform),
        PRICING_FOOTER_KEYBOARD
      );
      return;
    case 'menu:billing':
      await sendBillingGateMessage(chatId, 'UNAUTHENTICATED');
      return;
    case 'menu:quickstart':
      await sendTelegramHtmlMessage(
        chatId,
        buildMenuTopicMessage('quickstart', platform),
        COMPACT_FOOTER_KEYBOARD
      );
      return;
    case 'menu:printer':
      await sendTelegramHtmlMessage(
        chatId,
        buildMenuTopicMessage('printer', platform),
        COMPACT_FOOTER_KEYBOARD
      );
      return;
    case 'menu:scanner':
      await sendTelegramHtmlMessage(
        chatId,
        buildMenuTopicMessage('scanner', platform),
        COMPACT_FOOTER_KEYBOARD
      );
      return;
    case 'menu:pos':
      await sendTelegramHtmlMessage(
        chatId,
        buildMenuTopicMessage('pos', platform),
        COMPACT_FOOTER_KEYBOARD
      );
      return;
    case 'menu:guide':
      await sendTelegramHtmlMessage(
        chatId,
        buildMenuTopicMessage('guide', platform),
        COMPACT_FOOTER_KEYBOARD
      );
      return;
    case 'menu:contact':
      await sendTelegramHtmlMessage(
        chatId,
        buildMenuTopicMessage('contact', platform),
        COMPACT_FOOTER_KEYBOARD
      );
      return;
    default:
      await sendTelegramHtmlMessage(
        chatId,
        buildWelcomeTelegramMessage(offer.canSelfRegister ? offer.days : 0),
        MAIN_MENU_KEYBOARD
      );
  }
}

async function handleTextMessage(msg: TelegramMessage): Promise<void> {
  if (msg.from?.is_bot) return;
  if (msg.chat.type !== 'private') return;

  const chatId = msg.chat.id;
  const rawText = (msg.text || msg.caption || '').trim();

  if (!rawText) {
    if (msg.photo || msg.document) {
      await sendTelegramHtmlMessage(
        chatId,
        `📎 ဓာတ်ပုံ/ဖိုင် ပို့လိုပါက ငွေလွှဲစလစ်အတွက် <b>https://tallymm.shop/billing</b> မှ တိုက်ရိုက်တင်နိုင်ပြီး၊ Admin ထံ မေးမြန်းလိုပါက <code>/support သင့်မေးခွန်း</code> ဖြင့် စာသားပို့ပေးပါ။`,
        COMPACT_FOOTER_KEYBOARD
      );
    }
    return;
  }

  const adminChatId = getAdminChatId();

  // 1. Admin 1-tap reply relay back to customer (strict bot-authored message + anchored header check)
  if (
    adminChatId &&
    String(chatId) === adminChatId &&
    msg.reply_to_message?.from?.is_bot === true
  ) {
    const repliedText = msg.reply_to_message.text || msg.reply_to_message.caption || '';
    const targetChatId = extractAdminReplyTargetChatId(repliedText);
    if (targetChatId) {
      const ok = await sendTelegramHtmlMessage(
        targetChatId,
        `👨‍💻 <b>TallyMM Support မှ ပြန်ကြားချက်:</b>\n\n${escapeTelegramHtml(rawText)}\n\n<i>ထပ်မေးလိုပါက /support ဖြင့် စာပို့နိုင်ပါသည်။</i>`
      );
      await sendTelegramHtmlMessage(
        chatId,
        ok
          ? `✅ ဖောက်သည် (<code>${targetChatId}</code>) ဆီ ပြန်ကြားချက် ပို့ပြီးပါပြီ။`
          : `⚠️ ဖောက်သည် (<code>${targetChatId}</code>) ဆီ ပို့၍မရပါ (Bot ကို block ထားနိုင်ပါသည်)။`
      );
      return;
    }
  }

  // 2. Utility & menu commands (preserve exact case of commandArg for cryptographic tokens)
  const rawParts = rawText.split(/\s+/);
  const command = rawParts[0].toLowerCase().replace(/@tallymm_bot$/i, '');
  const commandArg = (rawParts[1] || '').trim();

  if (command === '/myid') {
    await sendTelegramHtmlMessage(
      chatId,
      `🆔 Your Telegram Chat ID: <code>${chatId}</code>`
    );
    return;
  }

  // Signed deep link from authenticated https://tallymm.shop/billing (`t.me/tallymm_bot?start=bill_...`)
  if (command === '/start' && commandArg.toLowerCase().startsWith('bill_')) {
    const verified = verifyTelegramBillingToken(commandArg);
    if (!verified.valid) {
      await sendBillingGateMessage(chatId, verified.reason === 'EXPIRED' ? 'EXPIRED' : 'UNAUTHENTICATED');
      return;
    }
    await sendVerifiedBillingInfoWithQr({
      chatId,
      from: msg.from,
      provider: verified.provider,
      storeTag: verified.storeTag,
    });
    return;
  }

  // Unverified direct billing commands or legacy unsigned deep links -> show gated /billing instructions
  if (
    (command === '/start' && /^(billing|pay|qr|bill)$/i.test(commandArg)) ||
    command === '/billing' ||
    command === '/bill' ||
    command === '/pay' ||
    command === '/qr'
  ) {
    await sendBillingGateMessage(chatId, 'UNAUTHENTICATED');
    return;
  }

  if (command === '/start' || command === '/menu' || command === '/help') {
    const [plans, platform] = await Promise.all([
      getAllPlanConfigs(),
      getPlatformConfig(),
    ]);
    const offer = resolveEffectiveTrialOffer(platform, plans);
    await sendTelegramHtmlMessage(
      chatId,
      buildWelcomeTelegramMessage(offer.canSelfRegister ? offer.days : 0),
      MAIN_MENU_KEYBOARD
    );
    return;
  }

  if (command === '/pricing' || command === '/price' || command === '/plans') {
    const [plans, platform] = await Promise.all([
      getAllPlanConfigs(),
      getPlatformConfig(),
    ]);
    await sendTelegramHtmlMessage(
      chatId,
      buildLivePricingTelegramMessage(plans, platform),
      PRICING_FOOTER_KEYBOARD
    );
    return;
  }

  if (command === '/guide' || command === '/manual') {
    const platform = await getPlatformConfig();
    await sendTelegramHtmlMessage(
      chatId,
      buildMenuTopicMessage('guide', platform),
      COMPACT_FOOTER_KEYBOARD
    );
    return;
  }

  if (command === '/support' || command === '/admin') {
    const supportBody = rawText.replace(/^\/(support|admin)(?:@tallymm_bot)?\s*/i, '');
    await handleCustomerSupportRelay(chatId, msg.from, supportBody);
    return;
  }

  // If user directly replied to the bot's contact prompt, treat it as a support message
  if (
    msg.reply_to_message?.from?.is_bot === true &&
    msg.reply_to_message.text &&
    msg.reply_to_message.text.includes('Admin ထံ တိုက်ရိုက်ဆက်သွယ်ရန်')
  ) {
    await handleCustomerSupportRelay(chatId, msg.from, rawText);
    return;
  }

  // 2.5. Direct billing/payment QR request in natural English or Myanmar -> gated instructions (never leak phone/QR publicly)
  if (isBillingInfoRequest(rawText)) {
    await sendBillingGateMessage(chatId, 'UNAUTHENTICATED');
    return;
  }

  // 3. Free-text AI Q&A (Fail-closed per-chat DB rate limit)
  try {
    const rate = await consumeRateLimit(`tg:ai:${chatId}`, {
      limit: 20,
      windowMs: 10 * 60_000,
    });
    if (!rate.allowed) {
      await sendTelegramHtmlMessage(
        chatId,
        `⏳ မေးခွန်းများစွာ ဆက်တိုက်မေးထားပါသဖြင့် ${Math.max(1, Math.ceil(rate.retryAfterSeconds / 60))} မိနစ်ခန့် စောင့်ပြီး ထပ်မေးပေးပါ (သို့မဟုတ် အောက်ပါ မီနူးခလုတ်များကို အသုံးပြုနိုင်ပါသည်)။`,
        MAIN_MENU_KEYBOARD
      );
      return;
    }
  } catch (err) {
    console.error('[Telegram] AI rate limit failed (fail-closed):', err);
    await sendTelegramHtmlMessage(
      chatId,
      `🙏 လောလောဆယ် AI အဖြေပေးစနစ် ယာယီမအားလပ်ပါ။ အောက်ပါ မီနူးခလုတ်များမှ အချက်အလက်များ ကြည့်နိုင်ပါသည်။`,
      MAIN_MENU_KEYBOARD
    );
    return;
  }

  await callTelegramApi('sendChatAction', { chat_id: chatId, action: 'typing' }, 2500);

  const [plans, platform] = await Promise.all([
    getAllPlanConfigs(),
    getPlatformConfig(),
  ]);
  const systemPrompt = buildTelegramSystemPrompt(plans, platform);
  const aiAnswer = await askGeminiSupport(rawText, systemPrompt);

  if (aiAnswer) {
    await sendTelegramHtmlMessage(
      chatId,
      escapeTelegramHtml(aiAnswer),
      COMPACT_FOOTER_KEYBOARD
    );
    return;
  }

  // Graceful fallback if Gemini is temporarily busy/unreachable
  await sendTelegramHtmlMessage(
    chatId,
    [
      `🙏 လောလောဆယ် AI အဖြေပေးစနစ် အလုပ်များနေပါသည်။ အောက်ပါခလုတ်များမှ အချက်အလက်များ ချက်ချင်းကြည့်နိုင်သလို Admin ထံ <code>/support သင့်မေးခွန်း</code> ဖြင့် တိုက်ရိုက်ပေးပို့နိုင်ပါသည်။`,
      ``,
      `📖 User Guide: https://tallymm.shop/guide`,
    ].join('\n'),
    MAIN_MENU_KEYBOARD
  );
}

/** Main entry point invoked by POST /api/webhooks/telegram. */
export async function handleTelegramUpdate(update: TelegramUpdate): Promise<void> {
  // Cross-instance deduplication prevents duplicate AI replies if Telegram retries a slow webhook
  if (typeof update.update_id === 'number' && update.update_id > 0) {
    try {
      const dedup = await consumeRateLimit(`tg:upd:${update.update_id}`, {
        limit: 1,
        windowMs: 5 * 60_000,
      });
      if (!dedup.allowed) return;
    } catch {
      // Allow processing if dedup store hiccups rather than silently dropping user messages
    }
  }

  if (update.callback_query) {
    await handleCallbackQuery(update.callback_query);
    return;
  }
  if (update.message) {
    await handleTextMessage(update.message);
  }
}
