import bcrypt from 'bcryptjs';
import prisma from '@/lib/prisma';
import { ApiError } from '@/lib/apiAuth';
import { buildDefaultStoreRolesSeed } from '@/lib/permissions';
import { getPlanConfig, getPlatformConfig } from '@/lib/planCache';
import { slugifyStoreName } from '@/lib/tenantContext';
import { consumeRateLimit, normalizeRateLimitPart } from '@/lib/rateLimit';
import { notifyAdminTelegram } from '@/services/telegramBotService';
import { escapeTelegramHtml } from '@/lib/telegramKnowledge';
import { maskEmailAddress } from '@/lib/mailer';
import { issueVerificationOtp, verifyAndConsumeOtp } from '@/services/authTokenService';
import type { RegisterAccountInput } from '@/lib/validations';

const STALE_UNVERIFIED_SIGNUP_MS = 24 * 60 * 60 * 1000;

async function activateFreshTrialWindowOnFirstVerify(userId: string): Promise<void> {
  const platform = await getPlatformConfig({ bypassCache: true });
  const trialDays = Math.max(0, platform.defaultTrialDays);
  if (trialDays <= 0) return;

  const trialPlanCodeCandidate = platform.defaultTrialPlanCode || 'PRO';
  const trialPlanRow = await getPlanConfig(trialPlanCodeCandidate, { bypassCache: true });
  if (!trialPlanRow || !trialPlanRow.isActive || trialPlanRow.code === 'FREE') return;

  const freshTrialEndsAt = new Date(Date.now() + trialDays * 24 * 60 * 60 * 1000);
  await prisma.store.updateMany({
    where: {
      subscriptionStatus: 'TRIALING',
      members: {
        some: {
          userId,
          isOwner: true,
          isActive: true,
        },
      },
      subscriptionInvoices: { none: {} },
    },
    data: {
      planCode: trialPlanRow.code,
      trialEndsAt: freshTrialEndsAt,
    },
  });
}

