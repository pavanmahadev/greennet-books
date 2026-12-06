import { Prisma, type ExpenseStatus, type ExpenseCategoryType } from "@prisma/client";
import { assertTenantContext, prisma, type TenantContext } from "@/shared/database";
import { toScaledBigInt, formatScaledDecimal, ZERO_MONEY } from "@/modules/accounting/money";
import { accountingService } from "@/modules/accounting/service";
import type {
  CreateExpenseCategoryInput,
  CreateExpenseInput,
  SubmitExpenseInput,
  ApproveExpenseInput,
  RejectExpenseInput,
  ListExpensesQuery,
  ListExpenseCategoriesQuery,
} from "./schema";

export class ExpenseError extends Error {
  readonly status: number;

  constructor(message: string, status: number = 400) {
    super(message);
    this.name = "ExpenseError";
    this.status = status;
  }
}

function serializeExpenseCategory(category: {
  id: string;
  name: string;
  type: ExpenseCategoryType;
  description: string | null;
  isSystem: boolean;
  status: string;
  createdAt: Date;
  updatedAt: Date;
  _count?: { expenses: number };
}) {
  return {
    id: category.id,
    name: category.name,
    type: category.type,
    description: category.description,
    isSystem: category.isSystem,
    status: category.status,
    expenseCount: category._count?.expenses ?? 0,
    createdAt: category.createdAt.toISOString(),
    updatedAt: category.updatedAt.toISOString(),
  };
}

interface ExpenseWithRelations {
  id: string;
  expenseNumber: string;
  expenseDate: Date;
  amount: Prisma.Decimal;
  taxAmount: Prisma.Decimal;
  totalAmount: Prisma.Decimal;
  description: string;
  referenceNumber: string | null;
  paymentMethod: string;
  status: ExpenseStatus;
  category: { id: string; name: string; type: ExpenseCategoryType } | null;
  party: { id: string; name: string } | null;
  settlementAccount: { id: string; code: string; name: string; type: string } | null;
  journal: { id: string; journalNumber: string; status: string } | null;
  submittedBy: string | null;
  submittedAt: Date | null;
  approvedBy: string | null;
  approvedAt: Date | null;
  rejectedBy: string | null;
  rejectedAt: Date | null;
  rejectionReason: string | null;
  approvals: Array<{ id: string; level: number; approverId: string; status: ExpenseStatus; comments: string | null; createdAt: Date }> | null;
  createdAt: Date;
  updatedAt: Date;
}

function serializeExpense(expense: ExpenseWithRelations | null) {
  if (!expense) return null;
  return {
    id: expense.id,
    expenseNumber: expense.expenseNumber,
    expenseDate: expense.expenseDate.toISOString().slice(0, 10),
    amount: Number(expense.amount),
    taxAmount: Number(expense.taxAmount),
    totalAmount: Number(expense.totalAmount),
    description: expense.description,
    referenceNumber: expense.referenceNumber,
    paymentMethod: expense.paymentMethod,
    status: expense.status,
    category: expense.category ? { id: expense.category.id, name: expense.category.name, type: expense.category.type } : null,
    party: expense.party ? { id: expense.party.id, name: expense.party.name } : null,
    settlementAccount: expense.settlementAccount ? { id: expense.settlementAccount.id, code: expense.settlementAccount.code, name: expense.settlementAccount.name } : null,
    journal: expense.journal ? { id: expense.journal.id, journalNumber: expense.journal.journalNumber, status: expense.journal.status } : null,
    submittedBy: expense.submittedBy,
    submittedAt: expense.submittedAt?.toISOString() ?? null,
    approvedBy: expense.approvedBy,
    approvedAt: expense.approvedAt?.toISOString() ?? null,
    rejectedBy: expense.rejectedBy,
    rejectedAt: expense.rejectedAt?.toISOString() ?? null,
    rejectionReason: expense.rejectionReason,
    approvals: expense.approvals?.map((a) => ({
      id: a.id,
      level: a.level,
      approverId: a.approverId,
      status: a.status,
      comments: a.comments,
      createdAt: a.createdAt.toISOString(),
    })) ?? [],
    createdAt: expense.createdAt.toISOString(),
    updatedAt: expense.updatedAt.toISOString(),
  };
}

