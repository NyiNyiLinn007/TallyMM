import { getAllPlanConfigs, getPlatformConfig } from '@/lib/planCache';
import { resolveEffectiveTrialOffer } from '@/lib/planHelpers';
import { PublicNavbar } from '@/components/marketing/PublicNavbar';
import { PublicFooter } from '@/components/marketing/PublicFooter';
import { GuideClient } from '@/components/guide/GuideClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'User Guide & Manual',
  description:
    'Complete bilingual (English & Myanmar) step-by-step TallyMM POS user manual with screenshots covering POS checkout, Bluetooth thermal printers, barcode scanners, shifts, credit ledger, stocktake, P&L reports, and billing.',
  alternates: {
    canonical: '/guide',
  },
  openGraph: {
    title: 'TallyMM Complete User Guide & Manual (EN / MM)',
    description:
      'Step-by-step Myanmar & English guide with screenshots for POS checkout, Bluetooth thermal printers, barcode scanners, shifts, credit ledger, and P&L reports.',
    url: '/guide',
    images: [{ url: '/og-image.png', width: 1200, height: 630, alt: 'TallyMM User Guide' }],
  },
};

export default async function GuidePage() {
  const [allPlans, platformConfig] = await Promise.all([
    getAllPlanConfigs(),
    getPlatformConfig(),
  ]);
  const offer = resolveEffectiveTrialOffer(platformConfig, allPlans);

  return (
    <div style={{ minHeight: '100vh', background: 'var(--bg-primary)', color: 'var(--text-primary)' }}>
      <div className="no-print">
        <PublicNavbar
          allowSelfRegistration={offer.canSelfRegister}
          trialDays={offer.days}
        />
      </div>
      <GuideClient supportTelegram={platformConfig.supportTelegram} />
      <div className="no-print">
        <PublicFooter
          support={{
            phone: platformConfig.supportPhone,
            viber: platformConfig.supportViber,
            telegram: platformConfig.supportTelegram,
            email: platformConfig.supportEmail,
          }}
          allowSelfRegistration={offer.canSelfRegister}
          trialDays={offer.days}
        />
      </div>
    </div>
  );
}
