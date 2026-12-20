import type { Metadata } from 'next';
import { headers } from 'next/headers';
import { Suspense } from 'react';
import '@/app/globals.css';
import { ToastProvider } from '@/contexts/ToastContext';
import { ThemeProvider } from '@/components/ThemeProvider';
import { GlobalLoadingBar } from '@/components/ui/GlobalLoadingBar';
import { Analytics } from '@vercel/analytics/next';

function resolveMetadataBase(): URL {
  const raw = process.env.NEXT_PUBLIC_APP_URL || process.env.NEXTAUTH_URL || 'https://tallymm.shop';
  try {
    return new URL(raw);
  } catch {
    return new URL('https://tallymm.shop');
  }
}

export const metadata: Metadata = {
  metadataBase: resolveMetadataBase(),
  title: {
    default: 'TallyMM — Enterprise Retail POS for Myanmar',
    template: '%s | TallyMM',
  },
  description:
    'TallyMM is a modern bilingual (English / Myanmar) Point of Sale, inventory, credit ledger, shift cash drawer, and profit analytics platform built for Myanmar retail shops, mini-marts, and pharmacies.',
  keywords: [
    'POS',
    'Point of Sale',
    'Myanmar POS',
    'TallyMM',
    'Retail POS',
    'Inventory',
    'Mini-Mart POS',
    'Pharmacy POS',
  ],
  authors: [{ name: 'TallyMM Team' }],
  manifest: '/manifest.json',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'TallyMM',
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/favicon.png', sizes: '48x48', type: 'image/png' },
      { url: '/favicon-96.png', sizes: '96x96', type: 'image/png' },
      { url: '/icon-192.png', sizes: '192x192', type: 'image/png' },
      { url: '/logo.svg', type: 'image/svg+xml' },
    ],
    shortcut: '/favicon.ico',
    apple: '/icon-192.png',
  },
  openGraph: {
    type: 'website',
    siteName: 'TallyMM',
    title: 'TallyMM — Enterprise Retail POS for Myanmar',
    description:
      'Bilingual EN/MM cloud POS for Myanmar retail stores: barcode checkout, 58mm/80mm thermal receipts, stock & expiry tracking, credit ledger, shifts, and P&L reports.',
    url: '/',
    images: [
      {
        url: '/og-image.png',
        width: 1200,
        height: 630,
        alt: 'TallyMM — Enterprise Cloud POS & Profit for Myanmar Retail',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'TallyMM — Enterprise Retail POS for Myanmar',
    description:
      'Bilingual EN/MM cloud POS for Myanmar retail shops: thermal printing, barcode scanning, inventory, credit ledger, and net profit reports.',
    images: ['/og-image.png'],
  },
  verification: {
    google: 'IJ40V9dpZ6AeORdfq24ukZ9GDEMHdesiZDj4FjUCJLw',
  },
};

const STRUCTURED_DATA_JSON = JSON.stringify({
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      name: 'TallyMM',
      alternateName: 'TallyMM Business Solutions',
      url: 'https://tallymm.shop',
      logo: 'https://tallymm.shop/icon-512.png',
      email: 'support@tallymm.shop',
    },
    {
      '@type': 'WebSite',
      name: 'TallyMM',
      alternateName: 'TallyMM POS',
      url: 'https://tallymm.shop',
      inLanguage: ['en', 'my'],
    },
    {
      '@type': 'SoftwareApplication',
      name: 'TallyMM',
      applicationCategory: 'BusinessApplication',
      operatingSystem: 'Web, Android, Windows, macOS, iOS',
      url: 'https://tallymm.shop',
      description:
        'Bilingual (English & Myanmar) cloud retail POS, inventory, credit ledger, Bluetooth thermal printing, shift cash drawer, and net profit accounting system built for Myanmar shops.',
      offers: {
        '@type': 'Offer',
        price: '0',
        priceCurrency: 'MMK',
      },
    },
  ],
});

const THEME_INIT_SCRIPT = `(function(){try{var raw=localStorage.getItem('tallymm-app-store');var parsed=raw?JSON.parse(raw):null;var st=parsed&&parsed.state?parsed.state:null;var ver=parsed&&typeof parsed.version==='number'?parsed.version:0;var t=st&&st.theme==='dark'?'dark':'light';var lightMap={teal:'#068173',cobalt:'#1F559E',amber:'#D97706',indigo:'#4F46E5',rose:'#E11D48',slate:'#122236'};var darkMap={teal:'#122236',cobalt:'#0B2449',amber:'#92400E',indigo:'#3730A3',rose:'#9F1239',slate:'#0B1624'};var rawA=st&&st.accent;if(ver<3&&(rawA==='cobalt'||rawA==='emerald'||rawA==='blue'||(ver<2&&rawA==='amber'))){rawA='teal';}var a=rawA&&lightMap[rawA]?rawA:'teal';document.documentElement.setAttribute('data-theme',t);document.documentElement.setAttribute('data-accent',a);var tc=t==='dark'?darkMap[a]:lightMap[a];var m=document.querySelector('meta[name="theme-color"]');if(m){m.setAttribute('content',tc);}if(st&&st.language==='mm'){document.documentElement.lang='my';}}catch(e){document.documentElement.setAttribute('data-theme','light');document.documentElement.setAttribute('data-accent','teal');}})();`;

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const nonce = (await headers()).get('x-nonce') ?? undefined;

  return (
    <html lang="en" data-theme="light" data-accent="teal" suppressHydrationWarning>
      <head>
        <meta name="theme-color" content="#068173" />
        <script
          type="application/ld+json"
          nonce={nonce}
          dangerouslySetInnerHTML={{ __html: STRUCTURED_DATA_JSON }}
        />
        <script nonce={nonce} dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <ToastProvider>
          <ThemeProvider>
            <Suspense fallback={null}>
              <GlobalLoadingBar />
            </Suspense>
            {children}
          </ThemeProvider>
        </ToastProvider>
        <Analytics />
      </body>
    </html>
  );
}
