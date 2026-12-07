import { z } from "zod";

export const apmcMarketTypeValues = [
  "WHOLESALE",
  "RETAIL",
  "MINIMUM_SUPPORT_PRICE",
] as const;

export const produceQualityGradeValues = ["A", "B", "C", "REJECTED"] as const;

export const settlementTypeValues = ["ADVANCE", "FINAL", "PARTIAL"] as const;

export const farmerOneSettlementStatusValues = [
  "DRAFT",
  "POSTED",
  "PARTIAL",
  "PAID",
  "VOID",
] as const;

export const advancePurposeValues = [
  "SEEDS",
  "FERTILIZER",
  "EQUIPMENT",
  "PERSONAL",
  "OTHER",
] as const;

export const createAPMCMarketSchema = z.object({
  name: z.string().min(1, "Market name is required").max(120).trim(),
  code: z.string().min(1, "Market code is required").max(30).trim().toUpperCase(),
  address: z.string().max(500).trim().optional().nullable(),
  stateName: z.string().max(80).trim().optional().nullable(),
  stateCode: z.string().max(4).trim().optional().nullable(),
  licenseNumber: z.string().max(50).trim().optional().nullable(),
  contactPerson: z.string().max(100).trim().optional().nullable(),
  contactPhone: z.string().max(20).trim().optional().nullable(),
  commissionRate: z.coerce.number().min(0).max(100).optional().default(0),
  isActive: z.boolean().optional().default(true),
});

export const createQualityGradeSchema = z.object({
  code: z.string().min(1, "Grade code is required").max(20).trim().toUpperCase(),
  name: z.string().min(1, "Grade name is required").max(60).trim(),
  description: z.string().max(300).trim().optional().nullable(),
  priceAdjustment: z.coerce.number().min(-100).max(100).optional().default(0),
  sortOrder: z.coerce.number().int().min(0).optional().default(0),
  isActive: z.boolean().optional().default(true),
});

export const createMarketRateSchema = z.object({
  marketId: z.string().uuid("Select a market"),
  productId: z.string().uuid("Select a product"),
  qualityGradeId: z.string().uuid("Select a quality grade"),
  rateType: z.enum(apmcMarketTypeValues),
  ratePerUnit: z.coerce.number().positive("Rate must be greater than 0"),
  unitId: z.string().uuid("Select a unit"),
  effectiveDate: z.string().min(1, "Effective date is required"),
  expiryDate: z.string().optional().nullable(),
  source: z.string().max(100).trim().optional().nullable(),
  isActive: z.boolean().optional().default(true),
});

export const createFarmerProduceSchema = z.object({
  farmerId: z.string().uuid("Select a farmer"),
  marketId: z.string().uuid().optional().nullable(),
  productId: z.string().uuid("Select a product"),
  qualityGradeId: z.string().uuid("Select a quality grade"),
  unitId: z.string().uuid("Select a unit"),
  quantity: z.coerce.number().positive("Quantity must be greater than 0"),
  grossWeight: z.coerce.number().min(0).optional().default(0),
  tareWeight: z.coerce.number().min(0).optional().default(0),
  netWeight: z.coerce.number().min(0).optional().default(0),
  moistureContent: z.coerce.number().min(0).max(100).optional().nullable(),
  arrivalDate: z.string().min(1, "Arrival date is required"),
  lotNumber: z.string().min(1, "Lot number is required").max(40).trim(),
  vehicleNumber: z.string().max(20).trim().optional().nullable(),
  receivedBy: z.string().uuid().optional().nullable(),
  notes: z.string().max(500).trim().optional().nullable(),
});

export const createFarmerSettlementSchema = z.object({
  farmerId: z.string().uuid("Select a farmer"),
  marketId: z.string().uuid().optional().nullable(),
  produceId: z.string().uuid().optional().nullable(),
  settlementType: z.enum(settlementTypeValues),
  settlementDate: z.string().min(1, "Settlement date is required"),
  grossAmount: z.coerce.number().positive("Gross amount must be greater than 0"),
  commissionRate: z.coerce.number().min(0).max(100).optional().default(0),
  deductions: z.coerce.number().min(0).optional().default(0),
  deductionDetails: z.record(z.string(), z.unknown()).optional().nullable(),
  paymentMethod: z.enum(["CASH", "BANK_TRANSFER", "UPI", "CHEQUE", "DEMAND_DRAFT", "PAYMENT_LINK"]).optional().default("CASH"),
  bankAccountId: z.string().uuid().optional().nullable(),
  referenceNumber: z.string().max(80).trim().optional().nullable(),
  chequeNumber: z.string().max(30).trim().optional().nullable(),
  notes: z.string().max(1000).trim().optional().nullable(),
  postImmediately: z.boolean().optional().default(false),
});

