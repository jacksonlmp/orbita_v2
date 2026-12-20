-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_FuelEntry" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "amountCents" INTEGER NOT NULL,
    "date" DATETIME NOT NULL,
    "monthKey" TEXT NOT NULL,
    "liters" REAL,
    "km" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "vehicleId" TEXT,
    CONSTRAINT "FuelEntry_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_FuelEntry" ("amountCents", "createdAt", "date", "id", "km", "liters", "monthKey") SELECT "amountCents", "createdAt", "date", "id", "km", "liters", "monthKey" FROM "FuelEntry";
DROP TABLE "FuelEntry";
ALTER TABLE "new_FuelEntry" RENAME TO "FuelEntry";
CREATE INDEX "FuelEntry_monthKey_idx" ON "FuelEntry"("monthKey");
CREATE TABLE "new_Loan" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "principalCents" INTEGER NOT NULL,
    "interestRate" REAL,
    "installments" INTEGER NOT NULL,
    "installmentCents" INTEGER NOT NULL,
    "firstDueDate" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "kind" TEXT NOT NULL DEFAULT 'LOAN',
    "vehicleId" TEXT,
    CONSTRAINT "Loan_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Loan" ("createdAt", "firstDueDate", "id", "installmentCents", "installments", "interestRate", "kind", "name", "principalCents") SELECT "createdAt", "firstDueDate", "id", "installmentCents", "installments", "interestRate", "kind", "name", "principalCents" FROM "Loan";
DROP TABLE "Loan";
ALTER TABLE "new_Loan" RENAME TO "Loan";
CREATE TABLE "new_Maintenance" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "title" TEXT NOT NULL,
    "description" TEXT,
    "amountCents" INTEGER NOT NULL,
    "date" DATETIME NOT NULL,
    "km" INTEGER,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "vehicleId" TEXT,
    CONSTRAINT "Maintenance_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);
INSERT INTO "new_Maintenance" ("amountCents", "createdAt", "date", "description", "id", "km", "title") SELECT "amountCents", "createdAt", "date", "description", "id", "km", "title" FROM "Maintenance";
DROP TABLE "Maintenance";
ALTER TABLE "new_Maintenance" RENAME TO "Maintenance";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