export async function registerSelfServiceAccount(
  input: RegisterAccountInput,
  clientIp: string
) {
  const platform = await getPlatformConfig({ bypassCache: true });
  if (platform.maintenanceMode) {
    throw new ApiError(
      'TallyMM is currently undergoing scheduled maintenance. New signups are temporarily paused.',
      503,
      'MAINTENANCE_MODE'
    );
  }
  if (!platform.allowSelfRegistration) {
    throw new ApiError(
      'Public registration is currently paused by the platform administrator.',
      403,
      'REGISTRATION_DISABLED'
    );
  }

  const email = normalizeRateLimitPart(input.email);
  const [ipLimit, emailRegLimit] = await Promise.all([
    clientIp !== 'unknown'
      ? consumeRateLimit(`register:ip:${clientIp}`, {
          limit: 6,
          windowMs: 60 * 60 * 1000,
        })
      : Promise.resolve({ allowed: true, retryAfterSeconds: 0 }),
    consumeRateLimit(`register:email:${email}`, {
      limit: 4,
      windowMs: 60 * 60 * 1000,
    }),
  ]);
  if (!ipLimit.allowed || !emailRegLimit.allowed) {
    throw new ApiError(
      'Too many registration attempts. Please try again later.',
      429,
      'RATE_LIMITED'
    );
  }

  const fullName = input.name.trim();
  const shopName = input.shopName.trim();
  const businessType = input.businessType || 'RETAIL';
  const phone = input.phone?.trim() || null;
  const hashedPassword = await bcrypt.hash(input.password, 10);
  const now = new Date();

  const trialPlanCodeCandidate = platform.defaultTrialPlanCode || 'PRO';
  const trialPlanRow = await getPlanConfig(trialPlanCodeCandidate, { bypassCache: true });
  const trialDays = Math.max(0, platform.defaultTrialDays);
  const hasTrial = Boolean(
    trialPlanRow &&
      trialPlanRow.isActive &&
      trialPlanRow.code !== 'FREE' &&
      trialDays > 0
  );
  // CRITICAL: If trialDays === 0 or trial plan is inactive, assign FREE (never lifetime paid plan)
  const assignedPlanCode = hasTrial && trialPlanRow ? trialPlanRow.code : 'FREE';
  const trialEndsAt = hasTrial ? new Date(now.getTime() + trialDays * 24 * 60 * 60 * 1000) : null;
  const requireEmailVerification = platform.requireEmailVerification;

  // Retry slug collisions OUTSIDE prisma.$transaction so PostgreSQL 25P02 aborted-tx errors never occur
  let registered = false;
  for (let attempt = 0; attempt < 5; attempt++) {
    const candidateSlug = slugifyStoreName(shopName);
    try {
      await prisma.$transaction(async (tx) => {
        // Lock existing user row (if any) to prevent TOCTOU race on stale unverified signup reclamation
        await tx.$executeRaw`SELECT 1 FROM "User" WHERE "email" = ${email} FOR UPDATE`;
        const existingUser = await tx.user.findUnique({
          where: { email },
          select: {
            id: true,
            emailVerifiedAt: true,
            lastLoginAt: true,
            isPlatformAdmin: true,
            createdAt: true,
            storeMemberships: {
              select: {
                store: {
                  select: {
                    id: true,
                    _count: {
                      select: {
                        members: true,
                        sales: true,
                        products: true,
                        subscriptionInvoices: true,
                        subscriptionRequests: true,
                      },
                    },
                  },
                },
              },
            },
          },
        });

        if (existingUser) {
          if (existingUser.emailVerifiedAt) {
            throw new ApiError(
              'An account with this email already exists. Please sign in instead.',
              409,
              'EMAIL_ALREADY_EXISTS'
            );
          }

          // Reclaim abandoned/squatted unverified signups older than 24h that have zero logins or store activity (H-3)
          const isStaleUntouchedSignup =
            !existingUser.isPlatformAdmin &&
            existingUser.lastLoginAt === null &&
            now.getTime() - existingUser.createdAt.getTime() >= STALE_UNVERIFIED_SIGNUP_MS &&
            existingUser.storeMemberships.every(
              (m) =>
                m.store._count.members <= 1 &&
                m.store._count.sales === 0 &&
                m.store._count.products === 0 &&
                m.store._count.subscriptionInvoices === 0 &&
                m.store._count.subscriptionRequests === 0
            );

          if (!isStaleUntouchedSignup) {
            throw new ApiError(
              'An unverified account with this email already exists. Please verify your email with your OTP code or use Forgot Password to claim it.',
              409,
              'EMAIL_PENDING_VERIFICATION'
            );
          }

          const staleStoreIds = existingUser.storeMemberships.map((m) => m.store.id);
          await tx.user.update({
            where: { id: existingUser.id },
            data: { defaultStoreId: null },
          });
          await tx.storeMember.deleteMany({ where: { userId: existingUser.id } });
          if (staleStoreIds.length > 0) {
            await tx.settings.deleteMany({ where: { storeId: { in: staleStoreIds } } });
            await tx.storeRole.deleteMany({ where: { storeId: { in: staleStoreIds } } });
            await tx.store.deleteMany({ where: { id: { in: staleStoreIds } } });
          }
          await tx.user.delete({ where: { id: existingUser.id } });
        }

        const user = await tx.user.create({
          data: {
            name: fullName,
            email,
            password: hashedPassword,
            role: 'ADMIN',
            phone,
            isActive: true,
            isPlatformAdmin: false,
            emailVerifiedAt: requireEmailVerification ? null : now,
          },
        });

        const store = await tx.store.create({
          data: {
            name: shopName,
            slug: candidateSlug,
            businessType,
            phone,
            planCode: assignedPlanCode,
            subscriptionStatus: hasTrial ? 'TRIALING' : 'ACTIVE',
            trialEndsAt,
            onboardingCompleted: false,
            hasDemoData: false,
            isActive: true,
          },
          select: { id: true },
        });

        await tx.settings.create({
          data: {
            storeId: store.id,
            businessName: shopName,
            businessNameMm: shopName,
            phone,
            taxRate: 0,
            currencySymbol: 'K',
          },
        });

        const roleSeeds = buildDefaultStoreRolesSeed(store.id);
        let ownerRoleId = '';
        for (const seed of roleSeeds) {
          const createdRole = await tx.storeRole.create({
            data: {
              storeId: seed.storeId,
              name: seed.name,
              description: seed.description,
              systemKey: seed.systemKey,
              permissions: seed.permissions as unknown as object,
            },
          });
          if (seed.systemKey === 'OWNER') {
            ownerRoleId = createdRole.id;
          }
        }

        await tx.storeMember.create({
          data: {
            storeId: store.id,
            userId: user.id,
            storeRoleId: ownerRoleId,
            isOwner: true,
            isActive: true,
          },
        });

        await tx.user.update({
          where: { id: user.id },
          data: { defaultStoreId: store.id },
        });
      });
      registered = true;
      break;
    } catch (err) {
      const prismaErr = err as { code?: string; meta?: { target?: string[] | string } };
      if (prismaErr?.code === 'P2002') {
        const targetStr = Array.isArray(prismaErr.meta?.target)
          ? prismaErr.meta.target.join(',')
          : String(prismaErr.meta?.target ?? '');
        if (/slug/i.test(targetStr) && attempt < 4) {
          continue;
        }
        if (/email/i.test(targetStr)) {
          throw new ApiError(
            'An account with this email already exists. Please sign in or verify your email.',
            409,
            'EMAIL_ALREADY_EXISTS'
          );
        }
      }
      throw err;
    }
  }
  if (!registered) {
    throw new ApiError('Failed to allocate a unique store slug. Please try again.', 500);
  }

  let otpResult:
    | { maskedEmail: string; expiresInMinutes: number; cooldownSeconds: number; devCode?: string }
    | null = null;
  let emailDeliveryFailed = false;

  if (requireEmailVerification) {
    try {
      otpResult = await issueVerificationOtp({
        email,
        purpose: 'EMAIL_VERIFY',
        recipientName: fullName,
        clientIp,
        skipCooldown: true,
      });
    } catch (mailError) {
      // Account is already provisioned; let UI navigate to /verify-email so user can tap Resend OTP cleanly
      console.error('[registerSelfServiceAccount] Initial OTP email send failed:', mailError);
      emailDeliveryFailed = true;
    }
  }

  return {
    requiresVerification: requireEmailVerification,
    email,
    maskedEmail: otpResult?.maskedEmail ?? maskEmailAddress(email),
    trialPlanCode: assignedPlanCode,
    trialDays: hasTrial ? trialDays : 0,
    ...(emailDeliveryFailed ? { emailDeliveryFailed: true } : {}),
    ...(otpResult?.devCode ? { devCode: otpResult.devCode } : {}),
  };
}

