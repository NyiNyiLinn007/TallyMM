'use client';

import { useState } from 'react';
import { signIn } from 'next-auth/react';
import { useI18n } from '@/lib/i18n';

interface GoogleSignInButtonProps {
  mode: 'signin' | 'signup';
  disabled?: boolean;
  onError?: (message: string) => void;
}

export function GoogleSignInButton({
  mode,
  disabled = false,
  onError,
}: GoogleSignInButtonProps) {
  const { t } = useI18n();
  const [loading, setLoading] = useState(false);

  async function handleGoogleAuth() {
    if (disabled || loading) return;
    setLoading(true);
    try {
      await signIn('google', { callbackUrl: '/' });
    } catch {
      setLoading(false);
      onError?.(
        t(
          'Could not connect to Google Sign-In. Please try again.',
          'Google ဖြင့် ဝင်ရောက်မှု မအောင်မြင်ပါ။ ထပ်မံကြိုးစားပါ။'
        )
      );
    }
  }

  const label =
    mode === 'signup'
      ? t('Continue with Google', 'Google ဖြင့် အကောင့်ဖွင့်မည်')
      : t('Continue with Google', 'Google ဖြင့် ဝင်ရောက်မည်');

  return (
    <div style={{ marginBottom: 'var(--space-md)' }}>
      <button
        type="button"
        className="btn btn-secondary btn-lg"
        onClick={handleGoogleAuth}
        disabled={disabled || loading}
        style={{
          width: '100%',
          justifyContent: 'center',
          gap: 10,
          background: 'var(--bg-primary)',
          border: '1px solid var(--border-default)',
          fontWeight: 600,
        }}
      >
        {loading ? (
          <span
            className="loading-spinner"
            style={{ width: 18, height: 18, borderWidth: 2 }}
          />
        ) : (
          <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
            <path
              fill="#4285F4"
              d="M23.49 12.27c0-.79-.07-1.55-.2-2.27H12v4.3h6.45a5.52 5.52 0 0 1-2.39 3.62v3h3.87c2.26-2.08 3.56-5.15 3.56-8.65z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.07 7.93-2.91l-3.87-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.72-4.95H1.28v3.1A12 12 0 0 0 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.28 14.29A7.2 7.2 0 0 1 4.9 12c0-.79.14-1.56.38-2.29v-3.1H1.28A12 12 0 0 0 0 12c0 1.94.46 3.77 1.28 5.39l4-3.1z"
            />
            <path
              fill="#EA4335"
              d="M12 4.76c1.76 0 3.34.61 4.58 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.61l4 3.1c.95-2.84 3.6-4.95 6.72-4.95z"
            />
          </svg>
        )}
        <span>
          {loading
            ? t('Connecting to Google...', 'Google နှင့် ချိတ်ဆက်နေသည်...')
            : label}
        </span>
      </button>

      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          marginTop: 'var(--space-md)',
          color: 'var(--text-muted)',
          fontSize: 'var(--text-xs)',
        }}
      >
        <span style={{ flex: 1, height: 1, background: 'var(--border-subtle)' }} />
        <span>{t('or continue with email', 'သို့မဟုတ် အီးမေးလ်ဖြင့်')}</span>
        <span style={{ flex: 1, height: 1, background: 'var(--border-subtle)' }} />
      </div>
    </div>
  );
}
