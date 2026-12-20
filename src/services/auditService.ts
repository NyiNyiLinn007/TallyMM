import type { Prisma, PrismaClient } from '@prisma/client';
import prisma from '@/lib/prisma';
import { parseMyanmarDateBoundary } from '@/lib/utils';

export type AuditAction =
  | 'SALE_VOID'
  | 'SALE_REFUND'
  | 'SALE_PARTIAL_REFUND'
  | 'OFFLINE_SALE_SYNCED'
  | 'PRICE_OVERRIDE'
  | 'PRODUCT_PRICE_CHANGE'
  | 'STOCK_ADJUSTMENT'
  | 'PURCHASE_ORDER_CREATED'
  | 'PURCHASE_ORDER_CANCELLED'
  | 'SUPPLIER_DEBT_REPAYMENT'
  | 'CUSTOMER_DEBT_REPAYMENT'
  | 'SHIFT_CLOSED'
  | 'USER_CREATED'
  | 'USER_UPDATED'
  | 'ROLE_CREATED'
  | 'ROLE_UPDATED'
  | 'ROLE_DELETED'
  | 'STORE_CREATED'
  | 'SETTINGS_UPDATED'
  | 'DATA_MIGRATION_IMPORT'
  | 'DATA_MIGRATION_EXPORT'
  | 'CUSTOMER_CREDIT_RECONCILED'
  | 'STOCKTAKE_COMPLETED'
  | 'PROMOTION_UPDATED'
  | 'QUOTATION_CREATED'
  | 'EXPENSE_CREATED'
  | 'EXPENSE_UPDATED'
  | 'EXPENSE_DELETED'
  | 'SUBSCRIPTION_SLIP_SUBMITTED'
  | 'SUBSCRIPTION_SLIP_CANCELLED'
  | 'SUBSCRIPTION_EXPIRY_REMINDER_SENT'
  | 'VOUCHER_REDEEMED'
  | 'DEMO_DATA_LOADED'
  | 'DEMO_DATA_CLEARED'
  | 'FEEDBACK_SUBMITTED';

export type AuditEntityType =
  | 'SALE'
  | 'PRODUCT'
  | 'INVENTORY'
  | 'CUSTOMER'
  | 'SUPPLIER'
  | 'PURCHASE_ORDER'
  | 'SHIFT'
  | 'USER'
  | 'ROLE'
  | 'STORE'
  | 'SUBSCRIPTION'
  | 'SETTINGS'
  | 'DATA_MIGRATION'
  | 'STOCKTAKE'
  | 'PROMOTION'
  | 'QUOTATION'
  | 'EXPENSE'
  | 'FEEDBACK';

export interface AuditLogInput {
  storeId: string;
  userId: string;
  action: AuditAction;
  entityType: AuditEntityType;
  entityId?: string | null;
  summary: string;
  metadata?: Prisma.InputJsonValue;
}

type PrismaLike = PrismaClient | Prisma.TransactionClient;

/**
 * Records an immutable store-scoped security/activity audit trail entry.
 * Works both inside a Prisma $transaction (pass `tx`) and standalone (defaults to `prisma`).
 */
export async function logAudit(
  input: AuditLogInput,
  db: PrismaLike = prisma
): Promise<void> {
  const isInsideTransaction = db !== prisma;
  try {
    await db.auditLog.create({
      data: {
        storeId: input.storeId,
        userId: input.userId,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId ?? null,
        summary: input.summary.slice(0, 500),
        metadata: input.metadata ?? undefined,
      },
    });
  } catch (err) {
    console.error('[AuditLog] Failed to persist audit entry:', err);
    // Inside an interactive PostgreSQL $transaction, a failed statement puts the
    // transaction into 25P02 aborted state; swallowing the error would cause either a
    // cryptic downstream 25P02 failure or a silent rollback on COMMIT. Always rethrow
    // so transactional mutations remain atomic and never lose audit integrity.
    if (isInsideTransaction) {
      throw err;
    }
  }
}

export interface ListAuditLogsFilters {
  storeId: string;
  startDate?: string | null;
  endDate?: string | null;
  action?: string | null;
  entityType?: string | null;
  userId?: string | null;
  search?: string | null;
  page?: number;
  limit?: number;
  viewerIsPlatformAdmin?: boolean;
  viewerCanViewCost?: boolean;
}

const COST_SENSITIVE_METADATA_KEYS = new Set([
  'oldCost',
  'newCost',
  'costPrice',
  'appliedCostPrice',
  'unitCost',
  'belowCost',
  'totalVarianceValue',
  'previousProductSnapshots',
  'previousBalance',
  'newCreditBalance',
]);

