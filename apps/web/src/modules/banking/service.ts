import { Prisma, type BankAccountType, type BankTransactionType, type ReconciliationStatus, type TransferStatus, type PaymentStatus, type RecordStatus, type JournalStatus } from "@prisma/client";
import { assertTenantContext, prisma, type TenantContext } from "@/shared/database";
import { toScaledBigInt, formatScaledDecimal, ZERO_MONEY } from "@/modules/accounting/money";
import { accountingService } from "@/modules/accounting/service";
import type {
  CreateBankAccountInput,
  CreateBankTransactionInput,
  CreateBankReconciliationInput,
  CreateBankTransferInput,
  ListBankAccountsQuery,
  ListBankTransactionsQuery,
  ListBankReconciliationsQuery,
  ListBankTransfersQuery,
} from "./schema";

export class BankingError extends Error {
  readonly status: number;

  constructor(message: string, status: number = 400) {
    super(message);
    this.name = "BankingError";
    this.status = status;
  }
}

function parseUtcDate(dateStr: string): Date {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) {
    throw new BankingError("Invalid date.", 400);
  }
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

async function generateBankAccountCode(tx: Prisma.TransactionClient, orgId: string): Promise<string> {
  const count = await tx.bankAccount.count({ where: { orgId } });
  return `BNK${String(count + 1).padStart(4, "0")}`;
}

async function generateBankTransactionNumber(tx: Prisma.TransactionClient, orgId: string): Promise<string> {
  const count = await tx.bankTransaction.count({ where: { orgId } });
  const seq = String(count + 1).padStart(6, "0");
  const suffix = Math.random().toString(36).slice(2, 5).toUpperCase();
  return `BTX-${seq}-${suffix}`;
}

async function generateReconciliationNumber(tx: Prisma.TransactionClient, orgId: string): Promise<string> {
  const count = await tx.bankReconciliation.count({ where: { orgId } });
  return `REC-${String(count + 1).padStart(5, "0")}`;
}

async function generateTransferNumber(tx: Prisma.TransactionClient, orgId: string): Promise<string> {
  const count = await tx.bankTransfer.count({ where: { orgId } });
  const seq = String(count + 1).padStart(5, "0");
  const suffix = Math.random().toString(36).slice(2, 5).toUpperCase();
  return `TRF-${seq}-${suffix}`;
}

async function resolveSystemAccountMap(
  tx: Prisma.TransactionClient,
  orgId: string,
  codes: string[]
) {
  const accounts = await tx.account.findMany({
    where: { orgId, code: { in: codes }, status: "ACTIVE" },
    select: { id: true, code: true },
  });
  const map = new Map(accounts.map((a) => [a.code, a.id]));
  for (const code of codes) {
    if (!map.has(code)) {
      throw new BankingError(
        `Required system account "${code}" is missing in Chart of Accounts.`,
        500
      );
    }
  }
  return map;
}

function serializeBankAccount(account: {
  id: string;
  code: string;
  name: string;
  type: BankAccountType;
  bankName: string | null;
  branchName: string | null;
  accountNumber: string | null;
  ifscCode: string | null;
  micrCode: string | null;
  currency: string;
  openingBalance: Prisma.Decimal;
  currentBalance: Prisma.Decimal;
  isDefault: boolean;
  status: RecordStatus;
  createdAt: Date;
  updatedAt: Date;
  _count?: { transactions: number; transfersFrom: number; transfersTo: number };
}) {
  return {
    id: account.id,
    code: account.code,
    name: account.name,
    type: account.type,
    bankName: account.bankName,
    branchName: account.branchName,
    accountNumber: account.accountNumber,
    ifscCode: account.ifscCode,
    micrCode: account.micrCode,
    currency: account.currency,
    openingBalance: Number(account.openingBalance),
    currentBalance: Number(account.currentBalance),
    isDefault: account.isDefault,
    status: account.status,
    transactionCount: account._count?.transactions ?? 0,
    transferCount: (account._count?.transfersFrom ?? 0) + (account._count?.transfersTo ?? 0),
    createdAt: account.createdAt.toISOString(),
    updatedAt: account.updatedAt.toISOString(),
  };
}

