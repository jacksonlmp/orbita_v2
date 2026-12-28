ALTER TABLE "Entry" ADD COLUMN "insuranceId" TEXT;

CREATE TABLE "VehicleInsurance" (
    "id" TEXT NOT NULL,
    "vehicleId" TEXT NOT NULL,
    "insurer" TEXT NOT NULL,
    "policyNumber" TEXT,
    "assistancePhone" TEXT,
    "startDate" TIMESTAMP(3) NOT NULL,
    "endDate" TIMESTAMP(3) NOT NULL,
    "premiumCents" INTEGER NOT NULL,
    "deductibleCents" INTEGER,
    "coverage" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "userId" TEXT,

    CONSTRAINT "VehicleInsurance_pkey" PRIMARY KEY ("id")
);

CREATE INDEX "VehicleInsurance_userId_idx" ON "VehicleInsurance"("userId");

CREATE INDEX "VehicleInsurance_vehicleId_idx" ON "VehicleInsurance"("vehicleId");

CREATE UNIQUE INDEX "Entry_insuranceId_installmentNumber_key" ON "Entry"("insuranceId", "installmentNumber");

ALTER TABLE "Entry" ADD CONSTRAINT "Entry_insuranceId_fkey" FOREIGN KEY ("insuranceId") REFERENCES "VehicleInsurance"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "VehicleInsurance" ADD CONSTRAINT "VehicleInsurance_vehicleId_fkey" FOREIGN KEY ("vehicleId") REFERENCES "Vehicle"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "VehicleInsurance" ADD CONSTRAINT "VehicleInsurance_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;
