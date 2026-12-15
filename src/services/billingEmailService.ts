import prisma from '@/lib/prisma';
import { sendEmail } from '@/lib/mailer';
import { getPlatformConfig } from '@/lib/plans';
import { formatCurrency, formatDate, formatDateTime } from '@/lib/utils';

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getAppBaseUrl(): string {
  const raw =
    process.env.NEXT_PUBLIC_APP_URL ||
    process.env.NEXTAUTH_URL ||
    'https://tallymm.shop';
  return raw.trim().replace(/\/+$/, '');
}

function wrapBrandedEmail(params: {
  titleEn: string;
  titleMm: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaHref?: string;
}): string {
  const ctaBlock =
    params.ctaLabel && params.ctaHref
      ? `<div style="margin-top:22px;text-align:center;">
          <a href="${escapeHtml(params.ctaHref)}" style="display:inline-block;padding:11px 22px;border-radius:8px;background:#068173;color:#FFFFFF;text-decoration:none;font-weight:700;font-size:14px;">${escapeHtml(params.ctaLabel)}</a>
        </div>`
      : '';

  return `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:24px;background:#F8FAFC;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#122236;">
  <div style="max-width:560px;margin:0 auto;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:12px;overflow:hidden;">
    <div style="padding:18px 24px;background:#122236;color:#FFFFFF;">
      <div style="font-size:20px;font-weight:800;letter-spacing:-0.02em;line-height:1.1;">Tally<span style="color:#14C4AE;">MM</span></div>
      <div style="margin-top:4px;font-size:10px;font-weight:600;letter-spacing:0.22em;color:#CBD5E1;">BUSINESS SOLUTIONS</div>
    </div>
    <div style="padding:26px 24px;">
      <h1 style="margin:0 0 4px;font-size:19px;font-weight:700;color:#122236;">${escapeHtml(params.titleEn)}</h1>
      <p style="margin:0 0 18px;font-size:13px;font-weight:600;color:#475569;">${escapeHtml(params.titleMm)}</p>
      ${params.bodyHtml}
      ${ctaBlock}
      <p style="margin:24px 0 0;padding-top:14px;border-top:1px solid #E2E8F0;font-size:11px;color:#64748B;line-height:1.6;">
        TallyMM Billing Notification • Automated message from tallymm.shop
      </p>
    </div>
  </div>
</body>
</html>`;
}

async function resolveStoreOwnerEmails(storeId: string, extraEmail?: string | null): Promise<string[]> {
  const owners = await prisma.storeMember.findMany({
    where: { storeId, isOwner: true, isActive: true, user: { isActive: true } },
    select: { user: { select: { email: true } } },
  });
  const set = new Set<string>();
  for (const o of owners) {
    if (o.user.email?.trim()) set.add(o.user.email.trim().toLowerCase());
  }
  if (extraEmail?.trim()) {
    set.add(extraEmail.trim().toLowerCase());
  }
  return Array.from(set);
}

async function resolveAdminAlertRecipients(): Promise<string[]> {
  const forwardTo = process.env.SUPPORT_FORWARD_TO_EMAIL?.trim().toLowerCase();
  if (forwardTo) {
    return [forwardTo];
  }
  const platform = await getPlatformConfig().catch(() => null);
  if (platform?.supportEmail?.trim()) {
    return [platform.supportEmail.trim().toLowerCase()];
  }
  const admins = await prisma.user.findMany({
    where: { isPlatformAdmin: true, isActive: true },
    select: { email: true },
    take: 5,
  });
  return [...new Set(admins.map((a) => a.email.trim().toLowerCase()).filter(Boolean))];
}

/**
 * Non-blocking email alert to Platform Admin whenever a store owner submits a payment slip.
 */
