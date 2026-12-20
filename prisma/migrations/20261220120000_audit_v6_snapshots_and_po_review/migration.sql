-- Audit v6: Immutable checkout promotion & loyalty rate snapshots (B-3),
-- PO cost review pending flag for non-cost-privileged receivers (B-7),
-- and base-unit QuotationItem normalization (H-2).

ALTER TABLE "Sale" ADD COLUMN IF NOT EXISTS "promotionSnapshot" JSONB;
ALTER TABLE "Sale" ADD COLUMN IF NOT EXISTS "loyaltyEarnRateSnapshot" DECIMAL(18,2);
ALTER TABLE "Sale" ADD COLUMN IF NOT EXISTS "loyaltyRedeemRateSnapshot" DECIMAL(18,2);
ALTER TABLE "PurchaseOrder" ADD COLUMN IF NOT EXISTS "costReviewPending" BOOLEAN NOT NULL DEFAULT false;

-- Normalize any legacy base-unit QuotationItem rows so unitName is NULL when unitFactor = 1 and unitName matches product.unit
UPDATE "QuotationItem" qi
SET "unitName" = NULL
FROM "Product" p
WHERE qi."productId" = p."id"
  AND qi."unitFactor" = 1
  AND qi."unitName" IS NOT NULL
  AND LOWER(TRIM(qi."unitName")) = LOWER(TRIM(p."unit"));
