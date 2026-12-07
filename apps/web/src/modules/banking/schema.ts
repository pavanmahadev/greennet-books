import { z } from "zod";

export const bankAccountTypeValues = [
  "CHECKING",
  "SAVINGS",
  "CURRENT",
  "OVERDRAFT",
  "FIXED_DEPOSIT",
  "RECURRING_DEPOSIT",
  "CASH",
] as const;

export const bankTransactionTypeValues = [
  "DEPOSIT",
  "WITHDRAWAL",
  "TRANSFER_IN",
  "TRANSFER_OUT",
  "INTEREST",
  "FEE",
  "TAX",
  "ADJUSTMENT",
] as const;

export const reconciliationStatusValues = [
  "UNRECONCILED",
  "RECONCILED",
  "DISPUTED",
] as const;

export const transferStatusValues = [
  "PENDING",
  "COMPLETED",
  "FAILED",
  "CANCELLED",
] as const;

export const createBankAccountSchema = z.object({
  name: z.string().min(1, "Account name is required").max(120).trim(),
  code: z.string().min(1, "Account code is required").max(30).trim().toUpperCase(),
  type: z.enum(bankAccountTypeValues),
  bankName: z.string().max(120).trim().optional().nullable(),
  branchName: z.string().max(120).trim().optional().nullable(),
  accountNumber: z.string().max(40).trim().optional().nullable(),
  ifscCode: z.string().max(20).trim().optional().nullable(),
  micrCode: z.string().max(20).trim().optional().nullable(),
  currency: z.string().length(3).optional().default("INR"),
  openingBalance: z.coerce.number().min(0).optional().default(0),
  settlementAccountId: z.string().uuid("Select a settlement account"),
  isDefault: z.boolean().optional().default(false),
});

export const createBankTransactionSchema = z.object({
  bankAccountId: z.string().uuid("Select a bank account"),
  type: z.enum(bankTransactionTypeValues),
  transactionDate: z.string().min(1, "Transaction date is required"),
  valueDate: z.string().optional().nullable(),
  amount: z.coerce.number().positive("Amount must be greater than 0"),
  description: z.string().min(1, "Description is required").max(500).trim(),
  referenceNumber: z.string().max(80).trim().optional().nullable(),
  chequeNumber: z.string().max(30).trim().optional().nullable(),
  partyId: z.string().uuid().optional().nullable(),
});

export const createBankReconciliationSchema = z.object({
  bankAccountId: z.string().uuid("Select a bank account"),
  periodStart: z.string().min(1, "Period start date is required"),
  periodEnd: z.string().min(1, "Period end date is required"),
  statementBalance: z.coerce.number(),
  notes: z.string().max(1000).trim().optional().nullable(),
});

export const createBankTransferSchema = z.object({
  fromBankAccountId: z.string().uuid("Select source bank account"),
  toBankAccountId: z.string().uuid("Select destination bank account"),
  transferDate: z.string().min(1, "Transfer date is required"),
  amount: z.coerce.number().positive("Amount must be greater than 0"),
  feeAmount: z.coerce.number().min(0).optional().default(0),
  description: z.string().min(1, "Description is required").max(500).trim(),
  referenceNumber: z.string().max(80).trim().optional().nullable(),
});

export const listBankAccountsQuerySchema = z.object({
  type: z.enum(bankAccountTypeValues).optional(),
  status: z.enum(["all", "ACTIVE", "INACTIVE"]).optional().default("all"),
});

export const listBankTransactionsQuerySchema = z.object({
  bankAccountId: z.string().uuid().optional(),
  type: z.enum(bankTransactionTypeValues).optional(),
  reconciliationStatus: z.enum(reconciliationStatusValues).optional(),
  status: z.enum(["all", "POSTED", "VOID"]).optional().default("all"),
  fromDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  toDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).optional().default(30),
});

export const listBankReconciliationsQuerySchema = z.object({
  bankAccountId: z.string().uuid().optional(),
  status: z.enum(["all", ...reconciliationStatusValues]).optional().default("all"),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).optional().default(20),
});

export const listBankTransfersQuerySchema = z.object({
  fromBankAccountId: z.string().uuid().optional(),
  toBankAccountId: z.string().uuid().optional(),
  status: z.enum(["all", ...transferStatusValues]).optional().default("all"),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).optional().default(20),
});

export type CreateBankAccountInput = z.infer<typeof createBankAccountSchema>;
export type CreateBankTransactionInput = z.infer<typeof createBankTransactionSchema>;
export type CreateBankReconciliationInput = z.infer<typeof createBankReconciliationSchema>;
export type CreateBankTransferInput = z.infer<typeof createBankTransferSchema>;
export type ListBankAccountsQuery = z.infer<typeof listBankAccountsQuerySchema>;
export type ListBankTransactionsQuery = z.infer<typeof listBankTransactionsQuerySchema>;
export type ListBankReconciliationsQuery = z.infer<typeof listBankReconciliationsQuerySchema>;
export type ListBankTransfersQuery = z.infer<typeof listBankTransfersQuerySchema>;