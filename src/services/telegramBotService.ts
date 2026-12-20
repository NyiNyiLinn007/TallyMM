/**
 * TallyMM Telegram Support & AI Assistant Bot Service (@tallymm_bot).
 *
 * Features:
 * - Zero-cost interactive Inline Menu + slash commands (/start, /menu, /pricing, /guide, /support, /myid)
 * - Live DB pricing & /guide grounded Gemini Flash AI Q&A with per-chat DB rate limiting
 * - Privacy-safe 2-way Admin Handoff (Customer -> Admin with [#CID:...], Admin swipe-reply -> Customer)
 * - Fire-and-forget Real-Time Admin Notifications (new payment slips, store feedback, verified signups)
 */
import { getAllPlanConfigs, getPlatformConfig } from '@/lib/planCache';
import { consumeRateLimit } from '@/lib/rateLimit';
import {
  buildLivePricingTelegramMessage,
  buildMenuTopicMessage,
  buildTelegramSystemPrompt,
  buildWelcomeTelegramMessage,
  escapeTelegramHtml,
  extractAdminReplyTargetChatId,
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
  reply_to_message?: {
    message_id: number;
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
    { text: '🚀 စတင်အသုံးပြုနည်း', callback_data: 'menu:quickstart' },
  ],
  [
    { text: '🖨️ Bluetooth ပရင်တာ', callback_data: 'menu:printer' },
    { text: '📱 ဘားကုဒ်စကင်နာ', callback_data: 'menu:scanner' },
  ],
  [
    { text: '🛒 POS / Shift / အမြတ်', callback_data: 'menu:pos' },
    { text: '📖 User Guide', callback_data: 'menu:guide' },
  ],
  [
    { text: '👨‍💻 Admin ဆက်သွယ်ရန်', callback_data: 'menu:contact' },
    { text: '🌐 tallymm.shop ဖွင့်ရန်', url: 'https://tallymm.shop' },
  ],
];

const COMPACT_FOOTER_KEYBOARD: InlineButton[][] = [
  [
    { text: '📋 မီနူး (Menu)', callback_data: 'menu:home' },
    { text: '📖 User Guide', url: 'https://tallymm.shop/guide' },
    { text: '👨‍💻 Admin ဆက်သွယ်ရန်', callback_data: 'menu:contact' },
  ],
];

function getBotToken(): string | null {
  return process.env.TELEGRAM_BOT_TOKEN?.trim() || null;
}

function getAdminChatId(): string | null {
  return process.env.TELEGRAM_ADMIN_CHAT_ID?.trim() || null;
}

