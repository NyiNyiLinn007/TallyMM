import { NextRequest, NextResponse } from 'next/server';
import { handleApiError, requireAuth } from '@/lib/apiAuth';
import { getStoreFeedbackScreenshot } from '@/services/feedbackService';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const user = await requireAuth();
    const { id } = await context.params;
    const result = await getStoreFeedbackScreenshot(id, user);
    return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return handleApiError(error, 'Failed to fetch feedback screenshot');
  }
}
