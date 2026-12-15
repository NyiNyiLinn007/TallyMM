'use client';

import React from 'react';
import { useI18n } from '@/lib/i18n';
import type { BilingualText, GuideChapter } from '@/lib/guideData';
import {
  AlertTriangle,
  BarChart3,
  Bluetooth,
  Boxes,
  Clock,
  Info,
  LayoutDashboard,
  Link2,
  Package,
  ShoppingCart,
  Sparkles,
  Tag,
  UserCog,
  Users,
  ZoomIn,
} from '@/components/ui/Icons';

interface GuideChapterCardProps {
  chapter: GuideChapter;
  onCopyLink: (anchorId: string) => void;
  onZoomImage: (src: string, title: string) => void;
}

export function GuideChapterIcon({
  icon,
  size = 18,
}: {
  icon: GuideChapter['icon'];
  size?: number;
}) {
  const props = { size, strokeWidth: 1.75 };
  switch (icon) {
    case 'dashboard':
      return <LayoutDashboard {...props} />;
    case 'pos':
      return <ShoppingCart {...props} />;
    case 'shifts':
      return <Clock {...props} />;
    case 'hardware':
      return <Bluetooth {...props} />;
    case 'products':
      return <Package {...props} />;
    case 'inventory':
      return <Boxes {...props} />;
    case 'customers':
      return <Users {...props} />;
    case 'promotions':
      return <Tag {...props} />;
    case 'reports':
      return <BarChart3 {...props} />;
    case 'roles':
      return <UserCog {...props} />;
    default:
      return <Info {...props} />;
  }
}

export function GuideChapterCard({
  chapter,
  onCopyLink,
  onZoomImage,
}: GuideChapterCardProps) {
  const { language, t } = useI18n();
  const pick = (text: BilingualText) => (language === 'mm' ? text.mm : text.en);

  return (
    <section id={chapter.id} className="guide-chapter-card">
      <div className="guide-chapter-header">
        <div className="guide-chapter-icon">
          <GuideChapterIcon icon={chapter.icon} size={20} />
        </div>
        <div style={{ flex: 1, minWidth: 0 }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 8, marginBottom: 4 }}>
            <span className="badge badge-primary">{pick(chapter.badge)}</span>
            {chapter.planTag === 'PRO' && (
              <span className="badge badge-warning">Pro Plan</span>
            )}
            {chapter.planTag === 'BOTH' && (
              <span className="badge badge-secondary">Free &amp; Pro</span>
            )}
          </div>
          <h2 className="guide-chapter-title">{pick(chapter.title)}</h2>
          <p className="guide-chapter-desc">{pick(chapter.description)}</p>
        </div>
        <button
          type="button"
          className="btn btn-ghost btn-sm no-print"
          onClick={() => onCopyLink(chapter.id)}
          title={t('Copy section link', 'ဤအခန်းလင့်ခ် ကူးယူရန်')}
          aria-label={t('Copy section link', 'ဤအခန်းလင့်ခ် ကူးယူရန်')}
          style={{ flexShrink: 0, display: 'inline-flex', alignItems: 'center', gap: 5 }}
        >
          <Link2 size={14} strokeWidth={1.75} />
          <span className="guide-copy-label">{t('Copy Link', 'လင့်ခ်ကူး')}</span>
        </button>
      </div>

      <div className="guide-subsections">
        {chapter.subsections.map((sub) => (
          <div key={sub.id} id={sub.id} className="guide-subsection">
            <div className="guide-subsection-head">
              <h3 className="guide-subsection-title">{pick(sub.title)}</h3>
              <button
                type="button"
                className="btn btn-ghost btn-icon btn-sm no-print"
                onClick={() => onCopyLink(sub.id)}
                title={t('Copy subsection link', 'ခေါင်းစဉ်လင့်ခ် ကူးယူရန်')}
                aria-label={t('Copy subsection link', 'ခေါင်းစဉ်လင့်ခ် ကူးယူရန်')}
              >
                <Link2 size={13} strokeWidth={1.75} />
              </button>
            </div>

            <p className="guide-subsection-summary">{pick(sub.summary)}</p>

            {sub.screenshots && sub.screenshots.length > 0 && (
              <div className="guide-screenshots-grid">
                {sub.screenshots.map((shot) => {
                  const caption = pick(shot.caption);
                  return (
                    <figure key={shot.src} className="guide-figure">
                      <button
                        type="button"
                        className="guide-figure-btn"
                        onClick={() => onZoomImage(shot.src, pick(shot.alt))}
                        aria-label={`${t('Zoom screenshot', 'ပုံချဲ့ကြည့်ရန်')}: ${pick(shot.alt)}`}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={shot.src}
                          alt={pick(shot.alt)}
                          loading="lazy"
                          className="guide-figure-img"
                        />
                        <span className="guide-figure-zoom no-print">
                          <ZoomIn size={14} strokeWidth={2} />
                          {t('Zoom', 'ချဲ့ကြည့်')}
                        </span>
                      </button>
                      <figcaption className="guide-figcaption">{caption}</figcaption>
                    </figure>
                  );
                })}
              </div>
            )}

            {sub.steps && sub.steps.length > 0 && (
              <ol className="guide-steps-list">
                {sub.steps.map((step, idx) => (
                  <li key={idx} className="guide-step-item">
                    <span className="guide-step-num" aria-hidden="true">
                      {idx + 1}
                    </span>
                    <span>{pick(step)}</span>
                  </li>
                ))}
              </ol>
            )}

            {sub.bullets && sub.bullets.length > 0 && (
              <ul className="guide-bullets-list">
                {sub.bullets.map((bullet, idx) => (
                  <li key={idx} className="guide-bullet-item">
                    {pick(bullet)}
                  </li>
                ))}
              </ul>
            )}

            {sub.table && (
              <div className="table-container guide-table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      {sub.table.headers.map((h, i) => (
                        <th key={i}>{pick(h)}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {sub.table.rows.map((row, rIdx) => (
                      <tr key={rIdx}>
                        {row.map((cell, cIdx) => (
                          <td key={cIdx} style={cIdx === 0 ? { fontWeight: 600 } : undefined}>
                            {pick(cell)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            {sub.callout && (
              <div className={`guide-callout guide-callout-${sub.callout.kind}`}>
                <span className="guide-callout-icon" aria-hidden="true">
                  {sub.callout.kind === 'warning' ? (
                    <AlertTriangle size={16} strokeWidth={1.75} />
                  ) : sub.callout.kind === 'tip' ? (
                    <Sparkles size={16} strokeWidth={1.75} />
                  ) : (
                    <Info size={16} strokeWidth={1.75} />
                  )}
                </span>
                <div>
                  <div className="guide-callout-title">{pick(sub.callout.title)}</div>
                  <div className="guide-callout-body">{pick(sub.callout.body)}</div>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </section>
  );
}