async function callTelegramApi(
  method: string,
  payload: Record<string, unknown>,
  timeoutMs = 8000
): Promise<boolean> {
  const token = getBotToken();
  if (!token) return false;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(`${TELEGRAM_API_BASE}/bot${token}/${method}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
      signal: controller.signal,
    });
    return res.ok;
  } catch (err) {
    console.error(`[Telegram] ${method} failed:`, err instanceof Error ? err.message : err);
    return false;
  } finally {
    clearTimeout(timer);
  }
}

export async function sendTelegramHtmlMessage(
  chatId: number | string,
  htmlText: string,
  inlineKeyboard?: InlineButton[][]
): Promise<boolean> {
  const truncated = htmlText.length > 3900 ? `${htmlText.slice(0, 3890)}…` : htmlText;
  const payload: Record<string, unknown> = {
    chat_id: chatId,
    text: truncated,
    parse_mode: 'HTML',
    disable_web_page_preview: true,
    ...(inlineKeyboard ? { reply_markup: { inline_keyboard: inlineKeyboard } } : {}),
  };

  const ok = await callTelegramApi('sendMessage', payload);
  if (ok) return true;

  // Fallback to plain text if Telegram rejects any HTML formatting edge case
  return callTelegramApi('sendMessage', {
    chat_id: chatId,
    text: truncated.replace(/<[^>]+>/g, ''),
    disable_web_page_preview: true,
    ...(inlineKeyboard ? { reply_markup: { inline_keyboard: inlineKeyboard } } : {}),
  });
}

/**
 * Fire-and-forget real-time Admin alert via @tallymm_bot.
 * Safely no-ops if TELEGRAM_BOT_TOKEN or TELEGRAM_ADMIN_CHAT_ID is not configured.
 */
export async function notifyAdminTelegram(htmlText: string): Promise<void> {
  const adminChatId = getAdminChatId();
  if (!adminChatId || !getBotToken()) return;
  try {
    await sendTelegramHtmlMessage(adminChatId, htmlText);
  } catch {
    // Never let notification failures affect core business mutations
  }
}

async function askGeminiSupport(
  question: string,
  systemPrompt: string
): Promise<string | null> {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey) return null;

  const primaryModel = process.env.GEMINI_MODEL?.trim() || 'gemini-flash-latest';
  const modelsToTry =
    primaryModel === 'gemini-flash-lite-latest'
      ? [primaryModel]
      : [primaryModel, 'gemini-flash-lite-latest'];

  for (const model of modelsToTry) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 14_000);
    try {
      const url = `${GEMINI_API_BASE}/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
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
  return `${fullName || 'Customer'}${handle}`;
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

  if (!adminChatId) {
    const platform = await getPlatformConfig();
    await sendTelegramHtmlMessage(
      chatId,
      [
        `🙏 ကျေးဇူးတင်ပါတယ်။ လက်ရှိ Admin live relay မချိတ်ဆက်ရသေးပါသဖြင့် <b>${escapeTelegramHtml(platform.supportEmail || 'support@tallymm.shop')}</b> သို့မဟုတ် Dashboard ရှိ <b>Send Feedback (/feedback)</b> မှ ဆက်သွယ်ပေးပါ။`,
      ].join('\n'),
      COMPACT_FOOTER_KEYBOARD
    );
    return;
  }

  const sender = escapeTelegramHtml(formatSenderDisplay(from));
  const safeBody = escapeTelegramHtml(trimmed.slice(0, 2000));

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
  await callTelegramApi('answerCallbackQuery', { callback_query_id: query.id });

  const chatId = query.message?.chat.id;
  if (!chatId || !query.data) return;

  const [plans, platform] = await Promise.all([
    getAllPlanConfigs(),
    getPlatformConfig(),
  ]);

  switch (query.data) {
    case 'menu:home':
      await sendTelegramHtmlMessage(
        chatId,
        buildWelcomeTelegramMessage(platform.defaultTrialDays),
        MAIN_MENU_KEYBOARD
      );
      return;
    case 'menu:pricing':
      await sendTelegramHtmlMessage(
        chatId,
        buildLivePricingTelegramMessage(plans, platform),
        COMPACT_FOOTER_KEYBOARD
      );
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
        buildWelcomeTelegramMessage(platform.defaultTrialDays),
        MAIN_MENU_KEYBOARD
      );
  }
}

async function handleTextMessage(msg: TelegramMessage): Promise<void> {
  if (msg.from?.is_bot) return;
  if (msg.chat.type !== 'private') return;

  const chatId = msg.chat.id;
  const rawText = (msg.text || msg.caption || '').trim();
  if (!rawText) return;

  const adminChatId = getAdminChatId();

  // 1. Admin 1-tap reply relay back to customer
  if (adminChatId && String(chatId) === adminChatId && msg.reply_to_message) {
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

  // 2. Utility & menu commands
  const lower = rawText.toLowerCase();
  const command = lower.split(/\s+/)[0].replace(/@tallymm_bot$/i, '');

  if (command === '/myid') {
    await sendTelegramHtmlMessage(
      chatId,
      `🆔 Your Telegram Chat ID: <code>${chatId}</code>`
    );
    return;
  }

  if (command === '/start' || command === '/menu' || command === '/help') {
    const platform = await getPlatformConfig();
    await sendTelegramHtmlMessage(
      chatId,
      buildWelcomeTelegramMessage(platform.defaultTrialDays),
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
      COMPACT_FOOTER_KEYBOARD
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
    msg.reply_to_message?.text &&
    msg.reply_to_message.text.includes('Admin ထံ တိုက်ရိုက်ဆက်သွယ်ရန်')
  ) {
    await handleCustomerSupportRelay(chatId, msg.from, rawText);
    return;
  }

  // 3. Free-text AI Q&A (Rate-limited per chat ID)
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
    console.error('[Telegram] Rate limit check failed:', err);
  }

  await callTelegramApi('sendChatAction', { chat_id: chatId, action: 'typing' });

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
  if (update.callback_query) {
    await handleCallbackQuery(update.callback_query);
    return;
  }
  if (update.message) {
    await handleTextMessage(update.message);
  }
}
