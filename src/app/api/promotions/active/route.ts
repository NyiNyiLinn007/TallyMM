import { NextRequest, NextResponse } from 'next/server';
import { ApiError, handleApiError, requireAuth } from '@/lib/apiAuth';
import { hasModulePermission } from '@/lib/permissions';
import { consumeRateLimit } from '@/lib/rateLimit';
import {
  listPublicActivePromotions,
  lookupActivePromotionByCode,
} from '@/services/promotionService';

export async function GET(request: NextRequest) {
  try {
    const user = await requireAuth();
    const canViewActivePromotions =
      hasModulePermission(user.store.permissions, 'pos', 'view', user.store.isOwner) ||
      hasModulePermission(user.store.permissions, 'promotions', 'view', user.store.isOwner);
    if (!canViewActivePromotions) {
      throw new ApiError('Forbidden: Insufficient permissions', 403);
    }

    const codeParam = request.nextUrl.searchParams.get('code');
    if (codeParam !== null) {
      if (!user.store.planFeatures.promotions) {
        return NextResponse.json({ promotion: null }, { headers: { 'Cache-Control': 'no-store' } });
      }
      const rate = await consumeRateLimit(`promo-code:${user.storeId}:${user.id}`, {
        limit: 30,
        windowMs: 60_000,
      });
      if (!rate.allowed) {
        throw new ApiError(
          'Too many promo code lookups. Please wait a moment and try again.',
          429,
          'RATE_LIMITED'
        );
      }
      const promotion = await lookupActivePromotionByCode(user.storeId, codeParam);
      return NextResponse.json({ promotion }, { headers: { 'Cache-Control': 'no-store' } });
    }

    if (!user.store.planFeatures.promotions) {
      return NextResponse.json(
        { promotions: [], hasCodePromotions: false },
        { headers: { 'Cache-Control': 'no-store' } }
      );
    }
    const result = await listPublicActivePromotions(user.storeId);
    return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return handleApiError(error, 'Failed to fetch active promotions');
  }
}