export async function verifyAccountEmail(params: {
  email: string;
  code: string;
  clientIp: string;
}) {
  const email = normalizeRateLimitPart(params.email);
  await verifyAndConsumeOtp({
    email,
    purpose: 'EMAIL_VERIFY',
    code: params.code,
    clientIp: params.clientIp,
  });

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, name: true, emailVerifiedAt: true, lastLoginAt: true },
  });
  if (!user) {
    throw new ApiError('Account not found', 404);
  }

  if (!user.emailVerifiedAt) {
    await prisma.user.update({
      where: { id: user.id },
      data: { emailVerifiedAt: new Date() },
    });
    if (!user.lastLoginAt) {
      await activateFreshTrialWindowOnFirstVerify(user.id);
    }
    notifyAdminTelegram(
      [
        `🎉 <b>New Store Account Verified!</b>`,
        `👤 <b>Owner:</b> ${escapeTelegramHtml(user.name)}`,
        `📧 <b>Email:</b> ${escapeTelegramHtml(email)}`,
        `👉 Admin: https://tallymm.shop/admin`,
      ].join('\n')
    );
  }

  return { verified: true, email };
}

export async function resendVerificationOtp(params: {
  email: string;
  purpose: 'EMAIL_VERIFY' | 'PASSWORD_RESET';
  clientIp: string;
}) {
  const email = normalizeRateLimitPart(params.email);

  // Enforce IP, hourly email & 24h daily email rate limits unconditionally BEFORE querying DB (S-1)
  const [ipLimit, emailLimit, emailDailyLimit] = await Promise.all([
    params.clientIp !== 'unknown'
      ? consumeRateLimit(`otp:ip:${params.purpose}:${params.clientIp}`, {
          limit: 15,
          windowMs: 60 * 60 * 1000,
        })
      : Promise.resolve({ allowed: true, retryAfterSeconds: 0 }),
    consumeRateLimit(`otp:email:${params.purpose}:${email}`, {
      limit: 6,
      windowMs: 60 * 60 * 1000,
    }),
    consumeRateLimit(`otp:email:daily:${params.purpose}:${email}`, {
      limit: 10,
      windowMs: 24 * 60 * 60 * 1000,
    }),
  ]);
  if (!ipLimit.allowed || !emailLimit.allowed || !emailDailyLimit.allowed) {
    throw new ApiError(
      'Too many verification requests. Please wait before requesting another code.',
      429,
      'RATE_LIMITED'
    );
  }

  const genericResponse = {
    sent: true,
    maskedEmail: maskEmailAddress(email),
    cooldownSeconds: 60,
  };

  const user = await prisma.user.findUnique({
    where: { email },
    select: { id: true, name: true, isActive: true, emailVerifiedAt: true, isPlatformAdmin: true },
  });

  // Always return identical generic success to prevent email enumeration;
  // Platform Admins cannot use 6-digit self-service OTP password reset (S-1).
  if (!user || !user.isActive) {
    return genericResponse;
  }

  if (params.purpose === 'PASSWORD_RESET' && user.isPlatformAdmin) {
    return genericResponse;
  }

  if (params.purpose === 'EMAIL_VERIFY' && user.emailVerifiedAt) {
    return genericResponse;
  }

  const res = await issueVerificationOtp({
    email,
    purpose: params.purpose,
    recipientName: user.name,
    clientIp: params.clientIp,
    skipRateLimit: true,
    suppressCooldownError: true,
  });

  return {
    sent: true,
    maskedEmail: res.maskedEmail,
    cooldownSeconds: res.cooldownSeconds,
    ...(res.devCode ? { devCode: res.devCode } : {}),
  };
}

