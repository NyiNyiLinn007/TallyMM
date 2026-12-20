import crypto from 'node:crypto';
import prisma from '@/lib/prisma';
import { ApiError, type AuthUser } from '@/lib/apiAuth';
import { hasModulePermission } from '@/lib/permissions';
import {
  assertPlanFeature,
  evaluateLifecycleTransition,
  getPlatformConfig,
  getStoreUsageSummary,
  resolveUserStoreBranchEntitlement,
} from '@/lib/plans';
import { serializePrismaData } from '@/lib/number';
import { pruneExpiredRateLimits } from '@/lib/rateLimit';
import { createStoreWithOwner } from '@/lib/tenantContext';
import type { UpdateSettingsInput } from '@/lib/validations';
import { logAudit } from '@/services/auditService';
import { notifyOwnerSubscriptionReminder } from '@/services/billingEmailService';

export async function getUserStoresOverview(user: AuthUser, wantUsage: boolean) {
  const canViewUsage =
    user.isPlatformAdmin ||
    user.store.isOwner ||
    hasModulePermission(user.store.permissions, 'settings', 'view', user.store.isOwner);
  const includeUsage = wantUsage && Boolean(user.storeId) && canViewUsage;

  let ownerUserId: string | undefined = user.store.isOwner ? user.id : undefined;
  if (includeUsage && !ownerUserId) {
    const storeOwner = await prisma.storeMember.findFirst({
      where: { storeId: user.storeId, isOwner: true, isActive: true },
      select: { userId: true },
    });
    ownerUserId = storeOwner?.userId;
  }

  const usage = includeUsage
    ? await getStoreUsageSummary({
        storeId: user.storeId,
        ownerUserId,
        planQuotas: user.store.planQuotas,
      })
    : undefined;

  return {
    activeStoreId: user.storeId,
    activeStore: user.store,
    stores: user.stores,
    ...(usage ? { usage } : {}),
  };
}

