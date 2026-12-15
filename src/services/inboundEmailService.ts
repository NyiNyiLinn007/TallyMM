import crypto from 'node:crypto';
import { formatDateTime } from '@/lib/utils';

const SVIX_MAX_AGE_SECONDS = 300;
const RESEND_API_BASE = 'https://api.resend.com';
const MAX_FORWARD_ATTACHMENTS = 10;

export interface SvixHeaders {
  id: string | null;
  timestamp: string | null;
  signature: string | null;
}

export interface ResendInboundWebhookEvent {
  type: string;
  created_at?: string;
  data?: {
    email_id?: string;
    created_at?: string;
    from?: string;
    to?: string[];
    cc?: string[];
    subject?: string;
    message_id?: string;
    attachments?: Array<{
      id: string;
      filename?: string;
      content_type?: string;
    }>;
  };
}

interface ResendReceivedEmailDetail {
  id?: string;
  from?: string;
  to?: string[];
  cc?: string[];
  reply_to?: string[];
  subject?: string;
  html?: string | null;
  text?: string | null;
  created_at?: string;
  attachments?: Array<{
    id: string;
    filename?: string;
    content_type?: string;
    download_url?: string;
  }>;
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function extractBareEmail(address: string): string {
  const match = address.match(/<([^>]+)>/);
  return (match ? match[1] : address).trim().toLowerCase();
}

/**
 * Verifies a Resend/Svix webhook HMAC-SHA256 signature using constant-time comparison
 * and a 5-minute replay-attack window.
 */
export function verifySvixWebhookSignature(params: {
  rawBody: string;
  headers: SvixHeaders;
  secret: string;
  nowMs?: number;
}): { valid: boolean; reason?: string } {
  const { rawBody, headers, secret, nowMs = Date.now() } = params;
  const id = headers.id?.trim();
  const timestamp = headers.timestamp?.trim();
  const signatureHeader = headers.signature?.trim();

  if (!id || !timestamp || !signatureHeader) {
    return { valid: false, reason: 'Missing Svix signature headers' };
  }

  const tsSec = Number(timestamp);
  if (!Number.isFinite(tsSec)) {
    return { valid: false, reason: 'Invalid Svix timestamp' };
  }

  const nowSec = Math.floor(nowMs / 1000);
  if (Math.abs(nowSec - tsSec) > SVIX_MAX_AGE_SECONDS) {
    return { valid: false, reason: 'Svix timestamp outside tolerance window' };
  }

  const trimmedSecret = secret.trim();
  if (!trimmedSecret) {
    return { valid: false, reason: 'Missing webhook secret' };
  }

  const base64Secret = trimmedSecret.startsWith('whsec_')
    ? trimmedSecret.slice('whsec_'.length)
    : trimmedSecret;

  let secretBytes: Buffer;
  try {
    secretBytes = Buffer.from(base64Secret, 'base64');
  } catch {
    return { valid: false, reason: 'Malformed webhook secret' };
  }
  if (secretBytes.length === 0) {
    return { valid: false, reason: 'Empty webhook secret' };
  }

  const signedContent = `${id}.${timestamp}.${rawBody}`;
  const expectedBytes = crypto
    .createHmac('sha256', secretBytes)
    .update(signedContent, 'utf8')
    .digest();

  const candidates = signatureHeader.split(/\s+/).filter(Boolean);
  for (const token of candidates) {
    const commaIdx = token.indexOf(',');
    if (commaIdx <= 0) continue;
    const version = token.slice(0, commaIdx);
    const sigBase64 = token.slice(commaIdx + 1);
    if (version !== 'v1' || !sigBase64) continue;

    const candidateBytes = Buffer.from(sigBase64, 'base64');
    if (
      candidateBytes.length === expectedBytes.length &&
      crypto.timingSafeEqual(candidateBytes, expectedBytes)
    ) {
      return { valid: true };
    }
  }

  return { valid: false, reason: 'Signature mismatch' };
}

/**
 * Guards against forwarding loops (e.g., emails originated by our own forwarder address).
 */
export function shouldForwardInboundEmail(params: {
  from: string;
  subject: string;
  forwardFromAddress: string;
  forwardToAddress: string;
}): { allowed: boolean; reason?: string } {
  const sender = extractBareEmail(params.from);
  const forwardFrom = extractBareEmail(params.forwardFromAddress);
  const forwardTo = extractBareEmail(params.forwardToAddress);
  const subject = params.subject.trim();

  if (sender && sender === forwardFrom) {
    return { allowed: false, reason: 'Sender matches forwarder address (loop prevention)' };
  }
  if (sender && sender === forwardTo && subject.startsWith('[TallyMM Inbox]')) {
    return { allowed: false, reason: 'Already forwarded by TallyMM Inbox (loop prevention)' };
  }
  return { allowed: true };
}

async function fetchReceivedEmailDetail(
  emailId: string,
  apiKey: string
): Promise<ResendReceivedEmailDetail | null> {
  const res = await fetch(`${RESEND_API_BASE}/emails/receiving/${encodeURIComponent(emailId)}`, {
    method: 'GET',
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
    cache: 'no-store',
  });
  if (!res.ok) {
    const body = await res.text().catch(() => '');
    throw new Error(`Resend receiving GET failed (${res.status}): ${body.slice(0, 200)}`);
  }
  const json = (await res.json()) as ResendReceivedEmailDetail & {
    data?: ResendReceivedEmailDetail;
  };
  return json.data ?? json;
}

async function fetchReceivedAttachments(
  emailId: string,
  apiKey: string
): Promise<Array<{ filename: string; path: string }>> {
  const res = await fetch(
    `${RESEND_API_BASE}/emails/receiving/${encodeURIComponent(emailId)}/attachments`,
    {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${apiKey}`,
      },
      cache: 'no-store',
    }
  );
  if (!res.ok) {
    return [];
  }
  const json = (await res.json()) as {
    data?: Array<{ filename?: string; download_url?: string }>;
  };
  const list = Array.isArray(json.data) ? json.data : [];
  return list
    .filter((att): att is { filename: string; download_url: string } =>
      Boolean(att.filename && att.download_url)
    )
    .slice(0, MAX_FORWARD_ATTACHMENTS)
    .map((att) => ({
      filename: att.filename,
      path: att.download_url,
    }));
}

export async function forwardResendInboundEmail(
  event: ResendInboundWebhookEvent
): Promise<{ status: 'forwarded' | 'ignored' | 'skipped'; reason?: string; forwardedId?: string }> {
  if (event.type !== 'email.received') {
    return { status: 'ignored', reason: `Unhandled event type: ${event.type}` };
  }

  const emailId = event.data?.email_id?.trim();
  if (!emailId) {
    return { status: 'ignored', reason: 'Missing email_id in webhook payload' };
  }

  const forwardTo = process.env.SUPPORT_FORWARD_TO_EMAIL?.trim();
  const readApiKey =
    process.env.RESEND_INBOUND_API_KEY?.trim() || process.env.RESEND_API_KEY?.trim();
  const sendApiKey =
    process.env.RESEND_API_KEY?.trim() || process.env.RESEND_INBOUND_API_KEY?.trim();
  const forwardFrom =
    process.env.EMAIL_FROM?.trim() || 'TallyMM Support <noreply@tallymm.shop>';

  if (!forwardTo || !readApiKey || !sendApiKey) {
    throw new Error(
      'Inbound forwarding is missing required environment variables (SUPPORT_FORWARD_TO_EMAIL, RESEND_INBOUND_API_KEY/RESEND_API_KEY)'
    );
  }

  const detail = await fetchReceivedEmailDetail(emailId, readApiKey);
  const fromAddress = detail?.from || event.data?.from || 'unknown@sender.invalid';
  const toAddresses =
    (detail?.to && detail.to.length > 0 ? detail.to : event.data?.to) ?? ['support@tallymm.shop'];
  const originalSubject = detail?.subject ?? event.data?.subject ?? '(No subject)';

  const loopCheck = shouldForwardInboundEmail({
    from: fromAddress,
    subject: originalSubject,
    forwardFromAddress: forwardFrom,
    forwardToAddress: forwardTo,
  });
  if (!loopCheck.allowed) {
    return { status: 'skipped', reason: loopCheck.reason };
  }

  const receivedAtIso = detail?.created_at || event.data?.created_at || new Date().toISOString();
  const receivedMmt = formatDateTime(receivedAtIso);
  const toJoined = toAddresses.join(', ');
  const bareSender = extractBareEmail(fromAddress);
  const replyTo =
    detail?.reply_to && detail.reply_to.length > 0
      ? detail.reply_to
      : bareSender && bareSender.includes('@')
        ? [bareSender]
        : undefined;

  const hasAttachments =
    (detail?.attachments && detail.attachments.length > 0) ||
    (event.data?.attachments && event.data.attachments.length > 0);
  const attachments = hasAttachments
    ? await fetchReceivedAttachments(emailId, readApiKey)
    : [];

  const originalHtml = detail?.html?.trim();
  const originalText = detail?.text?.trim() || '(Empty message body)';

  const bannerHtml = `
    <div style="margin:0 0 18px;padding:14px 16px;background:#F8FAFC;border:1px solid #CBD5E1;border-left:4px solid #0AA592;border-radius:8px;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;font-size:13px;line-height:1.6;color:#122236;">
      <div style="font-weight:800;margin-bottom:4px;">Tally<span style="color:#0AA592;">MM</span> Support Inbox Forward</div>
      <div><strong>From:</strong> ${escapeHtml(fromAddress)}</div>
      <div><strong>To:</strong> ${escapeHtml(toJoined)}</div>
      <div><strong>Received (MMT):</strong> ${escapeHtml(receivedMmt)}</div>
      <div style="margin-top:4px;font-size:12px;color:#475569;">Hit <strong>Reply</strong> in Gmail to respond directly to ${escapeHtml(bareSender || fromAddress)}.</div>
    </div>
  `;

  const bodyHtml = originalHtml
    ? `${bannerHtml}<div>${originalHtml}</div>`
    : `${bannerHtml}<pre style="white-space:pre-wrap;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;font-size:14px;line-height:1.6;color:#122236;">${escapeHtml(originalText)}</pre>`;

  const bodyText = [
    '--- TallyMM Support Inbox Forward ---',
    `From: ${fromAddress}`,
    `To: ${toJoined}`,
    `Received (MMT): ${receivedMmt}`,
    '-------------------------------------',
    '',
    originalText,
  ].join('\n');

  const sendPayload: Record<string, unknown> = {
    from: forwardFrom,
    to: [forwardTo],
    subject: `[TallyMM Inbox] ${originalSubject}`,
    html: bodyHtml,
    text: bodyText,
  };
  if (replyTo) sendPayload.reply_to = replyTo;
  if (attachments.length > 0) sendPayload.attachments = attachments;

  const sendRes = await fetch(`${RESEND_API_BASE}/emails`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${sendApiKey}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(sendPayload),
  });

  if (!sendRes.ok) {
    const errText = await sendRes.text().catch(() => '');
    throw new Error(`Resend forward send failed (${sendRes.status}): ${errText.slice(0, 200)}`);
  }

  const sentJson = (await sendRes.json()) as { id?: string };
  return { status: 'forwarded', forwardedId: sentJson.id };
}
