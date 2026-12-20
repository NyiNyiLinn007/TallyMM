import nodemailer, { type Transporter, type SMTPSentMessageInfo, type SMTPTransportOptions } from 'nodemailer';

export type EmailProvider = 'smtp' | 'resend' | 'dev';

export interface SendEmailPayload {
  to: string;
  subject: string;
  html: string;
  text: string;
}

export interface SendEmailResult {
  provider: EmailProvider;
  delivered: boolean;
  messageId?: string;
}

/**
 * Resolves the active email provider from environment variables.
 * - Explicit EMAIL_PROVIDER ("smtp" | "resend" | "dev") wins if set.
 * - Otherwise auto-detects "smtp" (Gmail App Password / Brevo) -> "resend" -> "dev".
 */
export function resolveEmailProvider(
  env: Record<string, string | undefined> = process.env
): EmailProvider {
  const explicit = env.EMAIL_PROVIDER?.trim().toLowerCase();
  if (explicit === 'smtp' || explicit === 'resend' || explicit === 'dev') {
    return explicit;
  }
  if (env.SMTP_USER && env.SMTP_PASS) {
    return 'smtp';
  }
  if (env.RESEND_API_KEY) {
    return 'resend';
  }
  return 'dev';
}

/**
 * Prevents production runtimes from silently falling back to console-only dev mail
 * (which would log raw OTP codes to server stdout and falsely report delivery).
 */
export function assertEmailProviderAllowedInRuntime(
  provider: EmailProvider,
  env: Record<string, string | undefined> = process.env
): void {
  if (
    provider === 'dev' &&
    env.NODE_ENV === 'production' &&
    env.ALLOW_DEV_EMAIL_IN_PROD !== 'true'
  ) {
    throw new Error(
      'Transactional email provider is not configured in production (configure RESEND_API_KEY or SMTP_USER/SMTP_PASS)'
    );
  }
}

