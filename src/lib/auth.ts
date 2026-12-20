/**
 * Full NextAuth configuration WITH Prisma + bcrypt.
 * Used by API routes and server components (NOT Edge/middleware).
 */
import NextAuth, { CredentialsSignin } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import Google from 'next-auth/providers/google';
import { compare } from 'bcryptjs';
import { prisma } from '@/lib/prisma';
import { authConfig } from '@/lib/auth.config';
import { getPlatformConfig } from '@/lib/planCache';
import { loginCredentialsSchema } from '@/lib/validations';
import {
  authenticateOrProvisionGoogleUser,
  isGoogleAuthConfigured,
} from '@/services/selfServiceAuthService';

class EmailNotVerifiedError extends CredentialsSignin {
  code = 'EMAIL_NOT_VERIFIED';
}

class StoreSuspendedError extends CredentialsSignin {
  code = 'STORE_SUSPENDED';
}
import {
  consumeRateLimit,
  getClientIp,
  normalizeRateLimitPart,
  resetRateLimit,
} from '@/lib/rateLimit';

const LOGIN_WINDOW_MS = 15 * 60 * 1000;
const LOGIN_IP_EMAIL_LIMIT = 10;
const LOGIN_EMAIL_LIMIT = 25;
const LOGIN_IP_LIMIT = 40;
// Pre-computed cost-10 bcrypt hash equalizes response timing when an email is unknown or inactive (L-1)
const DUMMY_PASSWORD_HASH = '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy';

const googleProvider = isGoogleAuthConfigured()
  ? [
      Google({
        clientId: process.env.GOOGLE_CLIENT_ID!.trim(),
        clientSecret: process.env.GOOGLE_CLIENT_SECRET!.trim(),
        authorization: {
          params: {
            prompt: 'select_account',
          },
        },
      }),
    ]
  : [];