export async function createStoreBranch(
  input: { name: string; businessType: string; phone?: string | null; address?: string | null },
  user: AuthUser
) {
  if (!user.store.isOwner && !user.isPlatformAdmin) {
    throw new ApiError('Only store owners can create additional store branches', 403);
  }

  const { store } = await prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT 1 FROM "User" WHERE "id" = ${user.id} FOR UPDATE`;

    const { ownedCount, hasUnlimited, maxAllowed, qualifyingStore } =
      await resolveUserStoreBranchEntitlement(user.id, tx);

    if (!user.isPlatformAdmin && !hasUnlimited && ownedCount >= maxAllowed) {
      throw new ApiError(
        `Your current plan allows up to ${maxAllowed} store(s). Upgrade to a multi-branch plan to create additional branches.`,
        403,
        'PLAN_LIMIT_REACHED',
        { quota: 'maxStores', current: ownedCount, limit: maxAllowed }
      );
    }

    const created = await createStoreWithOwner({
      ownerUserId: user.id,
      name: input.name,
      businessType: input.businessType,
      phone: input.phone ?? null,
      address: input.address ?? null,
      planCode: qualifyingStore ? qualifyingStore.planCode : 'FREE',
      subscriptionStatus: qualifyingStore?.subscriptionStatus ?? 'ACTIVE',
      currentPeriodStart: qualifyingStore?.currentPeriodStart ?? null,
      currentPeriodEnd: qualifyingStore?.currentPeriodEnd ?? null,
      trialEndsAt: qualifyingStore?.trialEndsAt ?? null,
      graceEndsAt: qualifyingStore?.graceEndsAt ?? null,
      onboardingCompleted: true,
      tx,
    });

    await logAudit(
      {
        storeId: created.store.id,
        userId: user.id,
        action: 'STORE_CREATED',
        entityType: 'STORE',
        entityId: created.store.id,
        summary: `Created new store branch "${created.store.name}"`,
        metadata: {
          storeId: created.store.id,
          slug: created.store.slug,
          planCode: created.store.planCode,
        },
      },
      tx
    );

    return created;
  });

  return {
    id: store.id,
    name: store.name,
    slug: store.slug,
    planCode: store.planCode,
    subscriptionStatus: store.subscriptionStatus,
  };
}

export async function getStoreSettings(user: AuthUser) {
  const existing = await prisma.settings.findUnique({
    where: { storeId: user.storeId },
  });

  const settings =
    existing ??
    (await prisma.settings.upsert({
      where: { storeId: user.storeId },
      update: {},
      create: {
        storeId: user.storeId,
        businessName: user.store.name || 'TallyMM',
        businessNameMm: user.store.name || 'TallyMM',
        taxRate: 0,
        currencySymbol: 'K',
      },
    }));

  return serializePrismaData(settings);
}

export async function updateStoreSettings(parsed: UpdateSettingsInput, user: AuthUser) {
  const {
    businessName,
    businessNameMm,
    address,
    phone,
    email,
    taxRate,
    currencySymbol,
    logo,
    receiptFooter,
    loyaltyEnabled,
    loyaltyEarnRate,
    loyaltyRedeemRate,
    mobileBankingQrUrl,
    mobileBankingName,
  } = parsed;

  if (
    loyaltyEnabled !== undefined ||
    loyaltyEarnRate !== undefined ||
    loyaltyRedeemRate !== undefined
  ) {
    assertPlanFeature(user.store.planFeatures, 'loyaltyPoints');
  }

  const hashQrFingerprint = (val: string | null | undefined): string | null => {
    const trimmed = val?.trim();
    if (!trimmed) return null;
    return crypto.createHash('sha256').update(trimmed).digest('hex').slice(0, 12);
  };

  const settings = await prisma.$transaction(async (tx) => {
    const previous = await tx.settings.findUnique({
      where: { storeId: user.storeId },
      select: { mobileBankingName: true, mobileBankingQrUrl: true },
    });

    const saved = await tx.settings.upsert({
      where: { storeId: user.storeId },
      update: {
        ...(businessName !== undefined && { businessName }),
        ...(businessNameMm !== undefined && { businessNameMm: businessNameMm || null }),
        ...(address !== undefined && { address: address || null }),
        ...(phone !== undefined && { phone: phone || null }),
        ...(email !== undefined && { email: email || null }),
        ...(taxRate !== undefined && { taxRate: Number(taxRate) }),
        ...(currencySymbol !== undefined && { currencySymbol }),
        ...(logo !== undefined && { logo: logo || null }),
        ...(receiptFooter !== undefined && { receiptFooter: receiptFooter || null }),
        ...(loyaltyEnabled !== undefined && { loyaltyEnabled }),
        ...(loyaltyEarnRate !== undefined && { loyaltyEarnRate }),
        ...(loyaltyRedeemRate !== undefined && { loyaltyRedeemRate }),
        ...(mobileBankingQrUrl !== undefined && { mobileBankingQrUrl: mobileBankingQrUrl || null }),
        ...(mobileBankingName !== undefined && { mobileBankingName: mobileBankingName || null }),
      },
      create: {
        storeId: user.storeId,
        businessName: businessName || user.store.name || 'TallyMM',
        businessNameMm: businessNameMm || 'TallyMM',
        address: address || null,
        phone: phone || null,
        email: email || null,
        taxRate: taxRate !== undefined ? Number(taxRate) : 0,
        currencySymbol: currencySymbol || 'K',
        logo: logo || null,
        receiptFooter: receiptFooter || null,
        loyaltyEnabled: loyaltyEnabled ?? true,
        loyaltyEarnRate: loyaltyEarnRate ?? 1000,
        loyaltyRedeemRate: loyaltyRedeemRate ?? 10,
        mobileBankingQrUrl: mobileBankingQrUrl || null,
        mobileBankingName: mobileBankingName || 'KBZPay / WavePay',
      },
    });

    const storeSyncData: { name?: string; phone?: string | null; address?: string | null } = {};
    if (businessName !== undefined && businessName.trim()) {
      storeSyncData.name = businessName.trim();
    }
    if (phone !== undefined) storeSyncData.phone = phone || null;
    if (address !== undefined) storeSyncData.address = address || null;
    if (Object.keys(storeSyncData).length > 0) {
      await tx.store.update({
        where: { id: user.storeId },
        data: storeSyncData,
      });
    }

    const oldQrHash = hashQrFingerprint(previous?.mobileBankingQrUrl);
    const newQrHash = hashQrFingerprint(saved.mobileBankingQrUrl);
    const qrChanged = mobileBankingQrUrl !== undefined && oldQrHash !== newQrHash;
    const bankingNameChanged =
      mobileBankingName !== undefined &&
      (previous?.mobileBankingName ?? null) !== (saved.mobileBankingName ?? null);

    await logAudit(
      {
        storeId: user.storeId,
        userId: user.id,
        action: 'SETTINGS_UPDATED',
        entityType: 'SETTINGS',
        entityId: saved.id,
        summary: qrChanged
          ? `Updated store settings (${Object.keys(parsed).join(', ')}) — Mobile Banking QR changed (${oldQrHash ?? 'none'} -> ${newQrHash ?? 'removed'})`
          : `Updated store settings (${Object.keys(parsed).join(', ')})`,
        metadata: {
          updatedFields: Object.keys(parsed),
          ...(qrChanged
            ? {
                mobileBankingQrChanged: true,
                oldQrFingerprint: oldQrHash,
                newQrFingerprint: newQrHash,
              }
            : {}),
          ...(bankingNameChanged
            ? {
                oldMobileBankingName: previous?.mobileBankingName ?? null,
                newMobileBankingName: saved.mobileBankingName ?? null,
              }
            : {}),
        },
      },
      tx
    );

    return saved;
  });

  return serializePrismaData(settings);
}

export async function runSubscriptionLifecycleCron(now = new Date()) {
  const platform = await getPlatformConfig();

  const in4Days = new Date(now.getTime() + 4 * 86_400_000);
  const candidateStores = await prisma.store.findMany({
    where: {
      isActive: true,
      planCode: { not: 'FREE' },
      subscriptionStatus: { in: ['TRIALING', 'ACTIVE', 'PAST_DUE'] },
      OR: [
        { trialEndsAt: { lte: in4Days } },
        { currentPeriodEnd: { lte: in4Days } },
        { graceEndsAt: { lte: in4Days } },
      ],
    },
    select: {
      id: true,
      name: true,
      planCode: true,
      subscriptionStatus: true,
      trialEndsAt: true,
      currentPeriodEnd: true,
      graceEndsAt: true,
      isActive: true,
      members: {
        where: { isOwner: true, isActive: true },
        select: { userId: true },
        take: 1,
      },
    },
    orderBy: [{ currentPeriodEnd: 'asc' }, { trialEndsAt: 'asc' }],
    take: 500,
  });

  let trialsExpired = 0;
  let enteredGrace = 0;
  let downgradedToFree = 0;
  let skippedConcurrent = 0;
  let failedStores = 0;
  let remindersSent = 0;

  const fiveDaysAgo = new Date(now.getTime() - 5 * 86_400_000);
  const candidateStoreIds = candidateStores.map((s) => s.id);
  const recentReminderLogs =
    candidateStoreIds.length > 0
      ? await prisma.auditLog.findMany({
          where: {
            storeId: { in: candidateStoreIds },
            action: 'SUBSCRIPTION_EXPIRY_REMINDER_SENT',
            createdAt: { gte: fiveDaysAgo },
          },
          select: { storeId: true },
          distinct: ['storeId'],
        })
      : [];
  const recentlyRemindedStoreIds = new Set(recentReminderLogs.map((l) => l.storeId));

  for (const store of candidateStores) {
    try {
      const transition = evaluateLifecycleTransition(store, platform.gracePeriodDays, now);
      if (transition.changed) {
        const updated = await prisma.store.updateMany({
          where: {
            id: store.id,
            planCode: store.planCode,
            subscriptionStatus: store.subscriptionStatus,
            trialEndsAt: store.trialEndsAt,
            currentPeriodEnd: store.currentPeriodEnd,
            graceEndsAt: store.graceEndsAt,
          },
          data: {
            planCode: transition.nextPlanCode,
            subscriptionStatus: transition.nextStatus,
            graceEndsAt: transition.nextGraceEndsAt,
          },
        });

        if (updated.count === 0) {
          skippedConcurrent += 1;
          continue;
        }

        if (transition.reason === 'TRIAL_EXPIRED') trialsExpired += 1;
        else if (transition.reason === 'ENTERED_GRACE') {
          enteredGrace += 1;
          if (transition.nextGraceEndsAt) {
            const sent = await notifyOwnerSubscriptionReminder({
              storeId: store.id,
              storeName: store.name,
              planCode: store.planCode,
              kind: 'ENTERED_GRACE',
              deadlineDate: transition.nextGraceEndsAt,
            });
            if (sent) remindersSent += 1;
          }
        } else if (transition.reason === 'GRACE_EXPIRED') downgradedToFree += 1;
        continue;
      }

      // Send 3-day advance expiry reminder (once per 5 days via AuditLog deduplication)
      const deadline =
        store.subscriptionStatus === 'TRIALING' ? store.trialEndsAt : store.currentPeriodEnd;
      if (
        deadline &&
        (store.subscriptionStatus === 'ACTIVE' || store.subscriptionStatus === 'TRIALING') &&
        !recentlyRemindedStoreIds.has(store.id)
      ) {
        const remainingMs = deadline.getTime() - now.getTime();
        if (remainingMs > 0 && remainingMs <= 3.5 * 86_400_000) {
          const daysLeft = Math.max(1, Math.ceil(remainingMs / 86_400_000));
          const sent = await notifyOwnerSubscriptionReminder({
            storeId: store.id,
            storeName: store.name,
            planCode: store.planCode,
            kind: 'EXPIRING_SOON',
            deadlineDate: deadline,
            daysLeft,
          });
          if (sent) {
            remindersSent += 1;
            recentlyRemindedStoreIds.add(store.id);
            const ownerUserId = store.members[0]?.userId;
            if (ownerUserId) {
              await logAudit({
                storeId: store.id,
                userId: ownerUserId,
                action: 'SUBSCRIPTION_EXPIRY_REMINDER_SENT',
                entityType: 'SUBSCRIPTION',
                entityId: store.id,
                summary: `Sent ${daysLeft}-day renewal reminder email for ${store.planCode} plan`,
                metadata: { planCode: store.planCode, deadline: deadline.toISOString(), daysLeft },
              });
            }
          }
        }
      }
    } catch (storeErr) {
      failedStores += 1;
      console.error(`[cron/subscriptions] Failed processing store ${store.id}:`, storeErr);
    }
  }

  const cutoff24h = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const [prunedTokens, prunedRateLimits] = await Promise.all([
    prisma.verificationToken.deleteMany({
      where: {
        OR: [{ expiresAt: { lt: cutoff24h } }, { consumedAt: { lt: cutoff24h } }],
      },
    }),
    pruneExpiredRateLimits(now),
  ]);

  return {
    ok: true,
    ranAt: now.toISOString(),
    checkedStores: candidateStores.length,
    trialsExpired,
    enteredGrace,
    downgradedToFree,
    remindersSent,
    skippedConcurrent,
    failedStores,
    prunedVerificationTokens: prunedTokens.count,
    prunedRateLimits: prunedRateLimits.count,
  };
}