export function maskEmailAddress(email: string): string {
  const trimmed = email.trim().toLowerCase();
  const atIndex = trimmed.indexOf('@');
  if (atIndex <= 1) return trimmed;
  const local = trimmed.slice(0, atIndex);
  const domain = trimmed.slice(atIndex + 1);
  const visible = local.slice(0, Math.min(2, local.length));
  return `${visible}${'*'.repeat(Math.max(2, local.length - visible.length))}@${domain}`;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildOtpEmailTemplate(params: {
  purpose: 'EMAIL_VERIFY' | 'PASSWORD_RESET';
  code: string;
  recipientName?: string | null;
  expiryMinutes: number;
}): { subject: string; html: string; text: string } {
  const { purpose, code, recipientName, expiryMinutes } = params;
  const safeName = recipientName?.trim() ? escapeHtml(recipientName.trim()) : 'TallyMM User';
  const isVerify = purpose === 'EMAIL_VERIFY';

  const subject = isVerify
    ? `[TallyMM] Your verification code: ${code}`
    : `[TallyMM] Your password reset code: ${code}`;

  const titleEn = isVerify ? 'Verify your email address' : 'Reset your TallyMM password';
  const titleMm = isVerify ? 'သင်၏ အီးမေးလ်ကို အတည်ပြုပါ' : 'သင်၏ TallyMM စကားဝှက် ပြန်လည်သတ်မှတ်ပါ';
  const bodyEn = isVerify
    ? `Welcome to TallyMM! Enter the 6-digit verification code below to activate your store and start your free Pro trial.`
    : `We received a request to reset your TallyMM account password. Enter the 6-digit code below to choose a new password.`;
  const bodyMm = isVerify
    ? `TallyMM မှ ကြိုဆိုပါသည်။ သင်၏ဆိုင်အကောင့်ကို အတည်ပြုပြီး အခမဲ့ Pro အစမ်းသုံးကာလ စတင်ရန် အောက်ပါ ဂဏန်း ၆ လုံးကုဒ်ကို ထည့်သွင်းပါ။`
    : `သင်၏ TallyMM စကားဝှက်ပြောင်းလဲရန် တောင်းဆိုမှု ရရှိထားပါသည်။ စကားဝှက်အသစ် သတ်မှတ်ရန် အောက်ပါ ဂဏန်း ၆ လုံးကုဒ်ကို ထည့်သွင်းပါ။`;

  const html = `<!DOCTYPE html>
<html lang="en">
<head><meta charset="utf-8" /></head>
<body style="margin:0;padding:24px;background:#F8FAFC;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;color:#122236;">
  <div style="max-width:520px;margin:0 auto;background:#FFFFFF;border:1px solid #E2E8F0;border-radius:12px;overflow:hidden;">
    <div style="padding:20px 24px;background:#122236;color:#FFFFFF;">
      <div style="font-size:20px;font-weight:800;letter-spacing:-0.02em;line-height:1.1;">Tally<span style="color:#14C4AE;">MM</span></div>
      <div style="margin-top:4px;font-size:10px;font-weight:600;letter-spacing:0.22em;color:#CBD5E1;">BUSINESS SOLUTIONS</div>
    </div>
    <div style="padding:28px 24px;">
      <p style="margin:0 0 8px;font-size:14px;color:#64748B;">Hello ${safeName},</p>
      <h1 style="margin:0 0 4px;font-size:20px;font-weight:700;color:#122236;">${titleEn}</h1>
      <p style="margin:0 0 16px;font-size:14px;font-weight:600;color:#475569;">${titleMm}</p>
      <p style="margin:0 0 8px;font-size:14px;line-height:1.6;color:#334155;">${bodyEn}</p>
      <p style="margin:0 0 22px;font-size:13px;line-height:1.7;color:#475569;">${bodyMm}</p>
      <div style="text-align:center;padding:18px;background:#F8FAFC;border:1px solid #E2E8F0;border-radius:10px;margin-bottom:20px;">
        <div style="font-family:ui-monospace,SFMono-Regular,Menlo,Monaco,Consolas,monospace;font-size:34px;font-weight:700;letter-spacing:0.28em;color:#068173;">${escapeHtml(code)}</div>
        <div style="margin-top:8px;font-size:12px;color:#64748B;">Expires in ${expiryMinutes} minutes • ${expiryMinutes} မိနစ်အတွင်း သက်တမ်းကုန်မည်</div>
      </div>
      <p style="margin:0;font-size:12px;line-height:1.6;color:#64748B;">
        If you did not request this code, you can safely ignore this email. Never share this code with anyone.<br/>
        ဤကုဒ်ကို သင်တောင်းဆိုခြင်းမဟုတ်ပါက ဤအီးမေးလ်ကို လျစ်လျူရှုနိုင်ပါသည်။ ကုဒ်ကို မည်သူ့ကိုမျှ မမျှဝေပါနှင့်။
      </p>
    </div>
  </div>
</body>
</html>`;

  const text = [
    `TallyMM — ${titleEn} (${titleMm})`,
    '',
    bodyEn,
    bodyMm,
    '',
    `Verification Code: ${code}`,
    `Expires in ${expiryMinutes} minutes.`,
    '',
    'If you did not request this, please ignore this email.',
  ].join('\n');

  return { subject, html, text };
}

type SmtpTransporter = Transporter<SMTPSentMessageInfo, SMTPTransportOptions>;

let cachedSmtpTransporter: SmtpTransporter | null = null;
let cachedSmtpKey = '';

function getSmtpTransporter(): SmtpTransporter {
  const host = process.env.SMTP_HOST?.trim() || 'smtp.gmail.com';
  const port = Number.parseInt(process.env.SMTP_PORT || '465', 10) || 465;
  const user = process.env.SMTP_USER?.trim() || '';
  const pass = process.env.SMTP_PASS?.trim() || '';
  const key = `${host}:${port}:${user}`;

  if (!user || !pass) {
    throw new Error('SMTP_USER and SMTP_PASS must be configured when EMAIL_PROVIDER=smtp');
  }

  if (!cachedSmtpTransporter || cachedSmtpKey !== key) {
    cachedSmtpTransporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: { user, pass },
    });
    cachedSmtpKey = key;
  }

  return cachedSmtpTransporter;
}

export async function sendEmail(payload: SendEmailPayload): Promise<SendEmailResult> {
  const provider = resolveEmailProvider();
  assertEmailProviderAllowedInRuntime(provider);
  const from =
    process.env.EMAIL_FROM?.trim() ||
    (process.env.SMTP_USER ? `TallyMM <${process.env.SMTP_USER.trim()}>` : 'TallyMM <noreply@tallymm.local>');

  if (provider === 'dev') {
    console.info(
      `\n[TallyMM Mailer:DEV]\nTo: ${payload.to}\nSubject: ${payload.subject}\n${payload.text}\n`
    );
    return { provider: 'dev', delivered: true, messageId: `dev-${Date.now()}` };
  }

  if (provider === 'smtp') {
    const transporter = getSmtpTransporter();
    const info = await transporter.sendMail({
      from,
      to: payload.to,
      subject: payload.subject,
      html: payload.html,
      text: payload.text,
    });
    return { provider: 'smtp', delivered: true, messageId: info.messageId };
  }

  // Resend REST API (zero extra dependency)
  const apiKey = process.env.RESEND_API_KEY?.trim();
  if (!apiKey) {
    throw new Error('RESEND_API_KEY must be configured when EMAIL_PROVIDER=resend');
  }

  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      from,
      to: [payload.to],
      subject: payload.subject,
      html: payload.html,
      text: payload.text,
    }),
  });

  if (!res.ok) {
    const errText = await res.text().catch(() => '');
    throw new Error(`Resend API error (${res.status}): ${errText.slice(0, 200)}`);
  }

  const json = (await res.json().catch(() => ({}))) as { id?: string };
  return { provider: 'resend', delivered: true, messageId: json.id };
}
