import { NextRequest, NextResponse } from 'next/server';
import { ApiError, handleApiError, requirePermission, validateCsrf } from '@/lib/apiAuth';
import { cancelSubscriptionPaymentRequest } from '@/services/billingService';

export async function DELETE(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await validateCsrf(request);
    const user = await requirePermission('settings', 'edit');
    if (!user.store.isOwner) {
      throw new ApiError('Only the store owner can cancel pending payment requests', 403);
    }

    const { id } = await context.params;
    const cancelled = await cancelSubscriptionPaymentRequest(id, user);
    return NextResponse.json(cancelled);
  } catch (error) {
    return handleApiError(error, 'Failed to cancel payment request');
  }
}