async function generateExpenseNumber(tx: Prisma.TransactionClient, orgId: string): Promise<string> {
  const count = await tx.expense.count({ where: { orgId } });
  const seq = String(count + 1).padStart(5, "0");
  const suffix = Math.random().toString(36).slice(2, 5).toUpperCase();
  return `EXP-${seq}-${suffix}`;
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
      throw new ExpenseError(
        `Required system account "${code}" is missing in Chart of Accounts.`,
        500
      );
    }
  }
  return map;
}

async function postExpenseInTx(
  tx: Prisma.TransactionClient,
  ctx: TenantContext,
  expenseId: string
) {
  const expense = await tx.expense.findFirst({
    where: { id: expenseId, orgId: ctx.orgId },
    include: {
      category: true,
      party: { select: { id: true, name: true } },
      settlementAccount: { select: { id: true, code: true, name: true, type: true } },
    },
  });

  if (!expense) throw new ExpenseError("Expense not found.", 404);
  if (expense.status !== "APPROVED") {
    throw new ExpenseError(`Only APPROVED expenses can be posted (current: ${expense.status}).`, 409);
  }

  const amount = Number(expense.amount);
  const taxAmount = Number(expense.taxAmount);
  const totalAmount = Number(expense.totalAmount);

  const accMap = await resolveSystemAccountMap(tx, ctx.orgId, [
    expense.settlementAccount.code, // settlement account (cash/bank)
    expense.category.type === "RENT" ? "5200" : "5110", // Expense account based on category
    taxAmount > 0 ? "1180" : null, // GST ITC if taxable
  ].filter(Boolean) as string[]);

  const journalLines: Array<{
    accountId: string;
    partyId?: string | null;
    description: string;
    debit: number;
    credit: number;
  }> = [];

  // DR Expense Account
  const expenseAccountCode = expense.category.type === "RENT" ? "5200" : "5110";
  journalLines.push({
    accountId: accMap.get(expenseAccountCode)!,
    partyId: expense.partyId ?? null,
    description: `${expense.category.name} - ${expense.expenseNumber} (${expense.party?.name ?? "Direct"})`,
    debit: amount,
    credit: 0,
  });

  // DR GST ITC if taxable
  if (taxAmount > 0) {
    journalLines.push({
      accountId: accMap.get("1180")!,
      description: `Input Tax Credit (GST) - ${expense.expenseNumber}`,
      debit: taxAmount,
      credit: 0,
    });
  }

  // CR Settlement Account (Cash/Bank)
  journalLines.push({
    accountId: accMap.get(expense.settlementAccount.code)!,
    partyId: expense.partyId ?? null,
    description: `${expense.paymentMethod} payment - ${expense.expenseNumber} (${expense.party?.name ?? "Direct"})`,
    debit: 0,
    credit: totalAmount,
  });

  const journal = await accountingService.createJournalInTx(tx, ctx, {
    entryDate: expense.expenseDate.toISOString().slice(0, 10),
    memo: `Expense ${expense.expenseNumber} - ${expense.category.name} (${expense.party?.name ?? "Direct"})`,
    sourceType: "EXPENSE",
    sourceId: expense.id,
    idempotencyKey: `EXP:${expense.id}`,
    postImmediately: true,
    lines: journalLines,
  });

  const posted = await tx.expense.update({
    where: { id: expense.id },
    data: {
      journalId: journal?.id ?? null,
      status: "POSTED",
    },
    include: {
      category: true,
      party: { select: { id: true, name: true } },
      settlementAccount: { select: { id: true, code: true, name: true, type: true } },
      journal: { select: { id: true, journalNumber: true, status: true } },
      approvals: { orderBy: { level: "asc" } },
    },
  });

  await tx.auditLog.create({
    data: {
      orgId: ctx.orgId,
      userId: ctx.userId,
      entityType: "Expense",
      entityId: expense.id,
      action: "POST",
      after: {
        expenseNumber: expense.expenseNumber,
        totalAmount,
        journalId: journal?.id,
      },
    },
  });

  return serializeExpense(posted);
}