const COST_SENSITIVE_PO_AP_ACTIONS = new Set([
  'PURCHASE_ORDER_CREATED',
  'PURCHASE_ORDER_CANCELLED',
  'SUPPLIER_DEBT_REPAYMENT',
]);

function stripCostSensitiveMetadata(value: unknown, stripTotals: boolean): unknown {
  if (Array.isArray(value)) {
    return value.map((item) => stripCostSensitiveMetadata(item, stripTotals));
  }
  if (value && typeof value === 'object') {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (COST_SENSITIVE_METADATA_KEYS.has(k)) continue;
      if (stripTotals && (k === 'totalAmount' || k === 'paidAmount' || k === 'dueAmount')) continue;
      out[k] = stripCostSensitiveMetadata(v, stripTotals);
    }
    return out;
  }
  return value;
}

function redactCostSensitiveSummary(action: string, summary: string): string {
  if (action === 'PRODUCT_PRICE_CHANGE') {
    return summary
      .replace(/Cost:\s*[\d,.\s]+->\s*[\d,.\s]+K(?:,\s*)?/gi, 'Cost: [Restricted], ')
      .replace(/,\s*\)/g, ')')
      .replace(/,\s*$/g, '');
  }
  if (action === 'STOCKTAKE_COMPLETED') {
    return summary.replace(/\(Net value:[^)]*\)/gi, '(Net value: [Restricted])');
  }
  if (action === 'PURCHASE_ORDER_CREATED' || action === 'PURCHASE_ORDER_CANCELLED') {
    return summary.replace(/\b[\d,.]+\s*K\b/g, '[Restricted]');
  }
  if (action === 'SUPPLIER_DEBT_REPAYMENT') {
    return summary.replace(/\b[\d,.]+\s*K\b/g, '[Restricted]');
  }
  return summary;
}

export async function listAuditLogs(filters: ListAuditLogsFilters) {
  const page = Math.max(1, filters.page ?? 1);
  const limit = Math.min(200, Math.max(1, filters.limit ?? 50));

  const where: Prisma.AuditLogWhereInput = {
    storeId: filters.storeId,
  };

  if (filters.action) {
    where.action = filters.action;
  }
  if (filters.entityType) {
    where.entityType = filters.entityType;
  }
  if (filters.userId) {
    where.userId = filters.userId;
  }
  if (filters.search && filters.search.trim()) {
    where.OR = [
      { summary: { contains: filters.search.trim(), mode: 'insensitive' } },
      { entityId: { contains: filters.search.trim(), mode: 'insensitive' } },
    ];
  }
  if (filters.startDate || filters.endDate) {
    where.createdAt = {};
    if (filters.startDate) {
      const start = parseMyanmarDateBoundary(filters.startDate, false);
      if (start) where.createdAt.gte = start;
    }
    if (filters.endDate) {
      const end = parseMyanmarDateBoundary(filters.endDate, true);
      if (end) where.createdAt.lte = end;
    }
  }

  const [logs, total] = await Promise.all([
    prisma.auditLog.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
            role: true,
            isPlatformAdmin: true,
            storeMemberships: {
              where: { storeId: filters.storeId },
              select: { storeRole: { select: { name: true } } },
              take: 1,
            },
          },
        },
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.auditLog.count({ where }),
  ]);

  const canViewCost = filters.viewerCanViewCost ?? true;

  return {
    logs: logs.map((l) => {
      const isExternalPlatformAdmin =
        Boolean(l.user?.isPlatformAdmin) &&
        (l.user?.storeMemberships.length ?? 0) === 0 &&
        !filters.viewerIsPlatformAdmin;
      const stripTotals = COST_SENSITIVE_PO_AP_ACTIONS.has(l.action);
      const safeSummary = canViewCost ? l.summary : redactCostSensitiveSummary(l.action, l.summary);
      const safeMetadata = canViewCost
        ? l.metadata
        : l.metadata !== null && l.metadata !== undefined
          ? stripCostSensitiveMetadata(l.metadata, stripTotals)
          : l.metadata;
      return {
        ...l,
        summary: safeSummary,
        metadata: safeMetadata,
        user: l.user
          ? {
              id: l.user.id,
              name: isExternalPlatformAdmin ? 'TallyMM Platform Support' : l.user.name,
              email: isExternalPlatformAdmin ? 'support@tallymm.shop' : l.user.email,
              role: isExternalPlatformAdmin
                ? 'PLATFORM_ADMIN'
                : l.user.storeMemberships[0]?.storeRole.name || l.user.role,
            }
          : l.user,
        createdAt: l.createdAt.toISOString(),
      };
    }),
    pagination: {
      page,
      limit,
      total,
      totalPages: Math.max(1, Math.ceil(total / limit)),
    },
  };
}
