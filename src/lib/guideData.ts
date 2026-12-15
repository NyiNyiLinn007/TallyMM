/**
 * Structured Bilingual (EN / MM) User Manual Data Model for TallyMM (`/guide`).
 */

export interface BilingualText {
  en: string;
  mm: string;
}

export interface GuideScreenshot {
  src: string;
  alt: BilingualText;
  caption: BilingualText;
}

export interface GuideCallout {
  kind: 'tip' | 'warning' | 'info';
  title: BilingualText;
  body: BilingualText;
}

export interface GuideTable {
  headers: BilingualText[];
  rows: BilingualText[][];
}

export interface GuideSubsection {
  id: string;
  title: BilingualText;
  summary: BilingualText;
  steps?: BilingualText[];
  bullets?: BilingualText[];
  screenshots?: GuideScreenshot[];
  callout?: GuideCallout;
  table?: GuideTable;
}

export interface GuideChapter {
  id: string;
  badge: BilingualText;
  title: BilingualText;
  description: BilingualText;
  icon:
    | 'dashboard'
    | 'pos'
    | 'shifts'
    | 'hardware'
    | 'products'
    | 'inventory'
    | 'customers'
    | 'promotions'
    | 'reports'
    | 'roles'
    | 'faq';
  planTag?: 'FREE' | 'PRO' | 'BOTH';
  subsections: GuideSubsection[];
}

export interface GuideFaqItem {
  id: string;
  question: BilingualText;
  answer: BilingualText;
}

export { GUIDE_CHAPTERS_PART_1 } from '@/lib/guideChaptersPart1';
export { GUIDE_CHAPTERS_PART_2, GUIDE_FAQ_ITEMS } from '@/lib/guideChaptersPart2';
