-- CreateTable
CREATE TABLE "Card" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "brand" TEXT NOT NULL DEFAULT 'OTHER',
    "last4" TEXT,
    "limitCents" INTEGER NOT NULL,
    "closingDay" INTEGER NOT NULL,
    "dueDay" INTEGER NOT NULL,
    "color" TEXT NOT NULL DEFAULT '#8B5CF6',
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- CreateTable
CREATE TABLE "CardPurchase" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "cardId" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "purchaseDate" DATETIME NOT NULL,
    "invoiceMonth" TEXT NOT NULL,
    "installmentGroupId" TEXT,
    "installmentNumber" INTEGER,
    "installmentTotal" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CardPurchase_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "ValeCategory" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "color" TEXT NOT NULL DEFAULT '#22C55E'
);

-- CreateTable
CREATE TABLE "ValeExpense" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "categoryId" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "date" DATETIME NOT NULL,
    "monthKey" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "ValeExpense_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "ValeCategory" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Entry" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "type" TEXT NOT NULL DEFAULT 'EXPENSE',
    "description" TEXT NOT NULL,
    "amountCents" INTEGER NOT NULL,
    "dueDate" DATETIME NOT NULL,
    "monthKey" TEXT NOT NULL,
    "paid" BOOLEAN NOT NULL DEFAULT false,
    "paidAt" DATETIME,
    "categoryId" TEXT,
    "recurringId" TEXT,
    "cardId" TEXT,
    "installmentGroupId" TEXT,
    "installmentNumber" INTEGER,
    "installmentTotal" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Entry_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Entry_recurringId_fkey" FOREIGN KEY ("recurringId") REFERENCES "Recurring" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Entry_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Entry" ("amountCents", "categoryId", "createdAt", "description", "dueDate", "id", "installmentGroupId", "installmentNumber", "installmentTotal", "monthKey", "paid", "paidAt", "recurringId", "type") SELECT "amountCents", "categoryId", "createdAt", "description", "dueDate", "id", "installmentGroupId", "installmentNumber", "installmentTotal", "monthKey", "paid", "paidAt", "recurringId", "type" FROM "Entry";
DROP TABLE "Entry";
ALTER TABLE "new_Entry" RENAME TO "Entry";
CREATE INDEX "Entry_monthKey_idx" ON "Entry"("monthKey");
CREATE INDEX "Entry_installmentGroupId_idx" ON "Entry"("installmentGroupId");
CREATE UNIQUE INDEX "Entry_recurringId_monthKey_key" ON "Entry"("recurringId", "monthKey");
CREATE UNIQUE INDEX "Entry_cardId_monthKey_key" ON "Entry"("cardId", "monthKey");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE INDEX "CardPurchase_cardId_invoiceMonth_idx" ON "CardPurchase"("cardId", "invoiceMonth");

-- CreateIndex
CREATE INDEX "CardPurchase_installmentGroupId_idx" ON "CardPurchase"("installmentGroupId");

-- CreateIndex
CREATE UNIQUE INDEX "ValeCategory_name_key" ON "ValeCategory"("name");

-- CreateIndex
CREATE INDEX "ValeExpense_monthKey_idx" ON "ValeExpense"("monthKey");
