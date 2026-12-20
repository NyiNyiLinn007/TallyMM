-- Add supportTelegram column to PlatformConfig and default to official @tallymm_bot
ALTER TABLE "PlatformConfig" ADD COLUMN IF NOT EXISTS "supportTelegram" TEXT;

UPDATE "PlatformConfig"
SET "supportTelegram" = 'https://t.me/tallymm_bot'
WHERE "id" = 'platform' AND ("supportTelegram" IS NULL OR TRIM("supportTelegram") = '');
