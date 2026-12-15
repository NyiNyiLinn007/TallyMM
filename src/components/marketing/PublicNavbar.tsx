'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useAppStore } from '@/lib/store';
import { useI18n } from '@/lib/i18n';
import { Menu, Moon, Sun, X } from '@/components/ui/Icons';
import { ThemeAccentPicker } from '@/components/ui/ThemeAccentPicker';
import { BrandWordmark } from '@/components/ui/BrandLogo';

interface PublicNavbarProps {
  allowSelfRegistration?: boolean;
  trialDays?: number;
}

export function PublicNavbar({
  allowSelfRegistration = true,
  trialDays = 14,
}: PublicNavbarProps) {
  const { theme, language, toggleTheme, toggleLanguage } = useAppStore();
  const { t } = useI18n();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const closeMenu = () => setMobileMenuOpen(false);

  return (
    <header
      style={{
        position: 'sticky',
        top: 0,
        zIndex: 40,
        background: 'var(--bg-primary)',
        borderBottom: '1px solid var(--border-default)',
      }}
    >
      <div
        style={{
          maxWidth: 1180,
          margin: '0 auto',
          padding: '10px clamp(14px, 3vw, 28px)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 12,
        }}
      >
        <Link
          href="/"
          onClick={closeMenu}
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            textDecoration: 'none',
            color: 'var(--text-primary)',
            flexShrink: 0,
          }}
        >
          <BrandWordmark iconSize={30} fontSize="1.1rem" />
        </Link>

        <nav className="public-nav-desktop-links">
          <Link
            href="/#features"
            style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', textDecoration: 'none', fontWeight: 500 }}
          >
            {t('Features', 'လုပ်ဆောင်ချက်များ')}
          </Link>
          <Link
            href="/pricing"
            style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', textDecoration: 'none', fontWeight: 500 }}
          >
            {t('Pricing', 'ဈေးနှုန်းများ')}
          </Link>
          <Link
            href="/guide"
            style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', textDecoration: 'none', fontWeight: 500 }}
          >
            {t('User Guide', 'အသုံးပြုနည်း')}
          </Link>
          <Link
            href="/#faq"
            style={{ fontSize: 'var(--text-sm)', color: 'var(--text-secondary)', textDecoration: 'none', fontWeight: 500 }}
          >
            {t('FAQ', 'မေးလေ့ရှိသောမေးခွန်း')}
          </Link>
        </nav>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexShrink: 0 }}>
          <button
            type="button"
            className="btn btn-ghost btn-icon btn-sm"
            onClick={toggleTheme}
            title={theme === 'dark' ? t('switchToLight') : t('switchToDark')}
            aria-label={theme === 'dark' ? t('switchToLight') : t('switchToDark')}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
          <ThemeAccentPicker placement="bottom-end" />
          <button
            type="button"
            className="btn btn-secondary btn-sm"
            onClick={toggleLanguage}
            style={{ fontWeight: 600, fontFamily: 'var(--font-mono)' }}
          >
            {language === 'en' ? 'MM' : 'EN'}
          </button>
          <div className="public-nav-desktop-cta" style={{ display: 'inline-flex', alignItems: 'center', gap: 8 }}>
            <Link href="/login" className="btn btn-secondary btn-sm">
              {t('Sign In', 'ဝင်ရောက်မည်')}
            </Link>
            {allowSelfRegistration && (
              <Link href="/register" className="btn btn-primary btn-sm">
                {trialDays > 0
                  ? t('Start Free Trial', 'အခမဲ့ စတင်မည်')
                  : t('Create Free Store', 'အခမဲ့ ဆိုင်ဖွင့်မည်')}
              </Link>
            )}
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-icon btn-sm public-nav-mobile-btn"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? t('Close Menu', 'မီနူးပိတ်ရန်') : t('Open Menu', 'မီနူးဖွင့်ရန်')}
          >
            {mobileMenuOpen ? <X size={18} strokeWidth={1.75} /> : <Menu size={18} strokeWidth={1.75} />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="public-nav-mobile-drawer">
          <nav style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <Link
              href="/#features"
              onClick={closeMenu}
              style={{
                padding: '8px 6px',
                fontSize: 'var(--text-sm)',
                color: 'var(--text-primary)',
                textDecoration: 'none',
                fontWeight: 500,
              }}
            >
              {t('Features', 'လုပ်ဆောင်ချက်များ')}
            </Link>
            <Link
              href="/pricing"
              onClick={closeMenu}
              style={{
                padding: '8px 6px',
                fontSize: 'var(--text-sm)',
                color: 'var(--text-primary)',
                textDecoration: 'none',
                fontWeight: 500,
              }}
            >
              {t('Pricing', 'ဈေးနှုန်းများ')}
            </Link>
            <Link
              href="/guide"
              onClick={closeMenu}
              style={{
                padding: '8px 6px',
                fontSize: 'var(--text-sm)',
                color: 'var(--text-primary)',
                textDecoration: 'none',
                fontWeight: 500,
              }}
            >
              {t('User Guide', 'အသုံးပြုနည်း')}
            </Link>
            <Link
              href="/#faq"
              onClick={closeMenu}
              style={{
                padding: '8px 6px',
                fontSize: 'var(--text-sm)',
                color: 'var(--text-primary)',
                textDecoration: 'none',
                fontWeight: 500,
              }}
            >
              {t('FAQ', 'မေးလေ့ရှိသောမေးခွန်း')}
            </Link>
          </nav>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', paddingTop: 6, borderTop: '1px solid var(--border-subtle)' }}>
            <Link href="/login" onClick={closeMenu} className="btn btn-secondary btn-sm" style={{ flex: 1, justifyContent: 'center' }}>
              {t('Sign In', 'ဝင်ရောက်မည်')}
            </Link>
            {allowSelfRegistration && (
              <Link href="/register" onClick={closeMenu} className="btn btn-primary btn-sm" style={{ flex: 1, justifyContent: 'center' }}>
                {trialDays > 0
                  ? t('Start Free Trial', 'အခမဲ့ စတင်မည်')
                  : t('Create Free Store', 'အခမဲ့ ဆိုင်ဖွင့်မည်')}
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