export async function requestPasswordResetOtp(params: {
  email: string;
  clientIp: string;
}) {
  return resendVerificationOtp({
    email: params.email,
    purpose: 'PASSWORD_RESET',
    clientIp: params.clientIp,
  });
}

export async function completePasswordReset(params: {
  email: string;
  code: string;
  newPassword: string;
  clientIp: string;
}) {
  const email = normalizeRateLimitPart(params.email);
  await verifyAndConsumeOtp({
    email,
    purpose: 'PASSWORD_RESET',
    code: params.code,
    clientIp: params.clientIp,
  });

  const user = await prisma.user.findUnique({
    where: { email },
    select: {
      id: true,
      isActive: true,
      emailVerifiedAt: true,
      lastLoginAt: true,
      isPlatformAdmin: true,
    },
  });
  if (!user || !user.isActive) {
    throw new ApiError('Unable to reset password for this account', 400);
  }
  if (user.isPlatformAdmin) {
    throw new ApiError(
      'Platform Administrator password cannot be reset via self-service OTP',
      403
    );
  }

  const wasUnverified = !user.emailVerifiedAt;
  const hashedPassword = await bcrypt.hash(params.newPassword, 10);
  await prisma.user.update({
    where: { id: user.id },
    data: {
      password: hashedPassword,
      sessionVersion: { increment: 1 },
      ...(wasUnverified ? { emailVerifiedAt: new Date() } : {}),
    },
  });

  if (wasUnverified && !user.lastLoginAt) {
    await activateFreshTrialWindowOnFirstVerify(user.id);
  }

  return { reset: true, email };
}
