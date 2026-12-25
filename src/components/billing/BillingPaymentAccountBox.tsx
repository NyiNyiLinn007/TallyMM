'use client';

import React from 'react';
import { useI18n } from '@/lib/i18n';
import { formatCurrency } from '@/lib/utils';
import { normalizeTelegramContact } from '@/lib/telegramHelper';
import { Mail, QrCode, Send, ShieldCheck } from '@/components/ui/Icons';
import type { BillingPaymentConfig } from '@/components/billing/billingHelpers';

interface BillingPaymentAccountBoxProps {
  paymentProvider: 'KBZPAY' | 'WAVEPAY';
  paymentConfig: BillingPaymentConfig;
  payableMmk: number;
}

export function BillingPaymentAccountBox({
  paymentProvider,
  paymentConfig,
  payableMmk,
}: BillingPaymentAccountBoxProps) {
  const { t } = useI18n();
  const providerLabel = paymentProvider === 'KBZPAY' ? 'KBZPay' : 'WavePay';
  const telegram = normalizeTelegramContact(paymentConfig.supportTelegram || '@tallymm_bot');
  const signedToken = paymentConfig.telegramBillingTokens?.[paymentProvider] ?? null;
  const baseTelegramUrl = telegram?.url || 'https://t.me/tallymm_bot';
  const telegramBillingUrl = signedToken
    ? `${baseTelegramUrl}?start=${encodeURIComponent(signedToken)}`
    : `${baseTelegramUrl}?start=billing`;

  return (
    <div
      style={{
        padding: 'var(--space-md)',
        borderRadius: 'var(--radius-md)',
        background: 'var(--bg-tertiary)',
        border: '1px solid var(--border-subtle)',
        display: 'flex',
        flexDirection: 'column',
        gap: 10,
      }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 4, flex: '1 1 220px' }}>
          <div
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontWeight: 700,
              fontSize: 'var(--text-sm)',
              color: 'var(--text-primary)',
            }}
          >
            <QrCode size={15} style={{ color: 'var(--primary)' }} />
            {t(
              `Get ${providerLabel} Account & QR via Telegram Bot`,
              `${providerLabel} ငွေလွှဲအကောင့်နှင့် QR ကို Telegram Bot တွင် ရယူပါ`
            )}
          </div>
          <p style={{ fontSize: 'var(--text-xs)', color: 'var(--text-secondary)', lineHeight: 1.6, margin: 0 }}>
            {t(
              `For account security, ${providerLabel} phone number and QR code are sent privately to verified store owners via ${telegram?.handle || '@tallymm_bot'}. Transfer ${formatCurrency(payableMmk)}, then upload your slip below.`,
              `ငွေပေးချေမှုအကောင့် လုံခြုံရေးအတွက် ${providerLabel} ဖုန်းနံပါတ်နှင့် QR ပုံကို ဆိုင်ပိုင်ရှင်အကောင့် အတည်ပြုပြီးသူများထံ ${telegram?.handle || '@tallymm_bot'} မှတစ်ဆင့် တိုက်ရိုက်ပေးပို့ပါသည်။ ${formatCurrency(payableMmk)} လွှဲပြီးပါက အောက်တွင် Slip တင်ပေးပါ။`
            )}
          </p>
        </div>

        <a
          href={telegramBillingUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="btn btn-primary btn-sm"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            textDecoration: 'none',
            flexShrink: 0,
          }}
        >
          <Send size={13} strokeWidth={2} />
          {t('Get QR on Telegram', 'Telegram တွင် QR ယူမည်')}
        </a>
      </div>

      {paymentConfig.bankTransferNotes && (
        <div
          style={{
            paddingTop: 8,
            borderTop: '1px dashed var(--border-subtle)',
            fontSize: 'var(--text-xs)',
            color: 'var(--text-muted)',
            display: 'flex',
            alignItems: 'flex-start',
            gap: 6,
            whiteSpace: 'pre-wrap',
            lineHeight: 1.55,
          }}
        >
          <ShieldCheck size={14} style={{ color: 'var(--primary)', flexShrink: 0, marginTop: 2 }} />
          <span>{paymentConfig.bankTransferNotes}</span>
        </div>
      )}

      {paymentConfig.supportEmail && (
        <div
          style={{
            fontSize: 11,
            color: 'var(--text-muted)',
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            flexWrap: 'wrap',
          }}
        >
          <Mail size={12} style={{ flexShrink: 0 }} />
          <span>
            {t('No Telegram?', 'Telegram မရှိပါက')}{' '}
            <a
              href={`mailto:${paymentConfig.supportEmail}?subject=${encodeURIComponent(`TallyMM ${providerLabel} Payment Info`)}`}
              style={{ color: 'var(--primary)', fontWeight: 600, textDecoration: 'none' }}
            >
              {paymentConfig.supportEmail}
            </a>{' '}
            {t('to request payment details.', 'သို့ ဆက်သွယ်၍ ငွေလွှဲအချက်အလက် တောင်းယူနိုင်ပါသည်။')}
          </span>
        </div>
      )}
    </div>
  );
}