export const { handlers, auth, signIn, signOut } = NextAuth({
  ...authConfig,
  providers: [
    ...googleProvider,
    Credentials({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' },
        force: { label: 'Force', type: 'text' },
      },
      async authorize(credentials, request) {
        const parsed = loginCredentialsSchema.safeParse({
          email: credentials?.email,
          password: credentials?.password,
        });
        if (!parsed.success) {
          return null;
        }

        const email = normalizeRateLimitPart(parsed.data.email);
        const password = parsed.data.password;
        const clientIp = request?.headers ? getClientIp(request.headers) : 'unknown';

        // Per-IP quota blocks credential stuffing/password spraying across emails,
        // composite IP+email quota blocks single-IP account brute-force, and
        // per-email quota caps distributed multi-IP brute-force against a single account.
        // When clientIp is 'unknown' (no trusted reverse proxy), skip the shared pure-IP
        // bucket so one bad actor cannot lock out every user globally (H-5).
        const ipKey = `login:ip:${clientIp}`;
        const ipEmailKey = `login:ip-email:${clientIp}:${email}`;
        const emailKey = `login:email:${email}`;
        const [ipLimit, ipEmailLimit, emailLimit] = await Promise.all([
          clientIp !== 'unknown'
            ? consumeRateLimit(ipKey, {
                limit: LOGIN_IP_LIMIT,
                windowMs: LOGIN_WINDOW_MS,
              })
            : Promise.resolve({ allowed: true, retryAfterSeconds: 0 }),
          consumeRateLimit(ipEmailKey, {
            limit: LOGIN_IP_EMAIL_LIMIT,
            windowMs: LOGIN_WINDOW_MS,
          }),
          consumeRateLimit(emailKey, {
            limit: LOGIN_EMAIL_LIMIT,
            windowMs: LOGIN_WINDOW_MS,
          }),
        ]);

        if (!ipLimit.allowed || !ipEmailLimit.allowed || !emailLimit.allowed) {
          return null;
        }

        const user = await prisma.user.findUnique({
          where: { email },
          include: {
            storeMemberships: {
              where: { isActive: true, store: { isActive: true } },
              orderBy: [{ isOwner: 'desc' }, { joinedAt: 'asc' }],
              select: { storeId: true },
            },
          },
        });

        if (!user || !user.isActive) {
          await compare(password, DUMMY_PASSWORD_HASH);
          return null;
        }

        const isPasswordValid = await compare(password, user.password);

        if (!isPasswordValid) {
          return null;
        }

        // Enforce email OTP verification after password check (prevents email enumeration)
        const platformConfig = await getPlatformConfig();
        if (platformConfig.requireEmailVerification && !user.emailVerifiedAt) {
          throw new EmailNotVerifiedError();
        }

        const resolvedStoreId =
          user.storeMemberships.find((m) => m.storeId === user.defaultStoreId)?.storeId ??
          user.storeMemberships[0]?.storeId ??
          null;

        if (!user.isPlatformAdmin && resolvedStoreId === null) {
          throw new StoreSuspendedError();
        }

        // Bump sessionVersion and update lastLoginAt on every successful login
        // This invalidates any existing JWT tokens with older sessionVersion
        const updated = await prisma.user.update({
          where: { id: user.id },
          data: {
            sessionVersion: { increment: 1 },
            lastLoginAt: new Date(),
            ...(resolvedStoreId && user.defaultStoreId !== resolvedStoreId
              ? { defaultStoreId: resolvedStoreId }
              : {}),
          },
        });

        await Promise.all([resetRateLimit(ipEmailKey), resetRateLimit(emailKey)]);

        return {
          id: updated.id,
          name: updated.name,
          email: updated.email,
          role: updated.role,
          sessionVersion: updated.sessionVersion,
          isPlatformAdmin: updated.isPlatformAdmin,
          activeStoreId: resolvedStoreId,
        };
      },
    }),
  ],
  callbacks: {
    ...authConfig.callbacks,
    async signIn({ user, account, profile }) {
      if (account?.provider !== 'google') {
        return true;
      }
      const googleProfile = profile as {
        email?: string;
        email_verified?: boolean;
        name?: string;
      } | null;
      const result = await authenticateOrProvisionGoogleUser({
        email: googleProfile?.email ?? user.email ?? '',
        emailVerified: googleProfile?.email_verified === true,
        name: googleProfile?.name ?? user.name ?? null,
      });

      if (!result.ok) {
        if (result.errorCode === 'StoreSuspended') {
          return '/login?reason=store_suspended';
        }
        return `/login?error=${encodeURIComponent(result.errorCode)}`;
      }

      user.id = result.user.id;
      user.name = result.user.name;
      user.email = result.user.email;
      user.role = result.user.role;
      user.sessionVersion = result.user.sessionVersion;
      user.isPlatformAdmin = result.user.isPlatformAdmin;
      user.activeStoreId = result.user.activeStoreId;
      return true;
    },
    async jwt(params) {
      const { token, user, account, profile } = params;
      if (account?.provider === 'google') {
        const typedUser = user as
          | {
              id?: string;
              role?: string;
              sessionVersion?: number;
              isPlatformAdmin?: boolean;
              activeStoreId?: string | null;
              email?: string | null;
            }
          | undefined;
        if (
          typedUser?.id &&
          typedUser.role &&
          typeof typedUser.sessionVersion === 'number'
        ) {
          token.id = typedUser.id;
          token.role = typedUser.role;
          token.sessionVersion = typedUser.sessionVersion;
          token.isPlatformAdmin = Boolean(typedUser.isPlatformAdmin);
          token.activeStoreId = typedUser.activeStoreId ?? null;
          return token;
        }
        // Defensive read-only fallback if NextAuth cloned `user` between signIn and jwt callbacks
        const fallbackEmail = normalizeRateLimitPart(
          (profile as { email?: string } | null)?.email ?? typedUser?.email ?? ''
        );
        if (fallbackEmail) {
          const dbUser = await prisma.user.findUnique({
            where: { email: fallbackEmail },
            include: {
              storeMemberships: {
                where: { isActive: true, store: { isActive: true } },
                orderBy: [{ isOwner: 'desc' }, { joinedAt: 'asc' }],
                select: { storeId: true },
              },
            },
          });
          if (dbUser && dbUser.isActive && !dbUser.isPlatformAdmin) {
            const storeId =
              dbUser.storeMemberships.find((m) => m.storeId === dbUser.defaultStoreId)?.storeId ??
              dbUser.storeMemberships[0]?.storeId ??
              null;
            token.id = dbUser.id;
            token.role = dbUser.role;
            token.sessionVersion = dbUser.sessionVersion;
            token.isPlatformAdmin = false;
            token.activeStoreId = storeId;
            return token;
          }
        }
      }
      return authConfig.callbacks!.jwt!(params);
    },
  },
});
