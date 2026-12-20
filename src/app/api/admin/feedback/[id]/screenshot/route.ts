import { NextRequest, NextResponse } from 'next/server';
import { handleApiError, requirePlatformAdmin } from '@/lib/apiAuth';
import { getAdminFeedbackScreenshot } from '@/services/feedbackService';

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    await requirePlatformAdmin();
    const { id } = await context.params;
    const result = await getAdminFeedbackScreenshot(id);
    return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    return handleApiError(error, 'Failed to fetch feedback screenshot');
  }
}
