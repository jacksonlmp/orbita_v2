CREATE TABLE "Reserve" (
    "id" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "bank" TEXT NOT NULL,
    "color" TEXT NOT NULL DEFAULT '#22C55E',
    "initialCents" INTEGER NOT NULL DEFAULT 0,
    "categoryId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "userId" TEXT,

    CONSTRAINT "Reserve_pkey" PRIMARY KEY ("id")
);

ALTER TABLE "Entry" ADD COLUMN "reserveId" TEXT;

CREATE INDEX "Reserve_userId_idx" ON "Reserve"("userId");

CREATE INDEX "Entry_reserveId_idx" ON "Entry"("reserveId");

ALTER TABLE "Reserve" ADD CONSTRAINT "Reserve_categoryId_fkey" FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE SET NULL ON UPDATE CASCADE;

ALTER TABLE "Reserve" ADD CONSTRAINT "Reserve_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "Entry" ADD CONSTRAINT "Entry_reserveId_fkey" FOREIGN KEY ("reserveId") REFERENCES "Reserve"("id") ON DELETE CASCADE ON UPDATE CASCADE;
