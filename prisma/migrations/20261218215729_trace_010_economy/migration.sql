-- CreateTable
CREATE TABLE "EconomicAccount" (
    "id" TEXT NOT NULL,
    "characterId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "ownerType" TEXT NOT NULL,
    "ownerId" TEXT NOT NULL,
    "accountType" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "balance" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'active',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EconomicAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LedgerTransaction" (
    "id" TEXT NOT NULL,
    "characterId" TEXT NOT NULL,
    "txId" TEXT NOT NULL,
    "idempotencyKey" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "sourceAccountId" TEXT NOT NULL,
    "destinationAccountId" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "worldMinute" INTEGER NOT NULL,
    "day" INTEGER NOT NULL,
    "description" TEXT NOT NULL,
    "relatedEventId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LedgerTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LedgerEntry" (
    "id" TEXT NOT NULL,
    "transactionId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "direction" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,

    CONSTRAINT "LedgerEntry_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Employer" (
    "id" TEXT NOT NULL,
    "characterId" TEXT NOT NULL,
    "employerId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "industry" TEXT NOT NULL,
    "fundingAccountId" TEXT NOT NULL,
    "basePayrollBudget" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Employer_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EmploymentContract" (
    "id" TEXT NOT NULL,
    "characterId" TEXT NOT NULL,
    "contractId" TEXT NOT NULL,
    "employeeId" TEXT NOT NULL,
    "employerId" TEXT NOT NULL,
    "jobTitle" TEXT NOT NULL,
    "department" TEXT NOT NULL,
    "monthlySalary" INTEGER NOT NULL,
    "scheduleLabel" TEXT NOT NULL,
    "startDay" INTEGER NOT NULL DEFAULT 1,
    "status" TEXT NOT NULL DEFAULT 'active',
    "performanceScore" INTEGER NOT NULL DEFAULT 80,
    "leaveRemaining" INTEGER NOT NULL DEFAULT 5,
    "missedShifts" INTEGER NOT NULL DEFAULT 0,
    "lastPaidDay" INTEGER NOT NULL DEFAULT 0,
    "nextPaydayDay" INTEGER NOT NULL DEFAULT 2,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EmploymentContract_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PayrollRecord" (
    "id" TEXT NOT NULL,
    "characterId" TEXT NOT NULL,
    "payrollId" TEXT NOT NULL,
    "contractId" TEXT NOT NULL,
    "day" INTEGER NOT NULL,
    "worldMinute" INTEGER NOT NULL,
    "grossAmount" INTEGER NOT NULL,
    "status" TEXT NOT NULL,
    "ledgerTxId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PayrollRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ScheduledExpense" (
    "id" TEXT NOT NULL,
    "characterId" TEXT NOT NULL,
    "expenseId" TEXT NOT NULL,
    "accountId" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "label" TEXT NOT NULL,
    "amount" INTEGER NOT NULL,
    "cadenceDays" INTEGER NOT NULL,
    "nextDueDay" INTEGER NOT NULL,
    "lastPaidDay" INTEGER NOT NULL DEFAULT 0,
    "status" TEXT NOT NULL DEFAULT 'scheduled',
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ScheduledExpense_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Business" (
    "id" TEXT NOT NULL,
    "characterId" TEXT NOT NULL,
    "businessId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "ownerCitizenId" TEXT,
    "cashAccountId" TEXT NOT NULL,
    "dailyRent" INTEGER NOT NULL DEFAULT 0,
    "dailyWages" INTEGER NOT NULL DEFAULT 0,
    "dailyUtilities" INTEGER NOT NULL DEFAULT 0,
    "revenueTotal" INTEGER NOT NULL DEFAULT 0,
    "expensesTotal" INTEGER NOT NULL DEFAULT 0,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Business_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Product" (
    "id" TEXT NOT NULL,
    "characterId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "shopId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "basePrice" INTEGER NOT NULL,
    "currentPrice" INTEGER NOT NULL,
    "minPrice" INTEGER NOT NULL,
    "maxPrice" INTEGER NOT NULL,
    "benefitType" TEXT NOT NULL,
    "benefitSummary" TEXT NOT NULL,
    "decorative" BOOLEAN NOT NULL DEFAULT false,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Product_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ShopInventory" (
    "id" TEXT NOT NULL,
    "characterId" TEXT NOT NULL,
    "shopId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "stock" INTEGER NOT NULL,
    "maxStock" INTEGER NOT NULL,
    "restockCost" INTEGER NOT NULL,
    "lastRestockedDay" INTEGER NOT NULL DEFAULT 1,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ShopInventory_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "PurchaseRecord" (
    "id" TEXT NOT NULL,
    "characterId" TEXT NOT NULL,
    "purchaseId" TEXT NOT NULL,
    "buyerAccountId" TEXT NOT NULL,
    "shopId" TEXT NOT NULL,
    "productId" TEXT NOT NULL,
    "quantity" INTEGER NOT NULL,
    "unitPrice" INTEGER NOT NULL,
    "totalAmount" INTEGER NOT NULL,
    "worldMinute" INTEGER NOT NULL,
    "day" INTEGER NOT NULL,
    "ledgerTxId" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "PurchaseRecord_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "EconomicEvent" (
    "id" TEXT NOT NULL,
    "characterId" TEXT NOT NULL,
    "eventId" TEXT NOT NULL,
    "kind" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "summary" TEXT NOT NULL,
    "priceMultiplierBps" INTEGER NOT NULL DEFAULT 10000,
    "startDay" INTEGER NOT NULL,
    "endDay" INTEGER NOT NULL,
    "active" BOOLEAN NOT NULL DEFAULT true,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "EconomicEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "EconomicAccount_characterId_ownerType_ownerId_idx" ON "EconomicAccount"("characterId", "ownerType", "ownerId");

-- CreateIndex
CREATE UNIQUE INDEX "EconomicAccount_characterId_accountId_key" ON "EconomicAccount"("characterId", "accountId");

-- CreateIndex
CREATE INDEX "LedgerTransaction_characterId_day_worldMinute_idx" ON "LedgerTransaction"("characterId", "day", "worldMinute");

-- CreateIndex
CREATE INDEX "LedgerTransaction_characterId_category_idx" ON "LedgerTransaction"("characterId", "category");

-- CreateIndex
CREATE UNIQUE INDEX "LedgerTransaction_characterId_txId_key" ON "LedgerTransaction"("characterId", "txId");

-- CreateIndex
CREATE UNIQUE INDEX "LedgerTransaction_characterId_idempotencyKey_key" ON "LedgerTransaction"("characterId", "idempotencyKey");

-- CreateIndex
CREATE INDEX "LedgerEntry_transactionId_idx" ON "LedgerEntry"("transactionId");

-- CreateIndex
CREATE INDEX "LedgerEntry_accountId_idx" ON "LedgerEntry"("accountId");

-- CreateIndex
CREATE UNIQUE INDEX "Employer_characterId_employerId_key" ON "Employer"("characterId", "employerId");

-- CreateIndex
CREATE INDEX "EmploymentContract_characterId_employeeId_status_idx" ON "EmploymentContract"("characterId", "employeeId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "EmploymentContract_characterId_contractId_key" ON "EmploymentContract"("characterId", "contractId");

-- CreateIndex
CREATE INDEX "PayrollRecord_characterId_contractId_day_idx" ON "PayrollRecord"("characterId", "contractId", "day");

-- CreateIndex
CREATE UNIQUE INDEX "PayrollRecord_characterId_payrollId_key" ON "PayrollRecord"("characterId", "payrollId");

-- CreateIndex
CREATE INDEX "ScheduledExpense_characterId_nextDueDay_idx" ON "ScheduledExpense"("characterId", "nextDueDay");

-- CreateIndex
CREATE UNIQUE INDEX "ScheduledExpense_characterId_expenseId_key" ON "ScheduledExpense"("characterId", "expenseId");

-- CreateIndex
CREATE UNIQUE INDEX "Business_characterId_businessId_key" ON "Business"("characterId", "businessId");

-- CreateIndex
CREATE INDEX "Product_characterId_shopId_idx" ON "Product"("characterId", "shopId");

-- CreateIndex
CREATE UNIQUE INDEX "Product_characterId_productId_key" ON "Product"("characterId", "productId");

-- CreateIndex
CREATE UNIQUE INDEX "ShopInventory_characterId_shopId_productId_key" ON "ShopInventory"("characterId", "shopId", "productId");

-- CreateIndex
CREATE INDEX "PurchaseRecord_characterId_shopId_day_idx" ON "PurchaseRecord"("characterId", "shopId", "day");

-- CreateIndex
CREATE UNIQUE INDEX "PurchaseRecord_characterId_purchaseId_key" ON "PurchaseRecord"("characterId", "purchaseId");

-- CreateIndex
CREATE INDEX "EconomicEvent_characterId_active_idx" ON "EconomicEvent"("characterId", "active");

-- CreateIndex
CREATE UNIQUE INDEX "EconomicEvent_characterId_eventId_key" ON "EconomicEvent"("characterId", "eventId");

-- AddForeignKey
ALTER TABLE "EconomicAccount" ADD CONSTRAINT "EconomicAccount_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LedgerTransaction" ADD CONSTRAINT "LedgerTransaction_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LedgerEntry" ADD CONSTRAINT "LedgerEntry_transactionId_fkey" FOREIGN KEY ("transactionId") REFERENCES "LedgerTransaction"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Employer" ADD CONSTRAINT "Employer_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EmploymentContract" ADD CONSTRAINT "EmploymentContract_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PayrollRecord" ADD CONSTRAINT "PayrollRecord_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ScheduledExpense" ADD CONSTRAINT "ScheduledExpense_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Business" ADD CONSTRAINT "Business_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Product" ADD CONSTRAINT "Product_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ShopInventory" ADD CONSTRAINT "ShopInventory_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PurchaseRecord" ADD CONSTRAINT "PurchaseRecord_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "EconomicEvent" ADD CONSTRAINT "EconomicEvent_characterId_fkey" FOREIGN KEY ("characterId") REFERENCES "Character"("id") ON DELETE CASCADE ON UPDATE CASCADE;
