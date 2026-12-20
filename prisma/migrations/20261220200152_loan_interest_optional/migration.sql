-- RedefineTables
PRAGMA defer_foreign_keys=ON;
PRAGMA foreign_keys=OFF;
CREATE TABLE "new_Loan" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "principalCents" INTEGER NOT NULL,
    "interestRate" REAL,
    "installments" INTEGER NOT NULL,
    "installmentCents" INTEGER NOT NULL,
    "firstDueDate" DATETIME NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);
INSERT INTO "new_Loan" ("createdAt", "firstDueDate", "id", "installmentCents", "installments", "interestRate", "name", "principalCents") SELECT "createdAt", "firstDueDate", "id", "installmentCents", "installments", "interestRate", "name", "principalCents" FROM "Loan";
DROP TABLE "Loan";
ALTER TABLE "new_Loan" RENAME TO "Loan";
PRAGMA foreign_keys=ON;
PRAGMA defer_foreign_keys=OFF;
