-- CreateTable
CREATE TABLE "UserSettings" (
    "telegramId" TEXT NOT NULL PRIMARY KEY,
    "currency" TEXT NOT NULL DEFAULT 'TOMAN',
    "digits" TEXT NOT NULL DEFAULT 'EN',
    "grouping" BOOLEAN NOT NULL DEFAULT true,
    "precision" INTEGER NOT NULL DEFAULT 0,
    "mode" TEXT NOT NULL DEFAULT 'QUICK',
    "usdtFeePct" TEXT NOT NULL DEFAULT '0',
    "conversionFeePct" TEXT NOT NULL DEFAULT '0',
    "networkFeeUsdt" TEXT NOT NULL DEFAULT '0',
    "fixedCosts" TEXT NOT NULL DEFAULT '0',
    "directCommissionPct" TEXT NOT NULL DEFAULT '0',
    "updatedAt" DATETIME NOT NULL
);

-- CreateTable
CREATE TABLE "Calculation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "telegramId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "directPrice" TEXT NOT NULL,
    "usdtPrice" TEXT NOT NULL,
    "aedRate" TEXT NOT NULL,
    "usdtFeePct" TEXT NOT NULL,
    "conversionFeePct" TEXT NOT NULL,
    "networkFeeUsdt" TEXT NOT NULL,
    "fixedCosts" TEXT NOT NULL,
    "directCommissionPct" TEXT NOT NULL,
    "usdtAmount" TEXT,
    "directCost" TEXT NOT NULL,
    "usdtCost" TEXT NOT NULL,
    "cheapestRoute" TEXT NOT NULL,
    "differencePerAed" TEXT NOT NULL
);

-- CreateTable
CREATE TABLE "Quotation" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "telegramId" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "calculationId" TEXT NOT NULL,
    "route" TEXT NOT NULL,
    "profitType" TEXT NOT NULL,
    "profitValue" TEXT NOT NULL,
    "quantity" TEXT NOT NULL,
    "costPerAed" TEXT NOT NULL,
    "sellingPrice" TEXT NOT NULL,
    "totalPayment" TEXT NOT NULL,
    "grossProfit" TEXT NOT NULL,
    CONSTRAINT "Quotation_calculationId_fkey" FOREIGN KEY ("calculationId") REFERENCES "Calculation" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

-- CreateTable
CREATE TABLE "Session" (
    "telegramId" TEXT NOT NULL PRIMARY KEY,
    "data" TEXT NOT NULL,
    "expiresAt" DATETIME NOT NULL
);

-- CreateIndex
CREATE INDEX "Calculation_telegramId_createdAt_idx" ON "Calculation"("telegramId", "createdAt");

-- CreateIndex
CREATE INDEX "Quotation_telegramId_createdAt_idx" ON "Quotation"("telegramId", "createdAt");
