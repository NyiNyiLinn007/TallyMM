import { NextRequest, NextResponse } from 'next/server';
import { DataMigrationError } from '@/lib/dataMigration';
import {
  ApiError,
  handleApiError,
  requireAuth,
  validateCsrf,
} from '@/lib/apiAuth';
import { hasCapability, hasModulePermission } from '@/lib/permissions';
import { assertPlanFeature } from '@/lib/plans';
import { consumeRateLimit } from '@/lib/rateLimit';
import {
  generateMigrationExport,
  MAX_MIGRATION_FILE_SIZE,
  processMigrationImport,
} from '@/services/dataMigrationService';

export const runtime = 'nodejs';
export const maxDuration = 60;

/**
 * GET is disabled for full data exports to prevent cookie-bearing cross-origin or
 * `<img src="/api/data-migration?mode=export">` CSRF/DoS triggers (S-4).
 * Use CSRF-protected POST with JSON `{ mode: 'template' | 'export' }`.
 */
export async function GET() {
  return NextResponse.json(
    { error: 'Use POST with CSRF protection to download migration workbooks.' },
    { status: 405, headers: { Allow: 'POST' } }
  );
}

export async function POST(request: NextRequest) {
  try {
    await validateCsrf(request);
    // Single DB auth lookup for all permission/capability checks
    const operator = await requireAuth();
    assertPlanFeature(operator.store.planFeatures, 'dataMigration');

    const contentType = request.headers.get('content-type') || '';

    // Mode 1: JSON body -> Download Template or Full Export (CSRF-protected POST, S-4)
    if (contentType.includes('application/json')) {
      if (
        !hasModulePermission(operator.store.permissions, 'settings', 'view', operator.store.isOwner)
      ) {
        throw new ApiError('You do not have permission to view settings', 403, 'ROLE_PERMISSION_DENIED');
      }
      if (!hasCapability(operator.store.permissions, 'exportData', operator.store.isOwner)) {
        throw new ApiError('Your role does not permit exporting store data', 403, 'CAPABILITY_DENIED');
      }

      const limit = await consumeRateLimit(`data-migration:download:${operator.id}`, {
        limit: 20,
        windowMs: 60 * 60 * 1000,
      });
      if (!limit.allowed) {
        return NextResponse.json(
          { error: 'Too many migration downloads. Please try again later.' },
          { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
        );
      }

      const body = (await request.json().catch(() => ({}))) as { mode?: unknown };
      const mode = body.mode === 'export' ? 'export' : body.mode === 'template' ? 'template' : null;
      if (!mode) {
        return NextResponse.json({ error: 'Invalid download mode' }, { status: 400 });
      }

      const { buffer, filename } = await generateMigrationExport(mode, operator);
      return new NextResponse(new Uint8Array(buffer), {
        status: 200,
        headers: {
          'Content-Type': 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
          'Content-Disposition': `attachment; filename="${filename}"`,
          'Cache-Control': 'no-store',
        },
      });
    }

    // Mode 2: multipart/form-data -> Import Excel workbook
    if (
      !hasModulePermission(operator.store.permissions, 'settings', 'edit', operator.store.isOwner)
    ) {
      throw new ApiError('You do not have permission to edit settings', 403, 'ROLE_PERMISSION_DENIED');
    }
    if (!hasCapability(operator.store.permissions, 'exportData', operator.store.isOwner)) {
      throw new ApiError('Your role does not permit data migration imports', 403, 'CAPABILITY_DENIED');
    }
    if (!hasCapability(operator.store.permissions, 'viewCostAndProfit', operator.store.isOwner)) {
      throw new ApiError(
        'Your role requires View Cost & Profit capability for data migration imports',
        403,
        'CAPABILITY_DENIED'
      );
    }

    const limit = await consumeRateLimit(`data-migration:import:${operator.id}`, {
      limit: 3,
      windowMs: 60 * 60 * 1000,
    });
    if (!limit.allowed) {
      return NextResponse.json(
        { error: 'Too many migration imports. Please try again later.' },
        { status: 429, headers: { 'Retry-After': String(limit.retryAfterSeconds) } }
      );
    }

    const formData = await request.formData();
    const file = formData.get('file');
    if (!file || typeof file !== 'object' || !('arrayBuffer' in file)) {
      return NextResponse.json({ error: 'Please choose an Excel file to import' }, { status: 400 });
    }

    const upload = file as { arrayBuffer: () => Promise<ArrayBuffer>; size?: number; name?: string };
    if ((upload.size ?? 0) > MAX_MIGRATION_FILE_SIZE) {
      return NextResponse.json({ error: 'Excel file must be 4 MB or smaller' }, { status: 400 });
    }
    if (!(upload.name || '').toLowerCase().endsWith('.xlsx')) {
      return NextResponse.json({ error: 'Only .xlsx files are supported' }, { status: 400 });
    }

    const buffer = Buffer.from(await upload.arrayBuffer());
    const result = await processMigrationImport(buffer, upload.name || 'upload.xlsx', operator);
    return NextResponse.json(result, { headers: { 'Cache-Control': 'no-store' } });
  } catch (error) {
    if (error instanceof DataMigrationError) {
      return NextResponse.json({ error: error.message, details: error.details }, { status: error.status });
    }
    return handleApiError(error, 'Failed to process Excel data migration');
  }
}
