-- Update Settings default brand values from ShwePOS to TallyMM
ALTER TABLE "Settings" ALTER COLUMN "businessName" SET DEFAULT 'TallyMM';
ALTER TABLE "Settings" ALTER COLUMN "businessNameMm" SET DEFAULT 'TallyMM';

-- Clean legacy default-store demo email if still present
UPDATE "Settings"
SET "email" = 'support@tallymm.shop'
WHERE "email" = 'demo@shwepos.local';
