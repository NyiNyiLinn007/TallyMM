/**
 * Telegram Bot Webhook Controller (`/api/webhooks/telegram`).
 * Authenticates Telegram's `X-Telegram-Bot-Api-Secret-Token` header via timing-safe comparison,
 * then delegates update handling to `telegramBotService`.
 */
import { NextRequest, NextResponse } from 'next/server';
import { verifyTelegramWebhookSecret } from '@/lib/telegramKnowledge';
import { handleTelegramUpdate, type TelegramUpdate } from '@/services/telegramBotService';

export const maxDuration = 30;

export async function POST(request: NextRequest) {
  const expectedSecret = process.env.TELEGRAM_WEBHOOK_SECRET?.trim();
  if (!expectedSecret) {
    return NextResponse.json(
      { error: 'Telegram webhook is not configured' },
      { status: 503 }
    );
  }

  const providedSecret = request.headers.get('x-telegram-bot-api-secret-token');
  if (!verifyTelegramWebhookSecret(providedSecret, expectedSecret)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  let update: TelegramUpdate;
  try {
    update = (await request.json()) as TelegramUpdate;
  } catch {
    return NextResponse.json({ error: 'Invalid JSON payload' }, { status: 400 });
  }

  try {
    await handleTelegramUpdate(update);
  } catch (err) {
    console.error('[Telegram Webhook] Update processing failed:', err);
  }

  // Always return 200 OK once verified so Telegram does not infinitely retry a failing message
  return NextResponse.json({ ok: true });
}
