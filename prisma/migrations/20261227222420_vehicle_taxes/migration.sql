-- CreateTable
CREATE TABLE "VehicleTax" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "vehicleId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "year" INTEGER NOT NULL,
    "totalCents" INTEGER NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "VehicleTax_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle" ("id") ON DELETE CASCADE ON UPDATE CASCADE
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
    "loanId" TEXT,
    "cardId" TEXT,
    "vehicleTaxId" TEXT,
    "installmentGroupId" TEXT,
    "installmentNumber" INTEGER,
    "installmentTotal" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "Entry_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Entry_recurringId_fkey" FOREIGN KEY ("recurringId") REFERENCES "Recurring" ("id") ON DELETE SET NULL ON UPDATE CASCADE,
    CONSTRAINT "Entry_loanId_fkey" FOREIGN KEY ("loanId") REFERENCES "Loan" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Entry_cardId_fkey" FOREIGN KEY ("cardId") REFERENCES "Card" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "Entry_vehicleTaxId_fkey" FOREIGN KEY ("vehicleTaxId") REFERENCES "VehicleTax" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Entry" ("amountCents", "cardId", "categoryId", "createdAt", "description", "dueDate", "id", "installmentGroupId", "installmentNumber", "installmentTotal", "loanId", "monthKey", "paid", "paidAt", "recurringId", "type") SELECT "amountCents", "cardId", "categoryId", "createdAt", "description", "dueDate", "id", "installmentGroupId", "installmentNumber", "installmentTotal", "loanId", "monthKey", "paid", "paidAt", "recurringId", "type" FROM "Entry";
DROP TABLE "Entry";
ALTER TABLE "new_Entry" RENAME TO "Entry";
CREATE INDEX "Entry_monthKey_idx" ON "Entry"("monthKey");
CREATE INDEX "Entry_installmentGroupId_idx" ON "Entry"("installmentGroupId");
CREATE UNIQUE INDEX "Entry_recurringId_monthKey_key" ON "Entry"("recurringId", "monthKey");
CREATE UNIQUE INDEX "Entry_cardId_monthKey_key" ON "Entry"("cardId", "monthKey");
CREATE UNIQUE INDEX "Entry_loanId_monthKey_key" ON "Entry"("loanId", "monthKey");
CREATE UNIQUE INDEX "Entry_vehicleTaxId_installmentNumber_key" ON "Entry"("vehicleTaxId", "installmentNumber");
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;

-- CreateIndex
CREATE UNIQUE INDEX "VehicleTax_vehicleId_kind_year_key" ON "VehicleTax"("vehicleId", "kind", "year");
