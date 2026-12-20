import { NextRequest, NextResponse } from 'next/server';
import { consumeRateLimit, normalizeRateLimitPart } from '@/lib/rateLimit';
import {
  forwardResendInboundEmail,
  verifySvixWebhookSignature,
  type ResendInboundWebhookEvent,
} from '@/services/inboundEmailService';

const RESEND_SVIX_DEDUP_WINDOW_MS = 15 * 60 * 1000;

export async function POST(request: NextRequest) {
  const webhookSecret = process.env.RESEND_WEBHOOK_SECRET?.trim();
  if (!webhookSecret) {
    return NextResponse.json(
      { error: 'Inbound webhook is not configured' },
      { status: 503 }
    );
  }

  const rawBody = await request.text();
  const svixId = request.headers.get('svix-id');
  const verification = verifySvixWebhookSignature({
    rawBody,
    headers: {
      id: svixId,
      timestamp: request.headers.get('svix-timestamp'),
      signature: request.headers.get('svix-signature'),
    },
    secret: webhookSecret,
  });

  if (!verification.valid) {
    return NextResponse.json(
      { error: verification.reason || 'Invalid webhook signature' },
      { status: 401 }
    );
  }

  let event: ResendInboundWebhookEvent;
  try {
    event = JSON.parse(rawBody) as ResendInboundWebhookEvent;
  } catch {
    return NextResponse.json({ error: 'Malformed JSON payload' }, { status: 400 });
  }

  // Cross-instance Svix delivery ID deduplication prevents duplicate forwarded emails on webhook retries
  const trimmedSvixId = svixId?.trim();
  if (trimmedSvixId) {
    try {
      const dedup = await consumeRateLimit(
        `resend:svix:${normalizeRateLimitPart(trimmedSvixId)}`,
        {
          limit: 1,
          windowMs: RESEND_SVIX_DEDUP_WINDOW_MS,
        }
      );
      if (!dedup.allowed) {
        return NextResponse.json(
          { status: 'duplicate', reason: 'Webhook delivery already processed' },
          { status: 200 }
        );
      }
    } catch {
      // Allow processing if dedup store hiccups rather than silently dropping inbound support emails
    }
  }

  try {
    const result = await forwardResendInboundEmail(event);
    return NextResponse.json(result, { status: 200 });
  } catch (error) {
    console.error('[TallyMM Resend Inbound Forward Error]', error);
    return NextResponse.json(
      { error: 'Failed to process inbound email' },
      { status: 500 }
    );
  }
}
