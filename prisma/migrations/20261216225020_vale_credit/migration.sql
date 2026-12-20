-- CreateTable
CREATE TABLE "ValeCredit" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "amountCents" INTEGER NOT NULL,
    "date" DATETIME NOT NULL,
    "monthKey" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateIndex
CREATE INDEX "ValeCredit_monthKey_idx" ON "ValeCredit"("monthKey");
