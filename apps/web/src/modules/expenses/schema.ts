import { z } from "zod";

export const expenseCategoryTypeValues = [
  "TRAVEL",
  "MEALS",
  "OFFICE_SUPPLIES",
  "UTILITIES",
  "RENT",
  "MARKETING",
  "PROFESSIONAL_SERVICES",
  "SOFTWARE",
  "EQUIPMENT",
  "MAINTENANCE",
  "INSURANCE",
  "TAXES",
  "OTHER",
] as const;

export const expenseStatusValues = [
  "DRAFT",
  "SUBMITTED",
  "APPROVED",
  "REJECTED",
  "POSTED",
  "VOID",
] as const;

export const createExpenseCategorySchema = z.object({
  name: z.string().min(1, "Category name is required").max(100).trim(),
  type: z.enum(expenseCategoryTypeValues),
  description: z.string().max(300).trim().optional().nullable(),
});

export const createExpenseSchema = z.object({
  categoryId: z.string().uuid("Select an expense category"),
  partyId: z.string().uuid().optional().nullable(),
  settlementAccountId: z.string().uuid("Select a settlement account"),
  expenseDate: z.string().min(1, "Expense date is required"),
  amount: z.coerce.number().positive("Amount must be greater than 0"),
  taxAmount: z.coerce.number().min(0).optional().default(0),
  description: z.string().min(1, "Description is required").max(500).trim(),
  referenceNumber: z.string().max(80).trim().optional().nullable(),
  paymentMethod: z.enum(["CASH", "BANK_TRANSFER", "UPI", "CHEQUE", "DEMAND_DRAFT", "PAYMENT_LINK"]).optional().default("CASH"),
  postImmediately: z.boolean().optional().default(false),
});

export const submitExpenseSchema = z.object({
  expenseId: z.string().uuid(),
});

export const approveExpenseSchema = z.object({
  expenseId: z.string().uuid(),
  comments: z.string().max(500).trim().optional().nullable(),
});

export const rejectExpenseSchema = z.object({
  expenseId: z.string().uuid(),
  rejectionReason: z.string().min(1, "Rejection reason is required").max(500).trim(),
});

export const listExpensesQuerySchema = z.object({
  status: z.enum(["all", ...expenseStatusValues]).optional().default("all"),
  categoryId: z.string().uuid().optional(),
  partyId: z.string().uuid().optional(),
  fromDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  toDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).optional().default(30),
});

export const listExpenseCategoriesQuerySchema = z.object({
  status: z.enum(["all", "ACTIVE", "INACTIVE"]).optional().default("all"),
  type: z.enum(expenseCategoryTypeValues).optional(),
});

export type CreateExpenseCategoryInput = z.infer<typeof createExpenseCategorySchema>;
export type CreateExpenseInput = z.infer<typeof createExpenseSchema>;
export type SubmitExpenseInput = z.infer<typeof submitExpenseSchema>;
export type ApproveExpenseInput = z.infer<typeof approveExpenseSchema>;
export type RejectExpenseInput = z.infer<typeof rejectExpenseSchema>;
export type ListExpensesQuery = z.infer<typeof listExpensesQuerySchema>;
export type ListExpenseCategoriesQuery = z.infer<typeof listExpenseCategoriesQuerySchema>;