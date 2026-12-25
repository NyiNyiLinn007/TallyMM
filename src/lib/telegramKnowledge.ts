/**
 * Pure helpers & grounded knowledge builders for TallyMM Telegram Support Bot (@tallymm_bot).
 * Side-effect free and deterministically unit-testable in Node.
 */
import crypto from 'crypto';
import { resolveEffectiveTrialOffer, type PlanConfigDTO, type PlatformConfigDTO } from '@/lib/planHelpers';
import {
  GUIDE_CHAPTERS_PART_1,
  GUIDE_CHAPTERS_PART_2,
  GUIDE_FAQ_ITEMS,
} from '@/lib/guideData';

const SITE_URL = 'https://tallymm.shop';

/** Timing-safe verification of Telegram's `X-Telegram-Bot-Api-Secret-Token` webhook header. */
export function verifyTelegramWebhookSecret(
  headerValue: string | null | undefined,
  expectedSecret: string | null | undefined
): boolean {
  if (!headerValue || !expectedSecret) return false;
  const a = crypto.createHash('sha256').update(headerValue, 'utf8').digest();
  const b = crypto.createHash('sha256').update(expectedSecret, 'utf8').digest();
  return crypto.timingSafeEqual(a, b);
}

/** Escape plain text for Telegram HTML parse_mode (`&`, `<`, `>`). */
export function escapeTelegramHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

