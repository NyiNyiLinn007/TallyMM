'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { useI18n } from '@/lib/i18n';
import { useToast } from '@/contexts/ToastContext';
import { normalizeTelegramContact } from '@/lib/telegramHelper';
import {
  GUIDE_CHAPTERS_PART_1,
  GUIDE_CHAPTERS_PART_2,
  GUIDE_FAQ_ITEMS,
  type BilingualText,
  type GuideChapter,
} from '@/lib/guideData';
import { GuideChapterCard, GuideChapterIcon } from '@/components/guide/GuideChapterCard';
import { ImageLightboxModal } from '@/components/ui/ImageLightboxModal';
import {
  BookOpen,
  ChevronUp,
  HelpCircle,
  Printer,
  Search,
  Send,
  X,
} from '@/components/ui/Icons';

const ALL_CHAPTERS: GuideChapter[] = [...GUIDE_CHAPTERS_PART_1, ...GUIDE_CHAPTERS_PART_2];

function textMatches(item: BilingualText | undefined, query: string): boolean {
  if (!item) return false;
  return item.en.toLowerCase().includes(query) || item.mm.toLowerCase().includes(query);
}

function chapterMatchesQuery(chapter: GuideChapter, q: string): boolean {
  if (!q) return true;
  if (textMatches(chapter.title, q) || textMatches(chapter.description, q)) return true;
  return chapter.subsections.some(
    (sub) =>
      textMatches(sub.title, q) ||
      textMatches(sub.summary, q) ||
      Boolean(sub.steps?.some((s) => textMatches(s, q))) ||
      Boolean(sub.bullets?.some((b) => textMatches(b, q))) ||
      textMatches(sub.callout?.title, q) ||
      textMatches(sub.callout?.body, q) ||
      Boolean(sub.table?.rows.some((row) => row.some((cell) => textMatches(cell, q))))
  );
}

interface GuideClientProps {
  supportTelegram?: string | null;
}