export async function notifyAdminNewPaymentSlip(params: {
  storeName: string;
  ownerName: string;
  ownerEmail: string;
  itemLabel: string;
  billingCycle: string;
  amountMmk: number;
  paymentProvider: string;
  transactionRef: string;
  submittedAt: Date;
}): Promise<void> {
  try {
    const recipients = await resolveAdminAlertRecipients();
    if (recipients.length === 0) return;

    const amountStr = formatCurrency(params.amountMmk);
    const adminUrl = `${getAppBaseUrl()}/admin`;
    const subject = `[TallyMM Billing] New ${params.paymentProvider} slip (${amountStr}) — ${params.storeName}`;

    const bodyHtml = `
      <p style="margin:0 0 14px;font-size:14px;line-height:1.6;color:#334155;">
        A store owner submitted a payment slip for verification.
      </p>
      <table style="width:100%;border-collapse:collapse;font-size:13px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;">
        <tr><td style="padding:8px 12px;color:#64748B;">Store</td><td style="padding:8px 12px;font-weight:700;">${escapeHtml(params.storeName)}</td></tr>
        <tr><td style="padding:8px 12px;color:#64748B;">Submitted By</td><td style="padding:8px 12px;">${escapeHtml(params.ownerName)} (${escapeHtml(params.ownerEmail)})</td></tr>
        <tr><td style="padding:8px 12px;color:#64748B;">Item</td><td style="padding:8px 12px;font-weight:600;">${escapeHtml(params.itemLabel)} (${escapeHtml(params.billingCycle)})</td></tr>
        <tr><td style="padding:8px 12px;color:#64748B;">Amount</td><td style="padding:8px 12px;font-weight:700;color:#068173;">${escapeHtml(amountStr)}</td></tr>
        <tr><td style="padding:8px 12px;color:#64748B;">Provider / Ref</td><td style="padding:8px 12px;font-family:monospace;">${escapeHtml(params.paymentProvider)} — ${escapeHtml(params.transactionRef)}</td></tr>
        <tr><td style="padding:8px 12px;color:#64748B;">Time (MMT)</td><td style="padding:8px 12px;">${escapeHtml(formatDateTime(params.submittedAt))}</td></tr>
      </table>
    `;

    const html = wrapBrandedEmail({
      titleEn: 'New Subscription Payment Slip',
      titleMm: 'ငွေလွှဲဘောင်ချာ အသစ် တင်သွင်းလာပါသည်',
      bodyHtml,
      ctaLabel: 'Review in Admin Console',
      ctaHref: adminUrl,
    });

    const text = [
      `New Payment Slip Submitted — ${params.storeName}`,
      `Owner: ${params.ownerName} (${params.ownerEmail})`,
      `Item: ${params.itemLabel} (${params.billingCycle})`,
      `Amount: ${amountStr}`,
      `Provider / Ref: ${params.paymentProvider} / ${params.transactionRef}`,
      `Review: ${adminUrl}`,
    ].join('\n');

    await Promise.allSettled(
      recipients.map((to) => sendEmail({ to, subject, html, text }))
    );
  } catch (err) {
    console.error('[billingEmail] Failed to notify admin of new slip:', err);
  }
}

/**
 * Non-blocking email to Store Owner when Admin approves or rejects a payment slip.
 */