export const createFarmerAdvanceSchema = z.object({
  farmerId: z.string().uuid("Select a farmer"),
  settlementId: z.string().uuid().optional().nullable(),
  advanceDate: z.string().min(1, "Advance date is required"),
  amount: z.coerce.number().positive("Amount must be greater than 0"),
  purpose: z.enum(advancePurposeValues),
  paymentMethod: z.enum(["CASH", "BANK_TRANSFER", "UPI", "CHEQUE", "DEMAND_DRAFT", "PAYMENT_LINK"]).optional().default("CASH"),
  bankAccountId: z.string().uuid().optional().nullable(),
  referenceNumber: z.string().max(80).trim().optional().nullable(),
  chequeNumber: z.string().max(30).trim().optional().nullable(),
  notes: z.string().max(1000).trim().optional().nullable(),
  postImmediately: z.boolean().optional().default(false),
});

export const listAPMCMarketsQuerySchema = z.object({
  isActive: z.enum(["all", "true", "false"]).optional().default("all"),
});

export const listQualityGradesQuerySchema = z.object({
  isActive: z.enum(["all", "true", "false"]).optional().default("all"),
});

export const listMarketRatesQuerySchema = z.object({
  marketId: z.string().uuid().optional(),
  productId: z.string().uuid().optional(),
  qualityGradeId: z.string().uuid().optional(),
  rateType: z.enum(apmcMarketTypeValues).optional(),
  isActive: z.enum(["all", "true", "false"]).optional().default("all"),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).optional().default(30),
});

export const listFarmerProduceQuerySchema = z.object({
  farmerId: z.string().uuid().optional(),
  marketId: z.string().uuid().optional(),
  productId: z.string().uuid().optional(),
  qualityGradeId: z.string().uuid().optional(),
  fromDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  toDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).optional().default(30),
});

export const listFarmerSettlementsQuerySchema = z.object({
  farmerId: z.string().uuid().optional(),
  marketId: z.string().uuid().optional(),
  settlementType: z.enum(settlementTypeValues).optional(),
  status: z.enum(["all", ...farmerOneSettlementStatusValues]).optional().default("all"),
  fromDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  toDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).optional().default(30),
});

export const listFarmerAdvancesQuerySchema = z.object({
  farmerId: z.string().uuid().optional(),
  status: z.enum(["all", "POSTED", "VOID"]).optional().default("all"),
  fromDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  toDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  page: z.coerce.number().int().min(1).optional().default(1),
  pageSize: z.coerce.number().int().min(1).max(100).optional().default(30),
});

export type CreateAPMCMarketInput = z.infer<typeof createAPMCMarketSchema>;
export type CreateQualityGradeInput = z.infer<typeof createQualityGradeSchema>;
export type CreateMarketRateInput = z.infer<typeof createMarketRateSchema>;
export type CreateFarmerProduceInput = z.infer<typeof createFarmerProduceSchema>;
export type CreateFarmerSettlementInput = z.infer<typeof createFarmerSettlementSchema>;
export type CreateFarmerAdvanceInput = z.infer<typeof createFarmerAdvanceSchema>;
export type ListAPMCMarketsQuery = z.infer<typeof listAPMCMarketsQuerySchema>;
export type ListQualityGradesQuery = z.infer<typeof listQualityGradesQuerySchema>;
export type ListMarketRatesQuery = z.infer<typeof listMarketRatesQuerySchema>;
export type ListFarmerProduceQuery = z.infer<typeof listFarmerProduceQuerySchema>;
export type ListFarmerSettlementsQuery = z.infer<typeof listFarmerSettlementsQuerySchema>;
export type ListFarmerAdvancesQuery = z.infer<typeof listFarmerAdvancesQuerySchema>;