export function GuideClient({ supportTelegram }: GuideClientProps) {
  const { language, t } = useI18n();
  const { addToast } = useToast();
  const [searchQuery, setSearchQuery] = useState('');
  const [zoomImage, setZoomImage] = useState<{ src: string; title: string } | null>(null);
  const telegram = normalizeTelegramContact(supportTelegram);

  const pick = (text: BilingualText) => (language === 'mm' ? text.mm : text.en);
  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredChapters = useMemo(
    () => ALL_CHAPTERS.filter((ch) => chapterMatchesQuery(ch, normalizedQuery)),
    [normalizedQuery]
  );

  const filteredFaqs = useMemo(
    () =>
      GUIDE_FAQ_ITEMS.filter(
        (faq) =>
          !normalizedQuery ||
          textMatches(faq.question, normalizedQuery) ||
          textMatches(faq.answer, normalizedQuery)
      ),
    [normalizedQuery]
  );

  const handleCopyLink = async (anchorId: string) => {
    try {
      const url = `${window.location.origin}/guide#${anchorId}`;
      await navigator.clipboard.writeText(url);
      addToast(
        t('Section link copied to clipboard', 'အခန်းလင့်ခ် ကူးယူပြီးပါပြီ'),
        'success'
      );
    } catch {
      addToast(t('Could not copy link', 'လင့်ခ်ကူးယူ၍ မရပါ'), 'warning');
    }
  };

  const handlePrintPdf = () => {
    window.print();
  };

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="guide-shell">
      {/* Hero Banner */}
      <section className="guide-hero">
        <div className="guide-hero-inner">
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 6, marginBottom: 12 }}>
            <span className="badge badge-primary" style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
              <BookOpen size={13} strokeWidth={2} />
              {t('Official User Manual • v1.0', 'တရားဝင် အသုံးပြုနည်းလမ်းညွှန် • v1.0')}
            </span>
          </div>

          <h1 className="guide-hero-title">
            {t('TallyMM Complete User Guide', 'TallyMM အသုံးပြုနည်း လမ်းညွှန်အပြည့်အစုံ')}
          </h1>
          <p className="guide-hero-subtitle">
            {t(
              'Step-by-step instructions with screenshots for every feature — POS checkout, Bluetooth thermal printers, barcode scanners, shifts, credit ledger, stocktake, P&L reports, and staff permissions.',
              'POS အရောင်းကောင်တာ၊ Bluetooth ပရင်တာ၊ ဘားကုဒ်စကင်နာ၊ ငွေသေတ္တာ Shift၊ အကြွေးစာရင်း၊ ပစ္စည်းစစ်၊ အသားတင်အမြတ်နှင့် ဝန်ထမ်းခွင့်ပြုချက်များအတွက် ပုံနှင့်တကွ အဆင့်ဆင့် လမ်းညွှန်ချက်။'
            )}
          </p>

          {/* Search & Print PDF Actions */}
          <div className="guide-hero-controls no-print">
            <div className="guide-search-box">
              <Search size={16} strokeWidth={1.75} className="guide-search-icon" />
              <input
                type="search"
                className="input guide-search-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={t(
                  'Search guide (e.g. Bluetooth, Shift, Credit, Barcode, Excel)...',
                  'လမ်းညွှန်ရှာဖွေရန် (ဥပမာ Bluetooth, Shift, အကြွေး, ဘားကုဒ်, Excel)...'
                )}
                aria-label={t('Search user manual', 'အသုံးပြုနည်း ရှာဖွေရန်')}
              />
              {searchQuery && (
                <button
                  type="button"
                  className="guide-search-clear"
                  onClick={() => setSearchQuery('')}
                  aria-label={t('Clear search', 'ရှာဖွေမှုရှင်းရန်')}
                >
                  <X size={14} strokeWidth={2} />
                </button>
              )}
            </div>

            <button
              type="button"
              className="btn btn-secondary"
              onClick={handlePrintPdf}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0 }}
            >
              <Printer size={15} strokeWidth={1.75} />
              {t('Print / Save PDF', 'PDF ထုတ်သိမ်းရန်')}
            </button>
            {telegram && (
              <a
                href={telegram.url}
                target="_blank"
                rel="noopener noreferrer"
                className="btn btn-primary"
                style={{ display: 'inline-flex', alignItems: 'center', gap: 6, flexShrink: 0 }}
              >
                <Send size={14} strokeWidth={1.75} />
                {t('Ask Telegram Bot', 'Telegram Bot မေးရန်')}
              </a>
            )}
          </div>
        </div>
      </section>

      {/* Mobile Horizontal Quick-Jump TOC */}
      <nav
        className="guide-mobile-toc no-print"
        aria-label={t('Guide Chapters', 'လမ်းညွှန်အခန်းများ')}
      >
        {ALL_CHAPTERS.map((ch) => (
          <a
            key={ch.id}
            href={`#${ch.id}`}
            className="guide-mobile-toc-pill"
            onClick={() => {
              if (searchQuery) setSearchQuery('');
            }}
          >
            <GuideChapterIcon icon={ch.icon} size={13} />
            <span>{pick(ch.badge)}</span>
          </a>
        ))}
        <a
          href="#faq"
          className="guide-mobile-toc-pill"
          onClick={() => {
            if (searchQuery) setSearchQuery('');
          }}
        >
          <HelpCircle size={13} strokeWidth={1.75} />
          <span>FAQ</span>
        </a>
      </nav>

      {/* Main 2-Column Content Layout */}
      <div className="guide-layout">
        {/* Desktop Sticky TOC Sidebar */}
        <aside className="guide-toc no-print" aria-label={t('Table of Contents', 'မာတိကာ')}>
          <div className="guide-toc-card">
            <div className="guide-toc-heading">{t('Contents', 'မာတိကာ')}</div>
            <ul className="guide-toc-list">
              {ALL_CHAPTERS.map((ch) => (
                <li key={ch.id}>
                  <a
                    href={`#${ch.id}`}
                    className="guide-toc-link"
                    onClick={() => {
                      if (searchQuery) setSearchQuery('');
                    }}
                  >
                    <span className="guide-toc-icon">
                      <GuideChapterIcon icon={ch.icon} size={14} />
                    </span>
                    <span className="guide-toc-text">
                      <strong>{pick(ch.badge)}</strong> — {pick(ch.title)}
                    </span>
                  </a>
                </li>
              ))}
              <li>
                <a
                  href="#faq"
                  className="guide-toc-link"
                  onClick={() => {
                    if (searchQuery) setSearchQuery('');
                  }}
                >
                  <span className="guide-toc-icon">
                    <HelpCircle size={14} strokeWidth={1.75} />
                  </span>
                  <span className="guide-toc-text">
                    <strong>FAQ</strong> — {t('Troubleshooting & Common Questions', 'မေးလေ့ရှိသောမေးခွန်းများ')}
                  </span>
                </a>
              </li>
            </ul>

            <div className="guide-toc-footer">
              <Link href="/pos" className="btn btn-primary btn-sm" style={{ width: '100%', justifyContent: 'center' }}>
                {t('Open TallyMM App', 'TallyMM စတင်သုံးမည်')}
              </Link>
            </div>
          </div>
        </aside>

        {/* Chapters + FAQ Body */}
        <main className="guide-main">
          {filteredChapters.length === 0 && filteredFaqs.length === 0 ? (
            <div className="glass-card" style={{ textAlign: 'center', padding: 'var(--space-2xl)' }}>
              <p style={{ fontWeight: 600, marginBottom: 6 }}>
                {t('No matching guide sections found.', 'ရှာဖွေမှုနှင့် ကိုက်ညီသော အခန်းမတွေ့ပါ။')}
              </p>
              <p style={{ fontSize: 'var(--text-sm)', color: 'var(--text-muted)', marginBottom: 14 }}>
                {t(
                  'Try searching keywords like Bluetooth, Shift, Credit, Barcode, Excel, or Profit.',
                  'Bluetooth, Shift, အကြွေး, ဘားကုဒ်, Excel, အမြတ် စသည့် စကားလုံးများဖြင့် ထပ်ရှာကြည့်ပါ။'
                )}
              </p>
              <button
                type="button"
                className="btn btn-secondary btn-sm"
                onClick={() => setSearchQuery('')}
              >
                {t('Reset Search', 'အားလုံးပြန်ပြရန်')}
              </button>
            </div>
          ) : (
            <>
              {filteredChapters.map((chapter) => (
                <GuideChapterCard
                  key={chapter.id}
                  chapter={chapter}
                  onCopyLink={handleCopyLink}
                  onZoomImage={(src, title) => setZoomImage({ src, title })}
                />
              ))}

              {/* FAQ & Troubleshooting Section */}
              {filteredFaqs.length > 0 && (
                <section id="faq" className="guide-chapter-card">
                  <div className="guide-chapter-header">
                    <div className="guide-chapter-icon">
                      <HelpCircle size={20} strokeWidth={1.75} />
                    </div>
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <span className="badge badge-primary" style={{ marginBottom: 4 }}>
                        FAQ
                      </span>
                      <h2 className="guide-chapter-title">
                        {t('Troubleshooting & Frequently Asked Questions', 'ဖြစ်လေ့ရှိသောပြဿနာများနှင့် မေးလေ့ရှိသောမေးခွန်းများ')}
                      </h2>
                      <p className="guide-chapter-desc">
                        {t(
                          'Quick answers to the most common shop counter, printer, offline mode, and permission questions.',
                          'ဆိုင်ကောင်တာ၊ ပရင်တာ၊ အော့ဖ်လိုင်းမုဒ်နှင့် ဝန်ထမ်းခွင့်ပြုချက်ဆိုင်ရာ အမေးအများဆုံးမေးခွန်းများ၏ ဖြေရှင်းနည်းများ။'
                        )}
                      </p>
                    </div>
                  </div>

                  <div className="guide-faq-list">
                    {filteredFaqs.map((faq) => (
                      <details key={faq.id} id={faq.id} className="guide-faq-item" open>
                        <summary className="guide-faq-q">{pick(faq.question)}</summary>
                        <p className="guide-faq-a">{pick(faq.answer)}</p>
                      </details>
                    ))}
                  </div>
                </section>
              )}
            </>
          )}

          {/* Bottom Back to Top */}
          <div className="no-print" style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
            <button
              type="button"
              className="btn btn-secondary btn-sm"
              onClick={scrollToTop}
              style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}
            >
              <ChevronUp size={15} strokeWidth={2} />
              {t('Back to Top', 'အပေါ်သို့ပြန်သွားရန်')}
            </button>
          </div>
        </main>
      </div>

      <ImageLightboxModal
        isOpen={Boolean(zoomImage)}
        src={zoomImage?.src || ''}
        alt={zoomImage?.title || 'TallyMM Guide Screenshot'}
        title={zoomImage?.title}
        variant="wide"
        whiteFrame={false}
        onClose={() => setZoomImage(null)}
      />
    </div>
  );
}