export async function notifyOwnerSlipReviewed(params: {
  storeId: string;
  storeName: string;
  submittedByEmail?: string | null;
  action: 'APPROVE' | 'REJECT';
  itemLabel: string;
  amountMmk: number;
  transactionRef: string;
  invoiceNumber?: string | null;
  periodEnd?: Date | null;
  reviewNote?: string | null;
}): Promise<void> {
  try {
    const recipients = await resolveStoreOwnerEmails(params.storeId, params.submittedByEmail);
    if (recipients.length === 0) return;

    const billingUrl = `${getAppBaseUrl()}/billing`;
    const amountStr = formatCurrency(params.amountMmk);
    const isApproved = params.action === 'APPROVE';

    const subject = isApproved
      ? `[TallyMM] Payment Approved (${params.invoiceNumber ?? params.itemLabel}) — ${params.storeName}`
      : `[TallyMM] Payment Slip Needs Attention (${params.transactionRef}) — ${params.storeName}`;

    const bodyHtml = isApproved
      ? `
        <p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#334155;">
          Your payment for <strong>${escapeHtml(params.storeName)}</strong> has been verified and activated.
        </p>
        <p style="margin:0 0 16px;font-size:13px;line-height:1.7;color:#475569;">
          သင့်ဆိုင် (${escapeHtml(params.storeName)}) ၏ ငွေပေးချေမှုကို အတည်ပြုပြီး Plan / Add-On အသက်သွင်းပေးပြီးပါပြီ။
        </p>
        <table style="width:100%;border-collapse:collapse;font-size:13px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:8px;">
          ${params.invoiceNumber ? `<tr><td style="padding:8px 12px;color:#64748B;">Invoice No</td><td style="padding:8px 12px;font-family:monospace;font-weight:700;">${escapeHtml(params.invoiceNumber)}</td></tr>` : ''}
          <tr><td style="padding:8px 12px;color:#64748B;">Activated</td><td style="padding:8px 12px;font-weight:600;">${escapeHtml(params.itemLabel)}</td></tr>
          <tr><td style="padding:8px 12px;color:#64748B;">Amount Paid</td><td style="padding:8px 12px;font-weight:700;color:#068173;">${escapeHtml(amountStr)}</td></tr>
          ${params.periodEnd ? `<tr><td style="padding:8px 12px;color:#64748B;">Valid Until (MMT)</td><td style="padding:8px 12px;font-weight:600;">${escapeHtml(formatDate(params.periodEnd))}</td></tr>` : ''}
        </table>
      `
      : `
        <p style="margin:0 0 12px;font-size:14px;line-height:1.6;color:#334155;">
          We could not approve your payment slip (Ref: <code style="font-family:monospace;">${escapeHtml(params.transactionRef)}</code>) for <strong>${escapeHtml(params.storeName)}</strong>.
        </p>
        <p style="margin:0 0 14px;font-size:13px;line-height:1.7;color:#475569;">
          သင့်ဆိုင် (${escapeHtml(params.storeName)}) မှ တင်သွင်းထားသော ငွေလွှဲဘောင်ချာကို အတည်မပြုနိုင်သေးပါ။ အောက်ပါအကြောင်းပြချက်ကို စစ်ဆေးပြီး ပြန်လည်တင်သွင်းပေးပါ။
        </p>
        <div style="padding:12px 14px;border-radius:8px;background:#FEF2F2;border:1px solid #FECACA;color:#991B1B;font-size:13px;line-height:1.6;">
          <strong>Reason / အကြောင်းပြချက်:</strong> ${escapeHtml(params.reviewNote || 'Please verify payment reference and amount.')}
        </div>
      `;

    const html = wrapBrandedEmail({
      titleEn: isApproved ? 'Payment Approved & Activated' : 'Payment Slip Rejected',
      titleMm: isApproved ? 'ငွေပေးချေမှု အတည်ပြုပြီးပါပြီ' : 'ငွေလွှဲဘောင်ချာ ပြန်လည်စစ်ဆေးရန် လိုအပ်ပါသည်',
      bodyHtml,
      ctaLabel: isApproved ? 'View Receipt & Billing' : 'Resubmit Payment Slip',
      ctaHref: billingUrl,
    });

    const text = isApproved
      ? `TallyMM — Payment Approved for ${params.storeName}\nItem: ${params.itemLabel}\nAmount: ${amountStr}\nInvoice: ${params.invoiceNumber ?? '-'}\nValid Until: ${params.periodEnd ? formatDate(params.periodEnd) : '-'}\nView Billing: ${billingUrl}`
      : `TallyMM — Payment Slip Rejected for ${params.storeName}\nRef: ${params.transactionRef}\nReason: ${params.reviewNote || 'Please verify payment details.'}\nResubmit: ${billingUrl}`;

    await Promise.allSettled(
      recipients.map((to) => sendEmail({ to, subject, html, text }))
    );
  } catch (err) {
    console.error('[billingEmail] Failed to notify owner of slip decision:', err);
  }
}

/**
 * Non-blocking renewal reminder or grace-period alert sent by the daily subscription cron.
 */
