import { getAllPlanConfigs, getPlatformConfig } from '@/lib/planCache';
import { resolveEffectiveTrialOffer } from '@/lib/planHelpers';
import { PrivacyPageClient } from '@/components/marketing/LegalPagesClient';

export const dynamic = 'force-dynamic';

export const metadata = {
  title: 'Privacy Policy',
  alternates: {
    canonical: '/privacy',
  },
};

export default async function PrivacyPage() {
  const [allPlans, platformConfig] = await Promise.all([
    getAllPlanConfigs(),
    getPlatformConfig(),
  ]);
  const offer = resolveEffectiveTrialOffer(platformConfig, allPlans);

  return (
    <PrivacyPageClient
      allowSelfRegistration={offer.canSelfRegister}
      trialDays={offer.days}
      support={{
        phone: platformConfig.supportPhone,
        viber: platformConfig.supportViber,
        telegram: platformConfig.supportTelegram,
        email: platformConfig.supportEmail,
      }}
    />
  );
}