export const expenseService = {
  // Categories
  async listCategories(ctx: TenantContext, query: ListExpenseCategoriesQuery) {
    assertTenantContext(ctx);
    const where: Prisma.ExpenseCategoryWhereInput = { orgId: ctx.orgId };
    if (query.status !== "all") where.status = query.status as "ACTIVE" | "INACTIVE";
    if (query.type) where.type = query.type as ExpenseCategoryType;

    const categories = await prisma.expenseCategory.findMany({
      where,
      orderBy: [{ type: "asc" }, { name: "asc" }],
      include: { _count: { select: { expenses: true } } },
    });
    return categories.map(serializeExpenseCategory);
  },

  async createCategory(ctx: TenantContext, input: CreateExpenseCategoryInput) {
    assertTenantContext(ctx);
    const existing = await prisma.expenseCategory.findFirst({
      where: { orgId: ctx.orgId, name: input.name.trim() },
    });
    if (existing) throw new ExpenseError(`Category "${input.name}" already exists.`, 409);

    const category = await prisma.expenseCategory.create({
      data: {
        orgId: ctx.orgId,
        name: input.name.trim(),
        type: input.type,
        description: input.description?.trim() ?? null,
        isSystem: false,
      },
    });
    return serializeExpenseCategory(category);
  },

  // Expenses
  async list(ctx: TenantContext, query: ListExpensesQuery) {
    assertTenantContext(ctx);
    const where: Prisma.ExpenseWhereInput = { orgId: ctx.orgId };
    if (query.status !== "all") where.status = query.status as ExpenseStatus;
    if (query.categoryId) where.categoryId = query.categoryId;
    if (query.partyId) where.partyId = query.partyId;
    if (query.fromDate || query.toDate) {
      where.expenseDate = {};
      if (query.fromDate) where.expenseDate.gte = new Date(query.fromDate);
      if (query.toDate) where.expenseDate.lte = new Date(query.toDate);
    }

    const [items, total] = await Promise.all([
      prisma.expense.findMany({
        where,
        include: {
          category: { select: { id: true, name: true, type: true } },
          party: { select: { id: true, name: true } },
          settlementAccount: { select: { id: true, code: true, name: true, type: true } },
          journal: { select: { id: true, journalNumber: true, status: true } },
          approvals: { orderBy: { level: "asc" } },
        },
        orderBy: [{ expenseDate: "desc" }, { createdAt: "desc" }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      prisma.expense.count({ where }),
    ]);

    return {
      data: items.map(serializeExpense),
      total,
      meta: { page: query.page, pageSize: query.pageSize, total },
    };
  },

  async create(ctx: TenantContext, input: CreateExpenseInput) {
    assertTenantContext(ctx);

    const expenseDate = new Date(input.expenseDate);
    if (isNaN(expenseDate.getTime())) throw new ExpenseError("Invalid expense date.", 400);

    const totalAmount = input.amount + input.taxAmount;

    return prisma.$transaction(async (tx) => {
      // Validate category
      const category = await tx.expenseCategory.findFirst({
        where: { id: input.categoryId, orgId: ctx.orgId, status: "ACTIVE" },
      });
      if (!category) throw new ExpenseError("Invalid or inactive expense category.", 400);

      // Validate party if provided
      if (input.partyId) {
        const party = await tx.party.findFirst({
          where: { id: input.partyId, orgId: ctx.orgId, status: { not: "ARCHIVED" } },
        });
        if (!party) throw new ExpenseError("Selected party not found.", 404);
      }

      // Validate settlement account
      const settlementAccount = await tx.account.findFirst({
        where: { id: input.settlementAccountId, orgId: ctx.orgId, status: "ACTIVE" },
      });
      if (!settlementAccount) throw new ExpenseError("Invalid settlement account.", 400);

      const expenseNumber = await generateExpenseNumber(tx, ctx.orgId);

      const expense = await tx.expense.create({
        data: {
          orgId: ctx.orgId,
          branchId: ctx.branchId ?? null,
          categoryId: input.categoryId,
          partyId: input.partyId ?? null,
          settlementAccountId: input.settlementAccountId,
          expenseNumber,
          expenseDate: new Date(Date.UTC(expenseDate.getUTCFullYear(), expenseDate.getUTCMonth(), expenseDate.getUTCDate())),
          amount: new Prisma.Decimal(input.amount.toFixed(4)),
          taxAmount: new Prisma.Decimal(input.taxAmount.toFixed(4)),
          totalAmount: new Prisma.Decimal(totalAmount.toFixed(4)),
          description: input.description,
          referenceNumber: input.referenceNumber?.trim() ?? null,
          paymentMethod: input.paymentMethod,
          status: input.postImmediately ? "SUBMITTED" : "DRAFT",
          submittedBy: input.postImmediately ? ctx.userId : null,
          submittedAt: input.postImmediately ? new Date() : null,
          createdBy: ctx.userId,
        },
        include: {
          category: { select: { id: true, name: true, type: true } },
          party: { select: { id: true, name: true } },
          settlementAccount: { select: { id: true, code: true, name: true, type: true } },
          journal: { select: { id: true, journalNumber: true, status: true } },
          approvals: { orderBy: { level: "asc" } },
        },
      });

      await tx.auditLog.create({
        data: {
          orgId: ctx.orgId,
          userId: ctx.userId,
          entityType: "Expense",
          entityId: expense.id,
          action: "CREATE",
          after: { expenseNumber, totalAmount, status: expense.status },
        },
      });

      if (input.postImmediately) {
        return postExpenseInTx(tx, ctx, expense.id);
      }

      return serializeExpense(expense);
    }, { maxWait: 10000, timeout: 20000 });
  },

  async submit(ctx: TenantContext, input: SubmitExpenseInput) {
    assertTenantContext(ctx);

    return prisma.$transaction(async (tx) => {
      const expense = await tx.expense.findFirst({
        where: { id: input.expenseId, orgId: ctx.orgId },
        include: { approvals: true },
      });
      if (!expense) throw new ExpenseError("Expense not found.", 404);
      if (expense.status !== "DRAFT") {
        throw new ExpenseError(`Only DRAFT expenses can be submitted (current: ${expense.status}).`, 409);
      }

      const updated = await tx.expense.update({
        where: { id: expense.id },
        data: {
          status: "SUBMITTED",
          submittedBy: ctx.userId,
          submittedAt: new Date(),
        },
        include: {
          category: { select: { id: true, name: true, type: true } },
          party: { select: { id: true, name: true } },
          settlementAccount: { select: { id: true, code: true, name: true, type: true } },
          journal: { select: { id: true, journalNumber: true, status: true } },
          approvals: { orderBy: { level: "asc" } },
        },
      });

      await tx.auditLog.create({
        data: {
          orgId: ctx.orgId,
          userId: ctx.userId,
          entityType: "Expense",
          entityId: expense.id,
          action: "SUBMIT",
          before: { status: "DRAFT" },
          after: { status: "SUBMITTED" },
        },
      });

      return serializeExpense(updated);
    });
  },

  async approve(ctx: TenantContext, input: ApproveExpenseInput) {
    assertTenantContext(ctx);

    return prisma.$transaction(async (tx) => {
      const expense = await tx.expense.findFirst({
        where: { id: input.expenseId, orgId: ctx.orgId },
        include: { approvals: { orderBy: { level: "asc" } } },
      });
      if (!expense) throw new ExpenseError("Expense not found.", 404);
      if (expense.status !== "SUBMITTED") {
        throw new ExpenseError(`Only SUBMITTED expenses can be approved (current: ${expense.status}).`, 409);
      }

      // Simple single-level approval for now
      const approval = await tx.expenseApproval.create({
        data: {
          orgId: ctx.orgId,
          expenseId: expense.id,
          level: 1,
          approverId: ctx.userId,
          status: "APPROVED",
          comments: input.comments?.trim() ?? null,
        },
      });

      const updated = await tx.expense.update({
        where: { id: expense.id },
        data: {
          status: "APPROVED",
          approvedBy: ctx.userId,
          approvedAt: new Date(),
        },
        include: {
          category: { select: { id: true, name: true, type: true } },
          party: { select: { id: true, name: true } },
          settlementAccount: { select: { id: true, code: true, name: true, type: true } },
          journal: { select: { id: true, journalNumber: true, status: true } },
          approvals: { orderBy: { level: "asc" } },
        },
      });

      await tx.auditLog.create({
        data: {
          orgId: ctx.orgId,
          userId: ctx.userId,
          entityType: "Expense",
          entityId: expense.id,
          action: "APPROVE",
          before: { status: "SUBMITTED" },
          after: { status: "APPROVED", approvalId: approval.id },
        },
      });

      return serializeExpense(updated);
    });
  },

  async reject(ctx: TenantContext, input: RejectExpenseInput) {
    assertTenantContext(ctx);

    return prisma.$transaction(async (tx) => {
      const expense = await tx.expense.findFirst({
        where: { id: input.expenseId, orgId: ctx.orgId },
      });
      if (!expense) throw new ExpenseError("Expense not found.", 404);
      if (expense.status !== "SUBMITTED") {
        throw new ExpenseError(`Only SUBMITTED expenses can be rejected (current: ${expense.status}).`, 409);
      }

      const approval = await tx.expenseApproval.create({
        data: {
          orgId: ctx.orgId,
          expenseId: expense.id,
          level: 1,
          approverId: ctx.userId,
          status: "REJECTED",
          comments: input.rejectionReason,
        },
      });

      const updated = await tx.expense.update({
        where: { id: expense.id },
        data: {
          status: "REJECTED",
          rejectedBy: ctx.userId,
          rejectedAt: new Date(),
          rejectionReason: input.rejectionReason,
        },
        include: {
          category: { select: { id: true, name: true, type: true } },
          party: { select: { id: true, name: true } },
          settlementAccount: { select: { id: true, code: true, name: true, type: true } },
          journal: { select: { id: true, journalNumber: true, status: true } },
          approvals: { orderBy: { level: "asc" } },
        },
      });

      await tx.auditLog.create({
        data: {
          orgId: ctx.orgId,
          userId: ctx.userId,
          entityType: "Expense",
          entityId: expense.id,
          action: "REJECT",
          before: { status: "SUBMITTED" },
          after: { status: "REJECTED", approvalId: approval.id, reason: input.rejectionReason },
        },
      });

      return serializeExpense(updated);
    });
  },

  async post(ctx: TenantContext, expenseId: string) {
    assertTenantContext(ctx);
    return prisma.$transaction(
      (tx) => postExpenseInTx(tx, ctx, expenseId),
      { maxWait: 10000, timeout: 20000 }
    );
  },

  async void(ctx: TenantContext, expenseId: string) {
    assertTenantContext(ctx);

    return prisma.$transaction(async (tx) => {
      const expense = await tx.expense.findFirst({
        where: { id: expenseId, orgId: ctx.orgId },
      });
      if (!expense) throw new ExpenseError("Expense not found.", 404);
      if (expense.status === "VOID") throw new ExpenseError("Expense is already voided.", 409);

      if (expense.status === "POSTED" && expense.journalId) {
        await accountingService.reverseJournalInTx(
          tx,
          ctx,
          expense.journalId,
          `Voided ${expense.expenseNumber}`
        );
      }

      const voided = await tx.expense.update({
        where: { id: expense.id },
        data: { status: "VOID" },
        include: {
          category: { select: { id: true, name: true, type: true } },
          party: { select: { id: true, name: true } },
          settlementAccount: { select: { id: true, code: true, name: true, type: true } },
          journal: { select: { id: true, journalNumber: true, status: true } },
          approvals: { orderBy: { level: "asc" } },
        },
      });

      await tx.auditLog.create({
        data: {
          orgId: ctx.orgId,
          userId: ctx.userId,
          entityType: "Expense",
          entityId: expense.id,
          action: "REVERSE",
          before: { status: expense.status },
          after: { status: "VOID" },
        },
      });

      return serializeExpense(voided);
    });
  },
};