function serializeBankTransaction(txn: {
  id: string;
  transactionNumber: string;
  type: BankTransactionType;
  transactionDate: Date;
  valueDate: Date | null;
  amount: Prisma.Decimal;
  balanceAfter: Prisma.Decimal;
  description: string;
  referenceNumber: string | null;
  chequeNumber: string | null;
  reconciliationStatus: ReconciliationStatus;
  reconciledAt: Date | null;
  reconciledBy: string | null;
  status: PaymentStatus;
  bankAccount: { id: string; code: string; name: string } | null;
  journal: { id: string; journalNumber: string; status: string } | null;
  party: { id: string; name: string } | null;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: txn.id,
    transactionNumber: txn.transactionNumber,
    type: txn.type,
    transactionDate: txn.transactionDate.toISOString().slice(0, 10),
    valueDate: txn.valueDate?.toISOString().slice(0, 10) ?? null,
    amount: Number(txn.amount),
    balanceAfter: Number(txn.balanceAfter),
    description: txn.description,
    referenceNumber: txn.referenceNumber,
    chequeNumber: txn.chequeNumber,
    reconciliationStatus: txn.reconciliationStatus,
    reconciledAt: txn.reconciledAt?.toISOString() ?? null,
    reconciledBy: txn.reconciledBy,
    status: txn.status,
    bankAccount: txn.bankAccount,
    journal: txn.journal,
    party: txn.party,
    createdAt: txn.createdAt.toISOString(),
    updatedAt: txn.updatedAt.toISOString(),
  };
}

function serializeBankReconciliation(rec: {
  id: string;
  reconciliationNumber: string;
  periodStart: Date;
  periodEnd: Date;
  statementBalance: Prisma.Decimal;
  bookBalance: Prisma.Decimal;
  difference: Prisma.Decimal;
  status: ReconciliationStatus;
  reconciledAt: Date | null;
  reconciledBy: string | null;
  notes: string | null;
  bankAccount: { id: string; code: string; name: string } | null;
  journal: { id: string; journalNumber: string; status: string } | null;
  _count?: { items: number };
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: rec.id,
    reconciliationNumber: rec.reconciliationNumber,
    periodStart: rec.periodStart.toISOString().slice(0, 10),
    periodEnd: rec.periodEnd.toISOString().slice(0, 10),
    statementBalance: Number(rec.statementBalance),
    bookBalance: Number(rec.bookBalance),
    difference: Number(rec.difference),
    status: rec.status,
    reconciledAt: rec.reconciledAt?.toISOString() ?? null,
    reconciledBy: rec.reconciledBy,
    notes: rec.notes,
    bankAccount: rec.bankAccount,
    journal: rec.journal,
    itemCount: rec._count?.items ?? 0,
    createdAt: rec.createdAt.toISOString(),
    updatedAt: rec.updatedAt.toISOString(),
  };
}

function serializeBankTransfer(transfer: {
  id: string;
  transferNumber: string;
  transferDate: Date;
  amount: Prisma.Decimal;
  feeAmount: Prisma.Decimal;
  description: string;
  referenceNumber: string | null;
  status: TransferStatus;
  initiatedAt: Date | null;
  completedAt: Date | null;
  failedReason: string | null;
  fromBankAccount: { id: string; code: string; name: string } | null;
  toBankAccount: { id: string; code: string; name: string } | null;
  journal: { id: string; journalNumber: string; status: string } | null;
  createdAt: Date;
  updatedAt: Date;
}) {
  return {
    id: transfer.id,
    transferNumber: transfer.transferNumber,
    transferDate: transfer.transferDate.toISOString().slice(0, 10),
    amount: Number(transfer.amount),
    feeAmount: Number(transfer.feeAmount),
    totalAmount: Number(transfer.amount) + Number(transfer.feeAmount),
    description: transfer.description,
    referenceNumber: transfer.referenceNumber,
    status: transfer.status,
    initiatedAt: transfer.initiatedAt?.toISOString() ?? null,
    completedAt: transfer.completedAt?.toISOString() ?? null,
    failedReason: transfer.failedReason,
    fromBankAccount: transfer.fromBankAccount,
    toBankAccount: transfer.toBankAccount,
    journal: transfer.journal,
    createdAt: transfer.createdAt.toISOString(),
    updatedAt: transfer.updatedAt.toISOString(),
  };
}

