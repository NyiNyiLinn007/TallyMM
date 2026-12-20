import { NextRequest, NextResponse } from 'next/server';
import { handleApiError, requirePermission } from '@/lib/apiAuth';
import { getStoreSubscriptionRequestSlipImage } from '@/services/billingService';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requirePermission('settings', 'view');
    const { id } = await context.params;
    const result = await getStoreSubscriptionRequestSlipImage(id, user);
    return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return handleApiError(error, 'Failed to fetch payment slip image');
  }
}
