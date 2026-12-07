-- CreateEnum
CREATE TYPE "BankAccountType" AS ENUM ('CHECKING', 'SAVINGS', 'CURRENT', 'OVERDRAFT', 'FIXED_DEPOSIT', 'RECURRING_DEPOSIT', 'CASH');

-- CreateEnum
CREATE TYPE "BankTransactionType" AS ENUM ('DEPOSIT', 'WITHDRAWAL', 'TRANSFER_IN', 'TRANSFER_OUT', 'INTEREST', 'FEE', 'TAX', 'ADJUSTMENT');

-- CreateEnum
CREATE TYPE "ReconciliationStatus" AS ENUM ('UNRECONCILED', 'RECONCILED', 'DISPUTED');

-- CreateEnum
CREATE TYPE "TransferStatus" AS ENUM ('PENDING', 'COMPLETED', 'FAILED', 'CANCELLED');

-- CreateTable
CREATE TABLE "BankAccount" (
    "id" UUID NOT NULL,
    "orgId" UUID NOT NULL,
    "branchId" UUID,
    "accountId" UUID NOT NULL,
    "name" VARCHAR(120) NOT NULL,
    "code" VARCHAR(30) NOT NULL,
    "type" "BankAccountType" NOT NULL,
    "bankName" VARCHAR(120),
    "branchName" VARCHAR(120),
    "accountNumber" VARCHAR(40),
    "ifscCode" VARCHAR(20),
    "micrCode" VARCHAR(20),
    "currency" VARCHAR(3) NOT NULL DEFAULT 'INR',
    "openingBalance" DECIMAL(20,4) NOT NULL DEFAULT 0,
    "currentBalance" DECIMAL(20,4) NOT NULL DEFAULT 0,
    "isDefault" BOOLEAN NOT NULL DEFAULT false,
    "status" "RecordStatus" NOT NULL DEFAULT 'ACTIVE',
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BankAccount_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BankTransaction" (
    "id" UUID NOT NULL,
    "orgId" UUID NOT NULL,
    "branchId" UUID,
    "bankAccountId" UUID NOT NULL,
    "journalId" UUID,
    "transactionNumber" VARCHAR(40) NOT NULL,
    "type" "BankTransactionType" NOT NULL,
    "transactionDate" DATE NOT NULL,
    "valueDate" DATE,
    "amount" DECIMAL(20,4) NOT NULL,
    "balanceAfter" DECIMAL(20,4) NOT NULL,
    "description" VARCHAR(500) NOT NULL,
    "referenceNumber" VARCHAR(80),
    "chequeNumber" VARCHAR(30),
    "partyId" UUID,
    "reconciliationStatus" "ReconciliationStatus" NOT NULL DEFAULT 'UNRECONCILED',
    "reconciledAt" TIMESTAMP(3),
    "reconciledBy" UUID,
    "status" "PaymentStatus" NOT NULL DEFAULT 'POSTED',
    "createdBy" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BankTransaction_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BankReconciliation" (
    "id" UUID NOT NULL,
    "orgId" UUID NOT NULL,
    "branchId" UUID,
    "bankAccountId" UUID NOT NULL,
    "journalId" UUID,
    "periodStart" DATE NOT NULL,
    "periodEnd" DATE NOT NULL,
    "statementBalance" DECIMAL(20,4) NOT NULL,
    "bookBalance" DECIMAL(20,4) NOT NULL,
    "difference" DECIMAL(20,4) NOT NULL DEFAULT 0,
    "status" "ReconciliationStatus" NOT NULL DEFAULT 'UNRECONCILED',
    "reconciledBy" UUID,
    "reconciledAt" TIMESTAMP(3),
    "notes" VARCHAR(1000),
    "createdBy" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BankReconciliation_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ReconciliationItem" (
    "id" UUID NOT NULL,
    "orgId" UUID NOT NULL,
    "reconciliationId" UUID NOT NULL,
    "bankTransactionId" UUID,
    "journalId" UUID,
    "type" VARCHAR(20) NOT NULL,
    "amount" DECIMAL(20,4) NOT NULL,
    "isMatched" BOOLEAN NOT NULL DEFAULT false,
    "matchedAt" TIMESTAMP(3),
    "matchedBy" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ReconciliationItem_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BankTransfer" (
    "id" UUID NOT NULL,
    "orgId" UUID NOT NULL,
    "branchId" UUID,
    "fromBankAccountId" UUID NOT NULL,
    "toBankAccountId" UUID NOT NULL,
    "journalId" UUID,
    "transferNumber" VARCHAR(40) NOT NULL,
    "transferDate" DATE NOT NULL,
    "amount" DECIMAL(20,4) NOT NULL,
    "feeAmount" DECIMAL(20,4) NOT NULL DEFAULT 0,
    "description" VARCHAR(500) NOT NULL,
    "referenceNumber" VARCHAR(80),
    "status" "TransferStatus" NOT NULL DEFAULT 'PENDING',
    "initiatedBy" UUID,
    "initiatedAt" TIMESTAMP(3),
    "completedBy" UUID,
    "completedAt" TIMESTAMP(3),
    "failedReason" VARCHAR(500),
    "createdBy" UUID,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BankTransfer_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BankAccount_orgId_status_idx" ON "BankAccount"("orgId", "status");

-- CreateIndex
CREATE INDEX "BankAccount_orgId_type_idx" ON "BankAccount"("orgId", "type");

-- CreateIndex
CREATE UNIQUE INDEX "BankAccount_orgId_code_key" ON "BankAccount"("orgId", "code");

-- CreateIndex
CREATE UNIQUE INDEX "BankAccount_orgId_accountId_key" ON "BankAccount"("orgId", "accountId");

-- CreateIndex
CREATE INDEX "BankTransaction_orgId_bankAccountId_idx" ON "BankTransaction"("orgId", "bankAccountId");

-- CreateIndex
CREATE INDEX "BankTransaction_orgId_transactionDate_idx" ON "BankTransaction"("orgId", "transactionDate");

-- CreateIndex
CREATE INDEX "BankTransaction_orgId_reconciliationStatus_idx" ON "BankTransaction"("orgId", "reconciliationStatus");

-- CreateIndex
CREATE INDEX "BankTransaction_orgId_status_idx" ON "BankTransaction"("orgId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "BankTransaction_orgId_transactionNumber_key" ON "BankTransaction"("orgId", "transactionNumber");

-- CreateIndex
CREATE INDEX "BankReconciliation_orgId_bankAccountId_idx" ON "BankReconciliation"("orgId", "bankAccountId");

-- CreateIndex
CREATE INDEX "BankReconciliation_orgId_periodEnd_idx" ON "BankReconciliation"("orgId", "periodEnd");

-- CreateIndex
CREATE INDEX "ReconciliationItem_orgId_reconciliationId_idx" ON "ReconciliationItem"("orgId", "reconciliationId");

-- CreateIndex
CREATE INDEX "ReconciliationItem_orgId_bankTransactionId_idx" ON "ReconciliationItem"("orgId", "bankTransactionId");

-- CreateIndex
CREATE INDEX "ReconciliationItem_orgId_journalId_idx" ON "ReconciliationItem"("orgId", "journalId");

-- CreateIndex
CREATE INDEX "BankTransfer_orgId_fromBankAccountId_idx" ON "BankTransfer"("orgId", "fromBankAccountId");

-- CreateIndex
CREATE INDEX "BankTransfer_orgId_toBankAccountId_idx" ON "BankTransfer"("orgId", "toBankAccountId");

-- CreateIndex
CREATE INDEX "BankTransfer_orgId_transferDate_idx" ON "BankTransfer"("orgId", "transferDate");

-- CreateIndex
CREATE INDEX "BankTransfer_orgId_status_idx" ON "BankTransfer"("orgId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "BankTransfer_orgId_transferNumber_key" ON "BankTransfer"("orgId", "transferNumber");

-- AddForeignKey
ALTER TABLE "BankAccount" ADD CONSTRAINT "BankAccount_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BankAccount" ADD CONSTRAINT "BankAccount_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BankAccount" ADD CONSTRAINT "BankAccount_accountId_fkey" FOREIGN KEY ("accountId") REFERENCES "Account"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BankTransaction" ADD CONSTRAINT "BankTransaction_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BankTransaction" ADD CONSTRAINT "BankTransaction_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BankTransaction" ADD CONSTRAINT "BankTransaction_bankAccountId_fkey" FOREIGN KEY ("bankAccountId") REFERENCES "BankAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BankTransaction" ADD CONSTRAINT "BankTransaction_journalId_fkey" FOREIGN KEY ("journalId") REFERENCES "Journal"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BankTransaction" ADD CONSTRAINT "BankTransaction_partyId_fkey" FOREIGN KEY ("partyId") REFERENCES "Party"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BankReconciliation" ADD CONSTRAINT "BankReconciliation_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BankReconciliation" ADD CONSTRAINT "BankReconciliation_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BankReconciliation" ADD CONSTRAINT "BankReconciliation_bankAccountId_fkey" FOREIGN KEY ("bankAccountId") REFERENCES "BankAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BankReconciliation" ADD CONSTRAINT "BankReconciliation_journalId_fkey" FOREIGN KEY ("journalId") REFERENCES "Journal"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReconciliationItem" ADD CONSTRAINT "ReconciliationItem_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReconciliationItem" ADD CONSTRAINT "ReconciliationItem_reconciliationId_fkey" FOREIGN KEY ("reconciliationId") REFERENCES "BankReconciliation"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReconciliationItem" ADD CONSTRAINT "ReconciliationItem_bankTransactionId_fkey" FOREIGN KEY ("bankTransactionId") REFERENCES "BankTransaction"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ReconciliationItem" ADD CONSTRAINT "ReconciliationItem_journalId_fkey" FOREIGN KEY ("journalId") REFERENCES "Journal"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BankTransfer" ADD CONSTRAINT "BankTransfer_orgId_fkey" FOREIGN KEY ("orgId") REFERENCES "Organization"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BankTransfer" ADD CONSTRAINT "BankTransfer_branchId_fkey" FOREIGN KEY ("branchId") REFERENCES "Branch"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BankTransfer" ADD CONSTRAINT "BankTransfer_fromBankAccountId_fkey" FOREIGN KEY ("fromBankAccountId") REFERENCES "BankAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BankTransfer" ADD CONSTRAINT "BankTransfer_toBankAccountId_fkey" FOREIGN KEY ("toBankAccountId") REFERENCES "BankAccount"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BankTransfer" ADD CONSTRAINT "BankTransfer_journalId_fkey" FOREIGN KEY ("journalId") REFERENCES "Journal"("id") ON DELETE SET NULL ON UPDATE CASCADE;
