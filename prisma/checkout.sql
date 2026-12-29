BEGIN;
ALTER TABLE "Order"
  ADD COLUMN IF NOT EXISTS "checkoutKey" TEXT,
  ADD COLUMN IF NOT EXISTS "paymentUrl" TEXT,
  ADD COLUMN IF NOT EXISTS "paymentMailSentAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "receiptMailSentAt" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "paymentMailLease" TIMESTAMP(3),
  ADD COLUMN IF NOT EXISTS "receiptMailLease" TIMESTAMP(3);
CREATE UNIQUE INDEX IF NOT EXISTS "Order_checkoutKey_key" ON "Order" ("checkoutKey");
CREATE UNIQUE INDEX IF NOT EXISTS "Order_paymentId_key" ON "Order" ("paymentId");
CREATE UNIQUE INDEX IF NOT EXISTS "Cart_token_key" ON "Cart" (token);
COMMIT;