/** Neutralize `[#CID:` markers in untrusted user input so nobody can forge Admin reply routing. */
export function sanitizeTelegramRelayText(text: string): string {
  return text.replace(/\[#CID:/gi, '[CID:');
}

/**
 * Extract `[#CID:123456789]` ONLY from the anchored top header of a bot-forwarded
 * customer support message (positive private chat IDs only — never group/channel IDs).
 */
export function extractAdminReplyTargetChatId(text: string | null | undefined): string | null {
  if (!text) return null;
  const match = text.match(/^📩 TallyMM Customer Support Message\r?\n\[#CID:(\d+)\](?:\r?\n|$)/);
  return match?.[1] ?? null;
}

export interface ParsedImageDataUrl {
  mimeType: 'image/png' | 'image/jpeg' | 'image/webp';
  extension: 'png' | 'jpg' | 'webp';
  buffer: Buffer;
}

const MAX_TELEGRAM_IMAGE_BYTES = 5 * 1024 * 1024;

/** Safely parse a base64 image data URL (`png`, `jpeg`, `webp`) for Telegram Bot API upload. */
export function parseImageDataUrl(dataUrl: string | null | undefined): ParsedImageDataUrl | null {
  if (!dataUrl || typeof dataUrl !== 'string') return null;
  const trimmed = dataUrl.trim();
  const match = trimmed.match(/^data:(image\/(?:png|jpeg|jpg|webp));base64,([A-Za-z0-9+/=\s]+)$/i);
  if (!match) return null;

  const rawMime = match[1].toLowerCase();
  const mimeType: ParsedImageDataUrl['mimeType'] =
    rawMime === 'image/jpg' ? 'image/jpeg' : (rawMime as ParsedImageDataUrl['mimeType']);
  const extension: ParsedImageDataUrl['extension'] =
    mimeType === 'image/png' ? 'png' : mimeType === 'image/webp' ? 'webp' : 'jpg';

  const cleanBase64 = match[2].replace(/\s+/g, '');
  if (!cleanBase64) return null;

  const buffer = Buffer.from(cleanBase64, 'base64');
  if (buffer.length === 0 || buffer.length > MAX_TELEGRAM_IMAGE_BYTES) return null;

  return { mimeType, extension, buffer };
}

/**
 * Detect whether a Telegram chat message is asking for TallyMM subscription
 * billing/payment account info or KBZPay/WavePay QR codes (without hijacking
 * POS checkout or printer setup questions).
 */
export function isBillingInfoRequest(text: string | null | undefined): boolean {
  if (!text) return false;
  const trimmed = text.trim();
  if (!trimmed || trimmed.length > 260) return false;
  const lower = trimmed.toLowerCase();

  // Do not hijack POS checkout / customer display / hardware questions
  const isPosUsageQuestion =
    /(pos\s*(မှာ|တွင်|checkout|payment|qr)|ဖောက်သည်|customer|printer|ပရင်တာ|bluetooth|scanner|စကင်နာ|settings|ဆက်တင်|receipt|ဘောင်ချာ)/.test(
      lower
    ) && !/(plan|pro|subscription|သက်တမ်း|bill\s*info|billing)/.test(lower);
  if (isPosUsageQuestion) return false;

  // Standalone short triggers (e.g. "qr", "kpay", "wavepay", "bill", "billing")
  if (/^(qr|qr\s*code|kpay|kbz\s*pay|wave\s*pay|wave|bill|billing|pay|payment)$/i.test(trimmed)) {
    return true;
  }

  // Explicit English billing / payment info queries
  if (
    /\b(bill\s*info|billing\s*(info|account|qr|detail|number)?|payment\s*(info|account|qr|number|detail)|pay\s*(info|account|qr)|how\s+to\s+pay|where\s+to\s+pay|send\s+qr|show\s+qr|give\s+qr|transfer\s*(info|account|number)|account\s*number)\b/i.test(
      lower
    )
  ) {
    return true;
  }

  // Explicit English plan purchase / renewal + payment intent
  if (
    /\b(buy|upgrade|renew|subscribe|pay\s+for)\b.*\b(pro|plan|subscription|addon|add-on|tallymm)\b/i.test(
      lower
    )
  ) {
    return true;
  }

  // Explicit Myanmar / bilingual billing / payment / QR queries
  if (
    /(ငွေလွှဲ|ဘယ်ကိုလွှဲ|ဘယ်နံပါတ်|လွှဲရမယ့်|လွှဲရမည့်|လွှဲမယ့်|လွှဲမည့်|အကောင့်ပေး|အကောင့်ပေး|အကောင့်ပြ|အကောင့်ပြ|အကောင့်နံပါတ်|အကောင့်နံပါတ်|ငွေပေးချေ.*(အကောင့်|အကောင့်|နံပါတ်|qr)|qr\s*(ပေး|ပြ|ပို့|လို|ယူ|တောင်း)|bill\s*(ပေး|ပြ|ပို့|တောင်း)|plan\s*ဝယ်|pro\s*ဝယ်|သက်တမ်းတိုး.*(လွှဲ|နံပါတ်|အကောင့်|အကောင့်|qr|ဘယ်လို))/i.test(
      lower
    )
  ) {
    return true;
  }

  // KBZPay / WavePay mention paired with question or request words
  if (
    /(kbz\s*pay|k\s*pay|wave\s*pay|wavepay)/i.test(lower) &&
    /(qr|phone|number|account|info|pay|transfer|send|show|ပေး|ပြ|ပို့|နံပါတ်|ဖုန်း|အကောင့်|အကောင့်|လွှဲ|ဝယ်|ဘယ်|လား|မလဲ)/i.test(
      lower
    )
  ) {
    return true;
  }

  return false;
}

export function buildBillingInfoTelegramMessage(
  plans: PlanConfigDTO[],
  platform: PlatformConfigDTO
): string {
  const paidPlans = plans
    .filter((p) => p.isPublic && p.isActive && p.code !== 'FREE')
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const lines: string[] = [
    `<b>💳 TallyMM ငွေပေးချေမှု အချက်အလက် (Billing Info)</b>`,
    ``,
    `Plan အဆင့်မြှင့်ရန် / သက်တမ်းတိုးရန် အောက်ပါ <b>KBZPay / WavePay</b> အကောင့်များသို့ ငွေလွှဲနိုင်ပါသည်။`,
    ``,
  ];

  const hasKbz = Boolean(platform.kbzPayName || platform.kbzPayPhone || platform.kbzPayQrImage);
  const hasWave = Boolean(platform.wavePayName || platform.wavePayPhone || platform.wavePayQrImage);

  if (hasKbz) {
    lines.push(`<b>💙 KBZPay</b>`);
    if (platform.kbzPayName) {
      lines.push(`• အကောင့်အမည်: <b>${escapeTelegramHtml(platform.kbzPayName)}</b>`);
    }
    if (platform.kbzPayPhone) {
      lines.push(`• ဖုန်းနံပါတ်: <code>${escapeTelegramHtml(platform.kbzPayPhone)}</code>`);
    }
    lines.push(``);
  }

  if (hasWave) {
    lines.push(`<b>💛 WavePay</b>`);
    if (platform.wavePayName) {
      lines.push(`• အကောင့်အမည်: <b>${escapeTelegramHtml(platform.wavePayName)}</b>`);
    }
    if (platform.wavePayPhone) {
      lines.push(`• ဖုန်းနံပါတ်: <code>${escapeTelegramHtml(platform.wavePayPhone)}</code>`);
    }
    lines.push(``);
  }

  if (!hasKbz && !hasWave) {
    lines.push(
      `⚠️ ငွေလွှဲအကောင့်အချက်အလက် မထည့်သွင်းရသေးပါ။ <code>/support</code> ဖြင့် Admin ထံ ဆက်သွယ်မေးမြန်းပါ။`,
      ``
    );
  }

  if (paidPlans.length > 0) {
    lines.push(`<b>💰 လက်ရှိ Plan ဈေးနှုန်းများ</b>`);
    for (const plan of paidPlans) {
      lines.push(
        `• <b>${escapeTelegramHtml(plan.nameMm)} (${escapeTelegramHtml(plan.code)}):</b> လစဉ် <b>${formatMmk(plan.monthlyPriceMmk)}</b> | နှစ်စဉ် <b>${formatMmk(plan.yearlyPriceMmk)}</b>`
      );
    }
    lines.push(
      `• ထပ်တိုး Add-Ons: +${platform.extraProductPackSize} ပစ္စည်း (${formatMmk(platform.extraProductMonthlyMmk)}/လ) • +1 ဝန်ထမ်း (${formatMmk(platform.extraUserMonthlyMmk)}/လ) • +1 ဆိုင်ခွဲ (${formatMmk(platform.extraBranchMonthlyMmk)}/လ)`,
      ``
    );
  }

  if (platform.bankTransferNotes?.trim()) {
    lines.push(`📌 ${escapeTelegramHtml(platform.bankTransferNotes.trim())}`, ``);
  }

  lines.push(
    `<b>📝 ငွေလွှဲပြီးနောက် လုပ်ဆောင်ရန်:</b>`,
    `1️⃣ ${SITE_URL}/billing သို့ဝင်ပြီး Plan / Add-On နှင့် KBZPay သို့ WavePay ကို ရွေးပါ`,
    `2️⃣ ငွေလွှဲနံပါတ် (နောက်ဆုံး ၆–၁၂ လုံး) နှင့် ငွေလွှဲ Slip ပုံကို တင်သွင်းပါ`,
    `3️⃣ Admin မှ စစ်ဆေးအတည်ပြုပြီးသည်နှင့် Plan ချက်ချင်းပွင့်ပြီး Invoice ထုတ်ယူနိုင်ပါမည်`,
    ``,
    `<i>⬇️ အောက်တွင် Scan ဖတ်နိုင်သော QR ပုံများ ပေးပို့ပေးထားပါသည်။</i>`
  );

  return lines.join('\n');
}

function formatMmk(amount: number): string {
  return `K ${Math.round(amount).toLocaleString('en-US')}`;
}

function formatQuota(limit: number): string {
  return limit < 0 ? 'Unlimited (အကန့်အသတ်မရှိ)' : limit.toLocaleString('en-US');
}

export function buildWelcomeTelegramMessage(trialDays: number): string {
  const trialLine =
    trialDays > 0
      ? `🎁 ဆိုင်အသစ်တိုင်း <b>Pro Plan ${trialDays} ရက် အခမဲ့</b> စမ်းသုံးနိုင်ပါတယ်။`
      : `🎁 <b>Free Plan</b> ဖြင့် အခမဲ့ စတင်အသုံးပြုနိုင်ပါတယ်။`;

  return [
    `<b>မင်္ဂလာပါ! TallyMM Support Bot မှ ကြိုဆိုပါတယ် 👋</b>`,
    ``,
    `မြန်မာလက်လီ/လက်ကားဆိုင်များ၊ မီနီမတ်၊ ကုန်စုံဆိုင်နှင့် ဆေးဆိုင်များအတွက် ခေတ်မီ POS &amp; အမြတ်စာရင်းစနစ် ဖြစ်ပါတယ်။`,
    trialLine,
    ``,
    `💬 <b>သိလိုသမျှကို မြန်မာ သို့မဟုတ် English ဖြင့် တိုက်ရိုက်စာရိုက်မေးနိုင်သလို</b> အောက်ပါခလုတ်များကိုလည်း နှိပ်ကြည့်နိုင်ပါတယ်:`,
  ].join('\n');
}

export function buildLivePricingTelegramMessage(
  plans: PlanConfigDTO[],
  platform: PlatformConfigDTO
): string {
  const publicPlans = plans
    .filter((p) => p.isPublic && p.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder);

  const lines: string[] = [
    `<b>💰 TallyMM ဈေးနှုန်းနှင့် Plan များ (Live Pricing)</b>`,
    ``,
  ];

  for (const plan of publicPlans) {
    const isFree = plan.monthlyPriceMmk === 0 && plan.yearlyPriceMmk === 0;
    const priceLine = isFree
      ? `<b>အခမဲ့ (Free Forever)</b>`
      : `လစဉ် <b>${formatMmk(plan.monthlyPriceMmk)}</b> | နှစ်စဉ် <b>${formatMmk(plan.yearlyPriceMmk)}</b>`;

    lines.push(
      `🔹 <b>${escapeTelegramHtml(plan.nameMm)} (${escapeTelegramHtml(plan.code)})</b>`,
      `   • ${priceLine}`,
      `   • ကုန်ပစ္စည်း: ${formatQuota(plan.maxProducts)} | ဝန်ထမ်း: ${formatQuota(plan.maxUsers)} | ဆိုင်ခွဲ: ${formatQuota(plan.maxStores)}`,
      `   • လစဉ်ဘောင်ချာ: ${formatQuota(plan.maxMonthlySales)} | အစီရင်ခံစာ: ${plan.reportHistoryDays < 0 ? 'အကန့်အသတ်မရှိ' : `${plan.reportHistoryDays} ရက်`}`,
      ``
    );
  }

  lines.push(
    `<b>🧩 ထပ်တိုး Add-Ons (Pro Plan အတွက် လိုသလောက် ထပ်ဝယ်နိုင်)</b>`,
    `• ကုန်ပစ္စည်းအပို (+${platform.extraProductPackSize} ခု): ${formatMmk(platform.extraProductMonthlyMmk)}/လ (${formatMmk(platform.extraProductYearlyMmk)}/နှစ်)`,
    `• ဝန်ထမ်းအပို (+1 ဦး): ${formatMmk(platform.extraUserMonthlyMmk)}/လ (${formatMmk(platform.extraUserYearlyMmk)}/နှစ်)`,
    `• ဆိုင်ခွဲအပို (+1 ဆိုင်): ${formatMmk(platform.extraBranchMonthlyMmk)}/လ (${formatMmk(platform.extraBranchYearlyMmk)}/နှစ်)`,
    ``,
    `💳 <b>KBZPay / WavePay / Prepaid Voucher</b> တို့ဖြင့် ပေးချေနိုင်ပါတယ်။`,
    `📲 ငွေလွှဲအကောင့်နှင့် QR ရယူရန် <code>/billing</code> ကို နှိပ်ပါ။`,
    `🌐 အသေးစိတ်ကြည့်ရန်: ${SITE_URL}/pricing`
  );

  return lines.join('\n');
}

export function buildMenuTopicMessage(
  topic: 'quickstart' | 'printer' | 'scanner' | 'pos' | 'guide' | 'contact',
  platform: PlatformConfigDTO
): string {
  switch (topic) {
    case 'quickstart':
      return [
        `<b>🚀 ၅ မိနစ်အတွင်း TallyMM စတင်အသုံးပြုနည်း</b>`,
        ``,
        `1️⃣ ${SITE_URL}/register တွင် ဆိုင်အကောင့်ဖွင့်ပါ`,
        `2️⃣ အီးမေးလ်သို့ ရောက်လာသော ဂဏန်း ၆ လုံး OTP ကုဒ်ဖြင့် အတည်ပြုပါ`,
        `3️⃣ ဆိုင်အမည်၊ လိပ်စာ၊ Logo ထည့်ပြီး နမူနာပစ္စည်းများဖြင့် ချက်ချင်းစမ်းသုံးနိုင်ပါသည်`,
        `4️⃣ Chrome / Safari မှ <b>Install App / Add to Home Screen</b> နှိပ်၍ ဖုန်း App ကဲ့သို့ သုံးပါ`,
        `5️⃣ ငွေသားအရောင်းမစမီ <b>Shifts (/shifts)</b> တွင် အလုပ်ချိန်ဖွင့်ပြီး POS စတင်ရောင်းချပါ`,
        ``,
        `📖 ပုံနှင့်တကွ လမ်းညွှန်: ${SITE_URL}/guide#quick-start`,
      ].join('\n');

    case 'printer':
      return [
        `<b>🖨️ Bluetooth အပူပရင်တာ (58mm / 80mm) ချိတ်ဆက်နည်း</b>`,
        ``,
        `<b>နည်း (၁) — Direct Web Bluetooth (ကြားခံ App မလို • အကြံပြု)</b>`,
        `• Android / Windows / macOS ပေါ်ရှိ <b>Chrome / Edge</b> + <b>BLE 4.0+</b> ပရင်တာ (Xprinter, Gprinter, Rongta, Munbyn, Star, Epson)`,
        `• <b>POS အပေါ်ဘားရှိ Bluetooth Icon</b> (Cashier များအပါအဝင် အားလုံးသုံးနိုင်) သို့မဟုတ် <b>Settings → Bluetooth အပူပရင်တာ</b> တွင် စက္ကူဆိုဒ် (80mm/58mm) ရွေး → <b>ချိတ်ဆက်ရန်</b> → <b>စမ်းသပ်ပရင့် (EN + MM)</b> နှိပ်ပါ`,
        `• မြန်မာစာ Unicode နှင့် ဆိုင် Logo လုံးဝမပျက်ဘဲ ထွက်ပါသည်`,
        `• စာကြောင်းပျက်နေပါက Speed ကို <b>Safe Mode (20B)</b> ပြောင်းစမ်းပါ`,
        ``,
        `<b>နည်း (၂) — Classic Bluetooth 2.0 အဟောင်းများအတွက်</b>`,
        `• Android Play Store မှ <b>RawBT</b> တင်ပြီး Android Print Service ဖွင့်ကာ ပုံမှန် <b>Print (80mm/58mm)</b> ခလုတ်ဖြင့် ထုတ်နိုင်ပါသည်`,
        ``,
        `📖 အသေးစိတ်လမ်းညွှန်: ${SITE_URL}/guide#hardware`,
      ].join('\n');

    case 'scanner':
      return [
        `<b>📱 ဘားကုဒ်စကင်နာ ချိတ်ဆက်နည်း</b>`,
        ``,
        `• <b>USB / Bluetooth HID စကင်နာ:</b> HID (Keyboard Mode) + Enter Suffix ဖြစ်ပါက ဖုန်း/PC တွင် Pair လုပ်ရုံဖြင့် POS စာမျက်နှာတွင် Click နှိပ်စရာမလိုဘဲ တန်းပစ်ထည့်နိုင်ပါသည်`,
        `• <b>Android ဖုန်း:</b> စကင်နာချိတ်ထားစဉ် ဖုန်းကီးဘုတ်ပေါ်နေစေရန် Android Settings → Physical Keyboard → <i>Show on-screen keyboard</i> ဖွင့်ထားပါ`,
        `• <b>ဖုန်းကင်မရာစကင်နာ:</b> စကင်နာစက်မရှိလည်း POS / Products / Stocktake ရှိ Camera ခလုတ်ဖြင့် တိုက်ရိုက်ဖတ်နိုင်ပါသည်`,
        ``,
        `📖 အသေးစိတ်လမ်းညွှန်: ${SITE_URL}/guide#barcode-scanner`,
      ].join('\n');

    case 'pos':
      return [
        `<b>🛒 POS, Shifts, အကြွေး &amp; အသားတင်အမြတ် အကျဉ်းချုပ်</b>`,
        ``,
        `• <b>ငွေပေးချေမှု ၅ မျိုး:</b> Cash, Card, KBZPay/WavePay QR, Credit (အကြွေး), Split (ပေါင်းစပ်)`,
        `• <b>Offline Mode (Free &amp; Pro):</b> အင်တာနက်ပြတ်နေလည်း ဆက်ရောင်းနိုင်ပြီး ပြန်ရချိန် Auto-Sync လုပ်ပေးသည်`,
        `• <b>Shifts (X/Z-Report):</b> ငွေသားအရောင်းမစမီ Shift ဖွင့်ရမည် — ညနေပိတ်ချိန် ငွေကိုက်/မကိုက် အတိအကျတွက်ပြသည်`,
        `• <b>Net Profit (P&amp;L):</b> အသားတင်အမြတ် = (ရောင်းရငွေ − အရင်း) − အသုံးစရိတ်`,
        `• <b>Role Security:</b> Cashier များအား အရင်းဈေးနှင့် အမြတ်စာရင်း မမြင်စေရန် ပိတ်ထားနိုင်သည်`,
        ``,
        `📖 အခန်းအားလုံးကြည့်ရန်: ${SITE_URL}/guide`,
      ].join('\n');

    case 'guide':
      return [
        `<b>📖 TallyMM User Manual (ပုံနှင့်တကွ အသုံးပြုနည်း)</b>`,
        ``,
        `• <b>အခန်း ၁ — Quick Start &amp; Dashboard:</b> ${SITE_URL}/guide#quick-start`,
        `• <b>အခန်း ၂ — POS, Payments &amp; Refunds:</b> ${SITE_URL}/guide#pos-checkout`,
        `• <b>အခန်း ၃ — Cashier Shifts (X/Z-Report):</b> ${SITE_URL}/guide#shifts`,
        `• <b>အခန်း ၄ — Bluetooth Printer &amp; Scanner:</b> ${SITE_URL}/guide#hardware`,
        `• <b>အခန်း ၅ — Products, Stickers &amp; Excel:</b> ${SITE_URL}/guide#products-excel`,
        `• <b>အခန်း ၆ — Inventory, Stocktake &amp; PO:</b> ${SITE_URL}/guide#inventory-purchases`,
        `• <b>အခန်း ၇ — Customers &amp; Credit Ledger:</b> ${SITE_URL}/guide#customers-credit`,
        `• <b>အခန်း ၈ — Promotions &amp; Quotations:</b> ${SITE_URL}/guide#promotions-quotations`,
        `• <b>အခန်း ၉ — Expenses &amp; Net Profit (P&amp;L):</b> ${SITE_URL}/guide#reports-expenses`,
        `• <b>အခန်း ၁၀ — Staff Roles &amp; Billing:</b> ${SITE_URL}/guide#roles-billing`,
        `• <b>FAQ — ပြဿနာဖြေရှင်းနည်းများ:</b> ${SITE_URL}/guide#faq`,
      ].join('\n');

    case 'contact': {
      const emailLine = platform.supportEmail
        ? `📧 အီးမေးလ်: <code>${escapeTelegramHtml(platform.supportEmail)}</code>`
        : '';
      return [
        `<b>👨‍💻 TallyMM Admin ထံ တိုက်ရိုက်ဆက်သွယ်ရန်</b>`,
        ``,
        `အကောင့်ကိစ္စ၊ ငွေလွှဲစလစ်အတည်ပြုမှု သို့မဟုတ် အထူးအကူအညီလိုအပ်ပါက <b>အောက်ပါပုံစံအတိုင်း</b> ဤ chat ထဲတွင် ပေးပို့လိုက်ပါ:`,
        ``,
        `<code>/support သင့်ဆိုင်အမည် + အီးမေးလ် + မေးမြန်းလိုသောအကြောင်းအရာ</code>`,
        ``,
        `Admin မှ ဤ Bot မှတစ်ဆင့် တိုက်ရိုက်ပြန်လည်ဖြေကြားပေးပါမည်။`,
        ...(emailLine ? ['', emailLine] : []),
        `💬 Dashboard ရှိ <b>Send Feedback (/feedback)</b> မှလည်း ဓာတ်ပုံနှင့်တကွ ပေးပို့နိုင်ပါသည်။`,
      ].join('\n');
    }
  }
}

/**
 * Build a concise, factual system prompt for Gemini containing TallyMM's live DB pricing
 * and distilled User Manual knowledge so the AI never hallucinates prices or features.
 */
export function buildTelegramSystemPrompt(
  plans: PlanConfigDTO[],
  platform: PlatformConfigDTO
): string {
  const offer = resolveEffectiveTrialOffer(platform, plans);
  const freePlan = plans.find((p) => p.code.toUpperCase() === 'FREE');
  const offlineOnFree = Boolean(freePlan?.features?.offlineQueue);

  const publicPlans = plans
    .filter((p) => p.isPublic && p.isActive)
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map(
      (p) =>
        `- ${p.code} (${p.nameEn} / ${p.nameMm}): Monthly ${formatMmk(p.monthlyPriceMmk)}, Yearly ${formatMmk(p.yearlyPriceMmk)}, MaxProducts=${formatQuota(p.maxProducts)}, MaxUsers=${formatQuota(p.maxUsers)}, MaxMonthlySales=${formatQuota(p.maxMonthlySales)}, MaxStores=${formatQuota(p.maxStores)}, ReportHistory=${p.reportHistoryDays < 0 ? 'Unlimited' : `${p.reportHistoryDays} days`}`
    )
    .join('\n');

  const guideSummary = [...GUIDE_CHAPTERS_PART_1, ...GUIDE_CHAPTERS_PART_2]
    .map(
      (ch) =>
        `[${ch.id}] ${ch.title.en}: ${ch.description.en} (${ch.subsections.map((s) => s.title.en).join('; ')})`
    )
    .join('\n');

  const faqSummary = GUIDE_FAQ_ITEMS.map(
    (f) => `Q: ${f.question.en}\nA: ${f.answer.en}`
  ).join('\n');

  const trialSummary = offer.canSelfRegister
    ? offer.days > 0
      ? `Free ${offer.planCode} Trial for new signups: ${offer.days} days`
      : 'New signups start immediately on the Free plan (no trial currently configured)'
    : 'Self-service registration is currently paused; contact support for onboarding';

  return `You are the official 24/7 customer support assistant for TallyMM (https://tallymm.shop), a bilingual (English / Myanmar) cloud retail POS & profit accounting system built for Myanmar shops, mini-marts, groceries, wholesale stores, and pharmacies.

STRICT RULES:
1. Reply in the SAME language the user used (natural, polite Myanmar if they write in Burmese or Zawgyi/Myanmar-English mix; clear English if they write in English).
2. Be concise, friendly, and directly actionable (use short numbered steps or bullets, plain text — avoid Markdown tables and avoid raw HTML tags).
3. ONLY state facts from the LIVE PRICING and KNOWLEDGE BASE below. NEVER invent features, discounts, or phone numbers.
4. NEVER invent or guess personal phone numbers. For subscription payment account / QR details, instruct the user to send "/billing" or tap "💳 ငွေလွှဲအကောင့်နှင့် QR" right here in Telegram so the bot sends TallyMM's official KBZPay/WavePay account and QR codes. For direct human support, tell the user to send "/support <their message & store email>" or email ${platform.supportEmail || 'support@tallymm.shop'}.
5. Include the most relevant official link when helpful (e.g. https://tallymm.shop/guide#hardware, https://tallymm.shop/pricing, https://tallymm.shop/register).

LIVE PLANS & ADD-ON PRICING (MMK):
- ${trialSummary}
${publicPlans}
- Recurring Add-Ons (for Pro plan):
  * Extra Products (+${platform.extraProductPackSize} products): ${formatMmk(platform.extraProductMonthlyMmk)}/month or ${formatMmk(platform.extraProductYearlyMmk)}/year
  * Extra User (+1 user): ${formatMmk(platform.extraUserMonthlyMmk)}/month or ${formatMmk(platform.extraUserYearlyMmk)}/year
  * Extra Branch (+1 store branch): ${formatMmk(platform.extraBranchMonthlyMmk)}/month or ${formatMmk(platform.extraBranchYearlyMmk)}/year
- Payment methods for subscription: KBZPay or WavePay (users request the official account number & QR privately via /billing in @tallymm_bot, then upload slip + transaction ref on /billing), or instant Prepaid Voucher (TALLY-PRO-XXXX-XXXX). Bank Transfer is not offered for subscription payments.

KEY FEATURE FACTS:
- Direct Web Bluetooth Thermal Printing (58mm & 80mm, full Myanmar Unicode Canvas rasterizer + logo, Auto-Cut, RJ11 Cash Drawer kick, Safe Mode 20B) works on Android/Windows/macOS Chrome & Edge for BLE 4.0+ printers. Cashiers and Managers can open Bluetooth Printer settings directly from the POS toolbar Bluetooth icon; Store Owners can also configure it in /settings. Classic Bluetooth 2.0 printers use Android RawBT + standard Print. iOS Safari requires AirPrint printers.
- USB & Bluetooth HID barcode scanners work out-of-the-box on POS without clicking search bar, plus built-in Phone Camera Scanner.
- Offline POS Queue is ${offlineOnFree ? 'enabled on BOTH Free and Pro plans' : 'available on the Pro plan'} — sales queue locally and auto-sync when internet returns.
- Cash sales require opening a Cashier Shift (/shifts) first. Expected Cash = Opening + Cash Sales + Cash Debt Repayments + Paid-In - Paid-Out - Cash Refunds.
- Net Profit = (Net Revenue - COGS) - Total Expenses, all calculated in Myanmar Standard Time (UTC+6:30).
- Cashiers do NOT see Cost Price or Profit by default (View Cost & Profit capability disabled).

OFFICIAL GUIDE CHAPTERS (URL: https://tallymm.shop/guide#<id>):
${guideSummary}

COMMON FAQS:
${faqSummary}`;
}
