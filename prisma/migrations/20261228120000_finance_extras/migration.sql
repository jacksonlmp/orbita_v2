ALTER TABLE "Category" ADD COLUMN "systemKey" TEXT;

ALTER TABLE "Entry" ADD COLUMN "originalAmountCents" INTEGER;

CREATE UNIQUE INDEX "Category_userId_systemKey_key" ON "Category"("userId", "systemKey");