export async function notifyOwnerSubscriptionReminder(params: {
  storeId: string;
  storeName: string;
  planCode: string;
  kind: 'EXPIRING_SOON' | 'ENTERED_GRACE';
  deadlineDate: Date;
  daysLeft?: number;
}): Promise<boolean> {
  try {
    const recipients = await resolveStoreOwnerEmails(params.storeId);
    if (recipients.length === 0) return false;

    const billingUrl = `${getAppBaseUrl()}/billing`;
    const dateStr = formatDate(params.deadlineDate);
    const isGrace = params.kind === 'ENTERED_GRACE';

    const subject = isGrace
      ? `[TallyMM] Action Required: ${params.storeName} (${params.planCode}) is in Grace Period`
      : `[TallyMM] Reminder: ${params.storeName} (${params.planCode}) expires on ${dateStr}`;

    const bodyHtml = isGrace
      ? `
        <p style="margin:0 0 10px;font-size:14px;line-height:1.6;color:#334155;">
          Your <strong>${escapeHtml(params.planCode)}</strong> subscription for <strong>${escapeHtml(params.storeName)}</strong> has entered its grace period. Renew before <strong>${escapeHtml(dateStr)}</strong> to avoid switching back to the Free plan. Your store data will always remain safe.
        </p>
        <p style="margin:0;font-size:13px;line-height:1.7;color:#475569;">
          သင့်ဆိုင် (${escapeHtml(params.storeName)}) ၏ ${escapeHtml(params.planCode)} Plan သည် သက်တမ်းလွန် ယာယီကာလ (Grace Period) သို့ ရောက်ရှိနေပါသည်။ Free Plan သို့ မပြောင်းမီ <strong>${escapeHtml(dateStr)}</strong> မတိုင်ခင် သက်တမ်းတိုးပေးပါ။ (သင့်ဆိုင်ဒေတာများ လုံးဝမပျက်ပါ။)
        </p>
      `
      : `
        <p style="margin:0 0 10px;font-size:14px;line-height:1.6;color:#334155;">
          Your <strong>${escapeHtml(params.planCode)}</strong> subscription for <strong>${escapeHtml(params.storeName)}</strong> will expire in about <strong>${params.daysLeft ?? 3} day(s)</strong> (on <strong>${escapeHtml(dateStr)}</strong>). Renew early — any remaining days stack automatically!
        </p>
        <p style="margin:0;font-size:13px;line-height:1.7;color:#475569;">
          သင့်ဆိုင် (${escapeHtml(params.storeName)}) ၏ ${escapeHtml(params.planCode)} Plan သည် <strong>${escapeHtml(dateStr)}</strong> တွင် သက်တမ်းကုန်ဆုံးပါမည်။ ကြိုတင်သက်တမ်းတိုးပါက လက်ကျန်ရက်များပါ အပြည့်အဝ ဆက်ပေါင်းပေးမည်ဖြစ်ပါသည်။
        </p>
      `;

    const html = wrapBrandedEmail({
      titleEn: isGrace ? 'Subscription Grace Period Notice' : 'Subscription Renewal Reminder',
      titleMm: isGrace ? 'သက်တမ်းလွန် ယာယီကာလ သတိပေးချက်' : 'Plan သက်တမ်းတိုးရန် သတိပေးချက်',
      bodyHtml,
      ctaLabel: 'Renew Subscription Now',
      ctaHref: billingUrl,
    });

    const text = isGrace
      ? `TallyMM — ${params.storeName} (${params.planCode}) is in Grace Period until ${dateStr}. Renew at ${billingUrl}`
      : `TallyMM — ${params.storeName} (${params.planCode}) expires on ${dateStr}. Renew early (remaining days stack) at ${billingUrl}`;

    const results = await Promise.allSettled(
      recipients.map((to) => sendEmail({ to, subject, html, text }))
    );
    return results.some((r) => r.status === 'fulfilled');
  } catch (err) {
    console.error('[billingEmail] Failed to send expiry/grace reminder:', err);
    return false;
  }
}
