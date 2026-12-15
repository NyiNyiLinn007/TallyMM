import { NextResponse } from 'next/server';
import { handleApiError, requirePermission } from '@/lib/apiAuth';
import { hasCapability, hasModulePermission } from '@/lib/permissions';
import { assertPlanFeature } from '@/lib/plans';
import { generateArApAgingReport } from '@/services/agingService';

export async function GET() {
  try {
    const user = await requirePermission('reports', 'view');
    assertPlanFeature(user.store.planFeatures, 'advancedReports');
    const canViewCost = hasCapability(
      user.store.permissions,
      'viewCostAndProfit',
      user.store.isOwner
    );
    const includeReceivables =
      user.store.planFeatures.creditLedger &&
      hasModulePermission(user.store.permissions, 'customers', 'view', user.store.isOwner);
    const includePayables =
      canViewCost &&
      user.store.planFeatures.suppliersAndPurchases &&
      hasModulePermission(user.store.permissions, 'suppliers', 'view', user.store.isOwner);

    const report = await generateArApAgingReport(user.storeId, new Date(), {
      includeReceivables,
      includePayables,
    });
    return NextResponse.json(report, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return handleApiError(error, 'Failed to generate AR/AP aging report');
  }
}