export const bankingService = {
  // Bank Accounts
  async listAccounts(ctx: TenantContext, query: ListBankAccountsQuery) {
    assertTenantContext(ctx);
    const where: Prisma.BankAccountWhereInput = { orgId: ctx.orgId };
    if (query.type) where.type = query.type as BankAccountType;
    if (query.status !== "all") where.status = query.status as RecordStatus;

    const accounts = await prisma.bankAccount.findMany({
      where,
      orderBy: [{ isDefault: "desc" }, { code: "asc" }],
      include: {
        _count: {
          select: { transactions: true, transfersFrom: true, transfersTo: true },
        },
      },
    });
    return accounts.map(serializeBankAccount);
  },

  async getAccount(ctx: TenantContext, id: string) {
    assertTenantContext(ctx);
    const account = await prisma.bankAccount.findFirst({
      where: { id, orgId: ctx.orgId },
    });
    if (!account) throw new BankingError("Bank account not found.", 404);
    return serializeBankAccount(account);
  },

  async createAccount(ctx: TenantContext, input: CreateBankAccountInput) {
    assertTenantContext(ctx);
    const code = input.code.trim().toUpperCase();

    return prisma.$transaction(async (tx) => {
      const existing = await tx.bankAccount.findFirst({
        where: { orgId: ctx.orgId, code },
      });
      if (existing) throw new BankingError(`Bank account code "${code}" already exists.`, 409);

      const accountCode = await generateBankAccountCode(tx, ctx.orgId);
      const account = await tx.bankAccount.create({
        data: {
          orgId: ctx.orgId,
          branchId: ctx.branchId ?? null,
          accountId: input.settlementAccountId,
          name: input.name.trim(),
          code: accountCode,
          type: input.type,
          bankName: input.bankName?.trim() ?? null,
          branchName: input.branchName?.trim() ?? null,
          accountNumber: input.accountNumber?.trim() ?? null,
          ifscCode: input.ifscCode?.trim() ?? null,
          micrCode: input.micrCode?.trim() ?? null,
          currency: input.currency,
          openingBalance: new Prisma.Decimal(input.openingBalance.toFixed(4)),
          currentBalance: new Prisma.Decimal(input.openingBalance.toFixed(4)),
          isDefault: input.isDefault,
          status: "ACTIVE",
        },
      });

      if (input.isDefault) {
        await tx.bankAccount.updateMany({
          where: { orgId: ctx.orgId, id: { not: account.id }, isDefault: true },
          data: { isDefault: false },
        });
      }

      await tx.auditLog.create({
        data: {
          orgId: ctx.orgId,
          userId: ctx.userId,
          entityType: "BankAccount",
          entityId: account.id,
          action: "CREATE",
          after: { code: account.code, name: account.name, type: account.type },
        },
      });

      return serializeBankAccount(account);
    });
  },

  async updateAccount(ctx: TenantContext, id: string, input: Partial<CreateBankAccountInput>) {
    assertTenantContext(ctx);
    const account = await prisma.bankAccount.findFirst({ where: { id, orgId: ctx.orgId } });
    if (!account) throw new BankingError("Bank account not found.", 404);

    const updated = await prisma.bankAccount.update({
      where: { id },
      data: {
        name: input.name?.trim(),
        type: input.type,
        bankName: input.bankName?.trim() ?? null,
        branchName: input.branchName?.trim() ?? null,
        accountNumber: input.accountNumber?.trim() ?? null,
        ifscCode: input.ifscCode?.trim() ?? null,
        micrCode: input.micrCode?.trim() ?? null,
        currency: input.currency,
        isDefault: input.isDefault,
      },
    });

    if (input.isDefault) {
      await prisma.bankAccount.updateMany({
        where: { orgId: ctx.orgId, id: { not: id }, isDefault: true },
        data: { isDefault: false },
      });
    }

    return serializeBankAccount(updated);
  },

  async setDefaultAccount(ctx: TenantContext, id: string) {
    assertTenantContext(ctx);
    await prisma.$transaction(async (tx) => {
      await tx.bankAccount.updateMany({
        where: { orgId: ctx.orgId, isDefault: true },
        data: { isDefault: false },
      });
      await tx.bankAccount.update({
        where: { id, orgId: ctx.orgId },
        data: { isDefault: true },
      });
    });
  },

  // Bank Transactions
  async listTransactions(ctx: TenantContext, query: ListBankTransactionsQuery) {
    assertTenantContext(ctx);
    const where: Prisma.BankTransactionWhereInput = { orgId: ctx.orgId };
    if (query.bankAccountId) where.bankAccountId = query.bankAccountId;
    if (query.type) where.type = query.type as BankTransactionType;
    if (query.reconciliationStatus) where.reconciliationStatus = query.reconciliationStatus as ReconciliationStatus;
    if (query.status !== "all") where.status = query.status as PaymentStatus;
    if (query.fromDate || query.toDate) {
      where.transactionDate = {};
      if (query.fromDate) where.transactionDate.gte = parseUtcDate(query.fromDate);
      if (query.toDate) where.transactionDate.lte = parseUtcDate(query.toDate);
    }

    const [items, total] = await Promise.all([
      prisma.bankTransaction.findMany({
        where,
        include: {
          bankAccount: { select: { id: true, code: true, name: true } },
          journal: { select: { id: true, journalNumber: true, status: true } },
          party: { select: { id: true, name: true } },
        },
        orderBy: [{ transactionDate: "desc" }, { createdAt: "desc" }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      prisma.bankTransaction.count({ where }),
    ]);

    return {
      data: items.map(serializeBankTransaction),
      total,
      meta: { page: query.page, pageSize: query.pageSize, total },
    };
  },

  async createTransaction(ctx: TenantContext, input: CreateBankTransactionInput) {
    assertTenantContext(ctx);
    const transactionDate = parseUtcDate(input.transactionDate);
    const valueDate = input.valueDate ? parseUtcDate(input.valueDate) : null;

    return prisma.$transaction(async (tx) => {
      const bankAccount = await tx.bankAccount.findFirst({
        where: { id: input.bankAccountId, orgId: ctx.orgId, status: "ACTIVE" },
      });
      if (!bankAccount) throw new BankingError("Bank account not found or inactive.", 404);

      const party = input.partyId
        ? await tx.party.findFirst({ where: { id: input.partyId, orgId: ctx.orgId } })
        : null;
      if (input.partyId && !party) throw new BankingError("Party not found.", 404);

      // Calculate new balance
      const isDeposit = ["DEPOSIT", "TRANSFER_IN", "INTEREST"].includes(input.type);
      const currentBalance = Number(bankAccount.currentBalance);
      const amount = input.amount;
      const newBalance = isDeposit ? currentBalance + amount : currentBalance - amount;

      if (!isDeposit && newBalance < -0.0001) {
        throw new BankingError("Insufficient balance for withdrawal.", 400);
      }

      const transactionNumber = await generateBankTransactionNumber(tx, ctx.orgId);

      const transaction = await tx.bankTransaction.create({
        data: {
          orgId: ctx.orgId,
          branchId: ctx.branchId ?? null,
          bankAccountId: input.bankAccountId,
          transactionNumber,
          type: input.type,
          transactionDate,
          valueDate,
          amount: new Prisma.Decimal(amount.toFixed(4)),
          balanceAfter: new Prisma.Decimal(newBalance.toFixed(4)),
          description: input.description,
          referenceNumber: input.referenceNumber?.trim() ?? null,
          chequeNumber: input.chequeNumber?.trim() ?? null,
          partyId: input.partyId ?? null,
          reconciliationStatus: "UNRECONCILED",
          status: "POSTED",
          createdBy: ctx.userId,
        },
        include: {
          bankAccount: { select: { id: true, code: true, name: true } },
          journal: { select: { id: true, journalNumber: true, status: true } },
          party: { select: { id: true, name: true } },
        },
      });

      await tx.bankAccount.update({
        where: { id: input.bankAccountId },
        data: { currentBalance: new Prisma.Decimal(newBalance.toFixed(4)) },
      });

      await tx.auditLog.create({
        data: {
          orgId: ctx.orgId,
          userId: ctx.userId,
          entityType: "BankTransaction",
          entityId: transaction.id,
          action: "CREATE",
          after: { transactionNumber: transaction.transactionNumber, amount, type: transaction.type },
        },
      });

      return serializeBankTransaction(transaction);
    });
  },

  // Bank Reconciliations
  async listReconciliations(ctx: TenantContext, query: ListBankReconciliationsQuery) {
    assertTenantContext(ctx);
    const where: Prisma.BankReconciliationWhereInput = { orgId: ctx.orgId };
    if (query.bankAccountId) where.bankAccountId = query.bankAccountId;
    if (query.status !== "all") where.status = query.status as ReconciliationStatus;

    const [items, total] = await Promise.all([
      prisma.bankReconciliation.findMany({
        where,
        include: {
          bankAccount: { select: { id: true, code: true, name: true } },
          journal: { select: { id: true, journalNumber: true, status: true } },
          _count: { select: { items: true } },
        },
        orderBy: { periodEnd: "desc" },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      prisma.bankReconciliation.count({ where }),
    ]);

    return {
      data: items.map(serializeBankReconciliation),
      total,
      meta: { page: query.page, pageSize: query.pageSize, total },
    };
  },

  async createReconciliation(ctx: TenantContext, input: CreateBankReconciliationInput) {
    assertTenantContext(ctx);
    const periodStart = parseUtcDate(input.periodStart);
    const periodEnd = parseUtcDate(input.periodEnd);

    if (periodStart > periodEnd) {
      throw new BankingError("Period start date must be before or equal to period end date.", 400);
    }

    return prisma.$transaction(async (tx) => {
      const bankAccount = await tx.bankAccount.findFirst({
        where: { id: input.bankAccountId, orgId: ctx.orgId, status: "ACTIVE" },
      });
      if (!bankAccount) throw new BankingError("Bank account not found or inactive.", 404);

      // Check for overlapping reconciliation
      const overlapping = await tx.bankReconciliation.findFirst({
        where: {
          orgId: ctx.orgId,
          bankAccountId: input.bankAccountId,
          periodStart: { lte: periodEnd },
          periodEnd: { gte: periodStart },
        },
      });
      if (overlapping) throw new BankingError("A reconciliation already exists for this period.", 409);

      // Calculate book balance as of period end
      const transactions = await tx.bankTransaction.findMany({
        where: {
          orgId: ctx.orgId,
          bankAccountId: input.bankAccountId,
          transactionDate: { lte: periodEnd },
          status: "POSTED",
        },
        select: { amount: true, type: true },
      });

      let bookBalance = Number(bankAccount.openingBalance);
      for (const t of transactions) {
        const amt = Number(t.amount);
        const isDeposit = ["DEPOSIT", "TRANSFER_IN", "INTEREST"].includes(t.type);
        bookBalance += isDeposit ? amt : -amt;
      }

      const reconciliationNumber = await generateReconciliationNumber(tx, ctx.orgId);
      const difference = input.statementBalance - bookBalance;

      const reconciliation = await tx.bankReconciliation.create({
        data: {
          orgId: ctx.orgId,
          branchId: ctx.branchId ?? null,
          bankAccountId: input.bankAccountId,
          reconciliationNumber,
          periodStart,
          periodEnd,
          statementBalance: new Prisma.Decimal(input.statementBalance.toFixed(4)),
          bookBalance: new Prisma.Decimal(bookBalance.toFixed(4)),
          difference: new Prisma.Decimal(difference.toFixed(4)),
          status: difference === 0 ? "RECONCILED" : "UNRECONCILED",
          notes: input.notes?.trim() ?? null,
          createdBy: ctx.userId,
        },
        include: {
          bankAccount: { select: { id: true, code: true, name: true } },
          journal: { select: { id: true, journalNumber: true, status: true } },
          _count: { select: { items: true } },
        },
      });

      await tx.auditLog.create({
        data: {
          orgId: ctx.orgId,
          userId: ctx.userId,
          entityType: "BankReconciliation",
          entityId: reconciliation.id,
          action: "CREATE",
          after: {
            reconciliationNumber: reconciliation.reconciliationNumber,
            difference: Number(difference.toFixed(4)),
            status: reconciliation.status,
          },
        },
      });

      return serializeBankReconciliation(reconciliation);
    });
  },

  async getReconciliationItems(ctx: TenantContext, reconciliationId: string) {
    assertTenantContext(ctx);
    const items = await prisma.reconciliationItem.findMany({
      where: { orgId: ctx.orgId, reconciliationId },
      include: {
        bankTransaction: {
          select: { id: true, transactionNumber: true, type: true, transactionDate: true, amount: true, description: true },
        },
        journal: {
          select: { id: true, journalNumber: true, entryDate: true, memo: true, lines: { select: { debit: true, credit: true } } },
        },
      },
      orderBy: { createdAt: "asc" },
    });
    return items;
  },

  async autoMatchReconciliation(ctx: TenantContext, reconciliationId: string) {
    assertTenantContext(ctx);
    return prisma.$transaction(async (tx) => {
      const reconciliation = await tx.bankReconciliation.findFirst({
        where: { id: reconciliationId, orgId: ctx.orgId },
        include: { bankAccount: true },
      });
      if (!reconciliation) throw new BankingError("Reconciliation not found.", 404);

      // Get unmatched bank transactions in the period
      const bankTxns = await tx.bankTransaction.findMany({
        where: {
          orgId: ctx.orgId,
          bankAccountId: reconciliation.bankAccountId,
          transactionDate: { gte: reconciliation.periodStart, lte: reconciliation.periodEnd },
          status: "POSTED",
          reconciliationStatus: "UNRECONCILED",
        },
      });

      // Get unmatched journal entries for the bank account in the period
      const journalLines = await tx.journalLine.findMany({
        where: {
          journal: {
            orgId: ctx.orgId,
            status: "POSTED",
            entryDate: { gte: reconciliation.periodStart, lte: reconciliation.periodEnd },
          },
          accountId: reconciliation.bankAccount.accountId,
        },
        include: {
          journal: { select: { id: true, journalNumber: true, entryDate: true, memo: true, lines: { select: { debit: true, credit: true } } } },
        },
      });

      let matchedCount = 0;
      const matchedJournalLineIds = new Set<string>();
      for (const btxn of bankTxns) {
        const match = journalLines.find((jl) => {
          if (matchedJournalLineIds.has(jl.id)) return false;
          const jlAmount = Number(jl.debit) - Number(jl.credit);
          const btxnAmount = Number(btxn.amount);
          const isDeposit = ["DEPOSIT", "TRANSFER_IN", "INTEREST"].includes(btxn.type);
          const expected = isDeposit ? btxnAmount : -btxnAmount;
          return Math.abs(jlAmount - expected) < 0.0001;
        });

        if (match) {
          matchedJournalLineIds.add(match.id);
          await tx.reconciliationItem.create({
            data: {
              orgId: ctx.orgId,
              reconciliationId: reconciliation.id,
              bankTransactionId: btxn.id,
              journalId: match.journalId,
              type: "BANK_TXN",
              amount: btxn.amount,
              isMatched: true,
              matchedAt: new Date(),
              matchedBy: ctx.userId,
            },
          });
          await tx.bankTransaction.update({
            where: { id: btxn.id },
            data: { reconciliationStatus: "RECONCILED", reconciledAt: new Date(), reconciledBy: ctx.userId },
          });
          matchedCount++;
        }
      }

      // Update reconciliation status
      const unmatchedCount = await tx.reconciliationItem.count({
        where: { reconciliationId: reconciliation.id, isMatched: false },
      });
      const newStatus = unmatchedCount === 0 ? "RECONCILED" : "UNRECONCILED";

      await tx.bankReconciliation.update({
        where: { id: reconciliation.id },
        data: { status: newStatus as ReconciliationStatus, reconciledAt: newStatus === "RECONCILED" ? new Date() : null, reconciledBy: newStatus === "RECONCILED" ? ctx.userId : null },
      });

      return { matchedCount, newStatus };
    });
  },

  // Bank Transfers
  async listTransfers(ctx: TenantContext, query: ListBankTransfersQuery) {
    assertTenantContext(ctx);
    const where: Prisma.BankTransferWhereInput = { orgId: ctx.orgId };
    if (query.fromBankAccountId) where.fromBankAccountId = query.fromBankAccountId;
    if (query.toBankAccountId) where.toBankAccountId = query.toBankAccountId;
    if (query.status !== "all") where.status = query.status as TransferStatus;

    const [items, total] = await Promise.all([
      prisma.bankTransfer.findMany({
        where,
        include: {
          fromBankAccount: { select: { id: true, code: true, name: true } },
          toBankAccount: { select: { id: true, code: true, name: true } },
          journal: { select: { id: true, journalNumber: true, status: true } },
        },
        orderBy: { transferDate: "desc" },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      prisma.bankTransfer.count({ where }),
    ]);

    return {
      data: items.map(serializeBankTransfer),
      total,
      meta: { page: query.page, pageSize: query.pageSize, total },
    };
  },

  async createTransfer(ctx: TenantContext, input: CreateBankTransferInput) {
    assertTenantContext(ctx);
    const transferDate = parseUtcDate(input.transferDate);

    if (input.fromBankAccountId === input.toBankAccountId) {
      throw new BankingError("Source and destination accounts cannot be the same.", 400);
    }

    return prisma.$transaction(async (tx) => {
      const [fromAccount, toAccount] = await Promise.all([
        tx.bankAccount.findFirst({ where: { id: input.fromBankAccountId, orgId: ctx.orgId, status: "ACTIVE" } }),
        tx.bankAccount.findFirst({ where: { id: input.toBankAccountId, orgId: ctx.orgId, status: "ACTIVE" } }),
      ]);
      if (!fromAccount) throw new BankingError("Source bank account not found or inactive.", 404);
      if (!toAccount) throw new BankingError("Destination bank account not found or inactive.", 404);

      const fromBalance = Number(fromAccount.currentBalance);
      const totalAmount = input.amount + input.feeAmount;
      if (fromBalance < totalAmount - 0.0001) {
        throw new BankingError("Insufficient balance in source account.", 400);
      }

      const transferNumber = await generateTransferNumber(tx, ctx.orgId);
      const fromNewBalance = fromBalance - totalAmount;
      const toNewBalance = Number(toAccount.currentBalance) + input.amount;

      const transfer = await tx.bankTransfer.create({
        data: {
          orgId: ctx.orgId,
          branchId: ctx.branchId ?? null,
          fromBankAccountId: input.fromBankAccountId,
          toBankAccountId: input.toBankAccountId,
          transferNumber,
          transferDate,
          amount: new Prisma.Decimal(input.amount.toFixed(4)),
          feeAmount: new Prisma.Decimal(input.feeAmount.toFixed(4)),
          description: input.description,
          referenceNumber: input.referenceNumber?.trim() ?? null,
          status: "PENDING",
          createdBy: ctx.userId,
        },
        include: {
          fromBankAccount: { select: { id: true, code: true, name: true } },
          toBankAccount: { select: { id: true, code: true, name: true } },
          journal: { select: { id: true, journalNumber: true, status: true } },
        },
      });

      await tx.auditLog.create({
        data: {
          orgId: ctx.orgId,
          userId: ctx.userId,
          entityType: "BankTransfer",
          entityId: transfer.id,
          action: "CREATE",
          after: { transferNumber, amount: input.amount, status: "PENDING" },
        },
      });

      return serializeBankTransfer(transfer);
    });
  },

  async completeTransfer(ctx: TenantContext, id: string) {
    assertTenantContext(ctx);
    return prisma.$transaction(async (tx) => {
      const transfer = await tx.bankTransfer.findFirst({
        where: { id, orgId: ctx.orgId },
        include: { fromBankAccount: true, toBankAccount: true },
      });
      if (!transfer) throw new BankingError("Transfer not found.", 404);
      if (transfer.status !== "PENDING") throw new BankingError(`Transfer is not in PENDING status (current: ${transfer.status}).`, 409);

      const totalAmount = Number(transfer.amount) + Number(transfer.feeAmount);
      const fromNewBalance = Number(transfer.fromBankAccount.currentBalance) - totalAmount;
      const toNewBalance = Number(transfer.toBankAccount.currentBalance) + Number(transfer.amount);

      // Create bank transactions for the transfer
      const [fromTxn, toTxn] = await Promise.all([
        tx.bankTransaction.create({
          data: {
            orgId: ctx.orgId,
            branchId: transfer.branchId,
            bankAccountId: transfer.fromBankAccountId,
            transactionNumber: await generateBankTransactionNumber(tx, ctx.orgId),
            type: "TRANSFER_OUT",
            transactionDate: transfer.transferDate,
            amount: transfer.amount,
            balanceAfter: new Prisma.Decimal(fromNewBalance.toFixed(4)),
            description: `Transfer to ${transfer.toBankAccount.name} - ${transfer.transferNumber}`,
            referenceNumber: transfer.referenceNumber,
            reconciliationStatus: "UNRECONCILED",
            status: "POSTED",
            createdBy: ctx.userId,
          },
        }),
        tx.bankTransaction.create({
          data: {
            orgId: ctx.orgId,
            branchId: transfer.branchId,
            bankAccountId: transfer.toBankAccountId,
            transactionNumber: await generateBankTransactionNumber(tx, ctx.orgId),
            type: "TRANSFER_IN",
            transactionDate: transfer.transferDate,
            amount: transfer.amount,
            balanceAfter: new Prisma.Decimal(toNewBalance.toFixed(4)),
            description: `Transfer from ${transfer.fromBankAccount.name} - ${transfer.transferNumber}`,
            referenceNumber: transfer.referenceNumber,
            reconciliationStatus: "UNRECONCILED",
            status: "POSTED",
            createdBy: ctx.userId,
          },
        }),
      ]);

      // Create GL journal
      const fromAccountGL = transfer.fromBankAccount.accountId;
      const toAccountGL = transfer.toBankAccount.accountId;
      const accMap = await resolveSystemAccountMap(tx, ctx.orgId, [
        fromAccountGL,
        toAccountGL,
      ]);

      await accountingService.createJournalInTx(tx, ctx, {
        entryDate: transfer.transferDate.toISOString().slice(0, 10),
        memo: `Bank Transfer ${transfer.transferNumber}: ${transfer.fromBankAccount.name} → ${transfer.toBankAccount.name}`,
        sourceType: "BANK_TRANSFER",
        sourceId: transfer.id,
        idempotencyKey: `TRF:${transfer.id}`,
        postImmediately: true,
        lines: [
          {
            accountId: accMap.get(toAccountGL)!,
            description: `Transfer in from ${transfer.fromBankAccount.name}`,
            debit: Number(transfer.amount),
            credit: 0,
          },
          {
            accountId: accMap.get(fromAccountGL)!,
            description: `Transfer out to ${transfer.toBankAccount.name}`,
            debit: 0,
            credit: totalAmount,
          },
          // Fee expense if any
          ...(Number(transfer.feeAmount) > 0.0001 ? [{
            accountId: (await tx.account.findFirst({ where: { orgId: ctx.orgId, code: "5110", status: "ACTIVE" }, select: { id: true } }))!.id,
            description: `Transfer fee - ${transfer.transferNumber}`,
            debit: Number(transfer.feeAmount),
            credit: 0,
          }] : []),
        ],
      });

      // Update balances and transfer status
      await Promise.all([
        tx.bankAccount.update({ where: { id: transfer.fromBankAccountId }, data: { currentBalance: new Prisma.Decimal(fromNewBalance.toFixed(4)) } }),
        tx.bankAccount.update({ where: { id: transfer.toBankAccountId }, data: { currentBalance: new Prisma.Decimal(toNewBalance.toFixed(4)) } }),
        tx.bankTransfer.update({
          where: { id: transfer.id },
          data: { status: "COMPLETED", completedAt: new Date(), completedBy: ctx.userId, journalId: fromTxn.journalId ?? toTxn.journalId },
        }),
      ]);

      return { success: true };
    });
  },

  async cancelTransfer(ctx: TenantContext, id: string, reason?: string) {
    assertTenantContext(ctx);
    return prisma.$transaction(async (tx) => {
      const transfer = await tx.bankTransfer.findFirst({ where: { id, orgId: ctx.orgId } });
      if (!transfer) throw new BankingError("Transfer not found.", 404);
      if (transfer.status !== "PENDING") throw new BankingError(`Only PENDING transfers can be cancelled (current: ${transfer.status}).`, 409);

      await tx.bankTransfer.update({
        where: { id },
        data: { status: "CANCELLED", failedReason: reason?.trim() ?? "Cancelled by user" },
      });

      await tx.auditLog.create({
        data: {
          orgId: ctx.orgId,
          userId: ctx.userId,
          entityType: "BankTransfer",
          entityId: transfer.id,
          action: "CANCEL",
          before: { status: "PENDING" },
          after: { status: "CANCELLED", reason: reason?.trim() },
        },
      });
    });
  },
};