import { Prisma, type FarmerOneSettlementStatus } from "@prisma/client";
import { assertTenantContext, prisma, type TenantContext } from "@/shared/database";
import { toScaledBigInt, formatScaledDecimal, ZERO_MONEY } from "@/modules/accounting/money";
import { accountingService } from "@/modules/accounting/service";
import type {
  CreateAPMCMarketInput,
  CreateQualityGradeInput,
  CreateMarketRateInput,
  CreateFarmerProduceInput,
  CreateFarmerSettlementInput,
  CreateFarmerAdvanceInput,
  ListAPMCMarketsQuery,
  ListQualityGradesQuery,
  ListMarketRatesQuery,
  ListFarmerProduceQuery,
  ListFarmerSettlementsQuery,
  ListFarmerAdvancesQuery,
} from "./schema";

export class FarmerOneError extends Error {
  readonly status: number;

  constructor(message: string, status: number = 400) {
    super(message);
    this.name = "FarmerOneError";
    this.status = status;
  }
}

function parseUtcDate(dateStr: string): Date {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) {
    throw new FarmerOneError("Invalid date.", 400);
  }
  return new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
}

async function generateMarketCode(tx: Prisma.TransactionClient, orgId: string): Promise<string> {
  const count = await tx.aPMCMarket.count({ where: { orgId } });
  return `MKT${String(count + 1).padStart(4, "0")}`;
}

async function generateQualityGradeCode(tx: Prisma.TransactionClient, orgId: string): Promise<string> {
  const count = await tx.qualityGrade.count({ where: { orgId } });
  return `GRD${String(count + 1).padStart(3, "0")}`;
}

async function generateMarketRateNumber(tx: Prisma.TransactionClient, orgId: string): Promise<string> {
  const count = await tx.marketRate.count({ where: { orgId } });
  const seq = String(count + 1).padStart(6, "0");
  const suffix = Math.random().toString(36).slice(2, 5).toUpperCase();
  return `MRT-${seq}-${suffix}`;
}

async function generateProduceNumber(tx: Prisma.TransactionClient, orgId: string): Promise<string> {
  const count = await tx.farmerProduce.count({ where: { orgId } });
  const seq = String(count + 1).padStart(6, "0");
  const suffix = Math.random().toString(36).slice(2, 5).toUpperCase();
  return `FP-${seq}-${suffix}`;
}

async function generateSettlementNumber(tx: Prisma.TransactionClient, orgId: string): Promise<string> {
  const count = await tx.farmerSettlement.count({ where: { orgId } });
  const seq = String(count + 1).padStart(5, "0");
  const suffix = Math.random().toString(36).slice(2, 5).toUpperCase();
  return `FST-${seq}-${suffix}`;
}

async function generateAdvanceNumber(tx: Prisma.TransactionClient, orgId: string): Promise<string> {
  const count = await tx.farmerAdvance.count({ where: { orgId } });
  const seq = String(count + 1).padStart(5, "0");
  const suffix = Math.random().toString(36).slice(2, 5).toUpperCase();
  return `FAD-${seq}-${suffix}`;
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
      throw new FarmerOneError(
        `Required system account "${code}" is missing in Chart of Accounts.`,
        500
      );
    }
  }
  return map;
}

function serializeAPMCMarket(market: any) {
  return {
    id: market.id,
    code: market.code,
    name: market.name,
    address: market.address,
    stateName: market.stateName,
    stateCode: market.stateCode,
    licenseNumber: market.licenseNumber,
    contactPerson: market.contactPerson,
    contactPhone: market.contactPhone,
    commissionRate: Number(market.commissionRate),
    isActive: market.isActive,
    marketRateCount: market._count?.marketRates ?? 0,
    produceCount: market._count?.produce ?? 0,
    settlementCount: market._count?.settlements ?? 0,
    createdAt: market.createdAt.toISOString(),
    updatedAt: market.updatedAt.toISOString(),
  };
}

function serializeQualityGrade(grade: any) {
  return {
    id: grade.id,
    code: grade.code,
    name: grade.name,
    description: grade.description,
    priceAdjustment: Number(grade.priceAdjustment),
    sortOrder: grade.sortOrder,
    isActive: grade.isActive,
    marketRateCount: grade._count?.marketRates ?? 0,
    produceCount: grade._count?.produce ?? 0,
    createdAt: grade.createdAt.toISOString(),
    updatedAt: grade.updatedAt.toISOString(),
  };
}

function serializeMarketRate(rate: any) {
  return {
    id: rate.id,
    rateNumber: rate.rateNumber,
    rateType: rate.rateType,
    ratePerUnit: Number(rate.ratePerUnit),
    effectiveDate: rate.effectiveDate.toISOString().slice(0, 10),
    expiryDate: rate.expiryDate?.toISOString().slice(0, 10) ?? null,
    source: rate.source,
    isActive: rate.isActive,
    market: rate.market,
    product: rate.product,
    qualityGrade: rate.qualityGrade,
    unit: rate.unit,
    createdAt: rate.createdAt.toISOString(),
    updatedAt: rate.updatedAt.toISOString(),
  };
}

function serializeFarmerProduce(produce: any) {
  return {
    id: produce.id,
    produceNumber: produce.produceNumber,
    arrivalDate: produce.arrivalDate.toISOString().slice(0, 10),
    lotNumber: produce.lotNumber,
    vehicleNumber: produce.vehicleNumber,
    quantity: Number(produce.quantity),
    grossWeight: Number(produce.grossWeight),
    tareWeight: Number(produce.tareWeight),
    netWeight: Number(produce.netWeight),
    moistureContent: produce.moistureContent ? Number(produce.moistureContent) : null,
    status: produce.status,
    farmer: produce.farmer,
    market: produce.market,
    product: produce.product,
    qualityGrade: produce.qualityGrade,
    unit: produce.unit,
    createdAt: produce.createdAt.toISOString(),
    updatedAt: produce.updatedAt.toISOString(),
  };
}

function serializeFarmerSettlement(settlement: any) {
  return {
    id: settlement.id,
    settlementNumber: settlement.settlementNumber,
    settlementDate: settlement.settlementDate.toISOString().slice(0, 10),
    settlementType: settlement.settlementType,
    grossAmount: Number(settlement.grossAmount),
    commissionAmount: Number(settlement.commissionAmount),
    commissionRate: Number(settlement.commissionRate),
    deductions: Number(settlement.deductions),
    netAmount: Number(settlement.netAmount),
    amountPaid: Number(settlement.amountPaid),
    balanceDue: Number(settlement.balanceDue),
    status: settlement.status,
    paymentMethod: settlement.paymentMethod,
    farmer: settlement.farmer,
    market: settlement.market,
    produce: settlement.produce,
    journal: settlement.journal,
    payments: settlement.payments?.map((p: any) => ({
      id: p.id,
      paymentNumber: p.paymentNumber,
      amount: Number(p.amount),
      status: p.status,
    })) ?? [],
    createdAt: settlement.createdAt.toISOString(),
    updatedAt: settlement.updatedAt.toISOString(),
  };
}

function serializeFarmerAdvance(advance: any) {
  return {
    id: advance.id,
    advanceNumber: advance.advanceNumber,
    advanceDate: advance.advanceDate.toISOString().slice(0, 10),
    amount: Number(advance.amount),
    purpose: advance.purpose,
    amountAdjusted: Number(advance.amountAdjusted),
    balanceOutstanding: Number(advance.balanceOutstanding),
    status: advance.status,
    paymentMethod: advance.paymentMethod,
    farmer: advance.farmer,
    settlement: advance.settlement,
    journal: advance.journal,
    createdAt: advance.createdAt.toISOString(),
    updatedAt: advance.updatedAt.toISOString(),
  };
}

export const farmerOneService = {
  // APMC Markets
  async listMarkets(ctx: TenantContext, query: { isActive?: "all" | "true" | "false" }) {
    assertTenantContext(ctx);
    const where: any = { orgId: ctx.orgId };
    if (query.isActive !== "all" && query.isActive !== undefined) where.isActive = query.isActive === "true";

    const markets = await prisma.aPMCMarket.findMany({
      where,
      orderBy: [{ isActive: "desc" }, { code: "asc" }],
      include: {
        _count: { select: { marketRates: true, produce: true, settlements: true } },
      },
    });
    return markets.map((m: any) => serializeAPMCMarket(m));
  },

  async getMarket(ctx: TenantContext, id: string) {
    assertTenantContext(ctx);
    const market = await prisma.aPMCMarket.findFirst({ where: { id, orgId: ctx.orgId } });
    if (!market) throw new FarmerOneError("Market not found.", 404);
    return serializeAPMCMarket(market);
  },

  async createMarket(ctx: TenantContext, input: any) {
    assertTenantContext(ctx);
    return prisma.$transaction(async (tx) => {
      const existing = await tx.aPMCMarket.findFirst({ where: { orgId: ctx.orgId, code: input.code.toUpperCase() } });
      if (existing) throw new FarmerOneError(`Market code "${input.code}" already exists.`, 409);

      const code = await generateMarketCode(tx, ctx.orgId);
      const market = await tx.aPMCMarket.create({
        data: {
          orgId: ctx.orgId,
          code,
          name: input.name.trim(),
          address: input.address?.trim() ?? null,
          stateName: input.stateName?.trim() ?? null,
          stateCode: input.stateCode?.trim() ?? null,
          licenseNumber: input.licenseNumber?.trim() ?? null,
          contactPerson: input.contactPerson?.trim() ?? null,
          contactPhone: input.contactPhone?.trim() ?? null,
          commissionRate: new Prisma.Decimal(input.commissionRate.toFixed(2)),
          isActive: input.isActive ?? true,
        },
      });
      return serializeAPMCMarket(market);
    });
  },

  // Quality Grades
  async listQualityGrades(ctx: TenantContext, query: { isActive?: "all" | "true" | "false" }) {
    assertTenantContext(ctx);
    const where: any = { orgId: ctx.orgId };
    if (query.isActive !== "all" && query.isActive !== undefined) where.isActive = query.isActive === "true";

    const grades = await prisma.qualityGrade.findMany({
      where,
      orderBy: [{ sortOrder: "asc" }, { code: "asc" }],
      include: { _count: { select: { marketRates: true, produce: true } } },
    });
    return grades.map((g: any) => serializeQualityGrade(g));
  },

  async createQualityGrade(ctx: TenantContext, input: any) {
    assertTenantContext(ctx);
    return prisma.$transaction(async (tx) => {
      const existing = await tx.qualityGrade.findFirst({ where: { orgId: ctx.orgId, code: input.code.toUpperCase() } });
      if (existing) throw new FarmerOneError(`Grade code "${input.code}" already exists.`, 409);

      const code = await generateQualityGradeCode(tx, ctx.orgId);
      const grade = await tx.qualityGrade.create({
        data: {
          orgId: ctx.orgId,
          code,
          name: input.name.trim(),
          description: input.description?.trim() ?? null,
          priceAdjustment: new Prisma.Decimal(input.priceAdjustment.toFixed(2)),
          sortOrder: input.sortOrder ?? 0,
          isActive: input.isActive ?? true,
        },
      });
      return serializeQualityGrade(grade);
    });
  },

  // Market Rates
  async listMarketRates(ctx: TenantContext, query: any) {
    assertTenantContext(ctx);
    const where: any = { orgId: ctx.orgId };
    if (query.marketId) where.marketId = query.marketId;
    if (query.productId) where.productId = query.productId;
    if (query.qualityGradeId) where.qualityGradeId = query.qualityGradeId;
    if (query.rateType) where.rateType = query.rateType;
    if (query.isActive !== "all" && query.isActive !== undefined) where.isActive = query.isActive === "true";

    const [items, total] = await Promise.all([
      prisma.marketRate.findMany({
        where,
        include: {
          market: { select: { id: true, code: true, name: true } },
          product: { select: { id: true, name: true, localName: true } },
          qualityGrade: { select: { id: true, code: true, name: true } },
          unit: { select: { id: true, abbreviation: true } },
        },
        orderBy: [{ effectiveDate: "desc" }, { createdAt: "desc" }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      prisma.marketRate.count({ where }),
    ]);

    return { data: items.map((r: any) => serializeMarketRate(r)), total, meta: { page: query.page, pageSize: query.pageSize, total } };
  },

  async createMarketRate(ctx: TenantContext, input: any) {
    assertTenantContext(ctx);
    return prisma.$transaction(async (tx) => {
      const [market, product, grade, unit] = await Promise.all([
        tx.aPMCMarket.findFirst({ where: { id: input.marketId, orgId: ctx.orgId } }),
        tx.product.findFirst({ where: { id: input.productId, orgId: ctx.orgId } }),
        tx.qualityGrade.findFirst({ where: { id: input.qualityGradeId, orgId: ctx.orgId } }),
        tx.unit.findFirst({ where: { id: input.unitId, orgId: ctx.orgId } }),
      ]);
      if (!market) throw new FarmerOneError("Market not found.", 404);
      if (!product) throw new FarmerOneError("Product not found.", 404);
      if (!grade) throw new FarmerOneError("Quality grade not found.", 404);
      if (!unit) throw new FarmerOneError("Unit not found.", 404);

      const rateNumber = await generateMarketRateNumber(tx, ctx.orgId);
      const rate = await tx.marketRate.create({
        data: {
          orgId: ctx.orgId,
          rateNumber,
          marketId: input.marketId,
          productId: input.productId,
          qualityGradeId: input.qualityGradeId,
          rateType: input.rateType,
          ratePerUnit: new Prisma.Decimal(input.ratePerUnit.toFixed(4)),
          unitId: input.unitId,
          effectiveDate: parseUtcDate(input.effectiveDate),
          expiryDate: input.expiryDate ? parseUtcDate(input.expiryDate) : null,
          source: input.source?.trim() ?? null,
          isActive: input.isActive ?? true,
        } as any,
        include: {
          market: { select: { id: true, code: true, name: true } },
          product: { select: { id: true, name: true, localName: true } },
          qualityGrade: { select: { id: true, code: true, name: true } },
          unit: { select: { id: true, abbreviation: true } },
        },
      });
      return serializeMarketRate(rate);
    });
  },

  // Farmer Produce
  async listProduce(ctx: TenantContext, query: any) {
    assertTenantContext(ctx);
    const where: any = { orgId: ctx.orgId };
    if (query.farmerId) where.farmerId = query.farmerId;
    if (query.marketId) where.marketId = query.marketId;
    if (query.productId) where.productId = query.productId;
    if (query.qualityGradeId) where.qualityGradeId = query.qualityGradeId;
    if (query.fromDate || query.toDate) {
      where.arrivalDate = {};
      if (query.fromDate) where.arrivalDate.gte = parseUtcDate(query.fromDate);
      if (query.toDate) where.arrivalDate.lte = parseUtcDate(query.toDate);
    }

    const [items, total] = await Promise.all([
      prisma.farmerProduce.findMany({
        where,
        include: {
          farmer: { select: { id: true, name: true } },
          market: { select: { id: true, code: true, name: true } },
          product: { select: { id: true, name: true, localName: true } },
          qualityGrade: { select: { id: true, code: true, name: true } },
          unit: { select: { id: true, abbreviation: true } },
        },
        orderBy: [{ arrivalDate: "desc" }, { createdAt: "desc" }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      prisma.farmerProduce.count({ where }),
    ]);

    return { data: items.map((p: any) => serializeFarmerProduce(p)), total, meta: { page: query.page, pageSize: query.pageSize, total } };
  },

  async createProduce(ctx: TenantContext, input: any) {
    assertTenantContext(ctx);
    const arrivalDate = parseUtcDate(input.arrivalDate);

    return prisma.$transaction(async (tx) => {
      const [farmer, market, product, grade, unit] = await Promise.all([
        tx.party.findFirst({ where: { id: input.farmerId, orgId: ctx.orgId, roles: { some: { role: "FARMER" } } } }),
        input.marketId ? tx.aPMCMarket.findFirst({ where: { id: input.marketId, orgId: ctx.orgId } }) : Promise.resolve(null),
        tx.product.findFirst({ where: { id: input.productId, orgId: ctx.orgId } }),
        tx.qualityGrade.findFirst({ where: { id: input.qualityGradeId, orgId: ctx.orgId } }),
        tx.unit.findFirst({ where: { id: input.unitId, orgId: ctx.orgId } }),
      ]);
      if (!farmer) throw new FarmerOneError("Farmer not found or not a farmer.", 404);
      if (input.marketId && !market) throw new FarmerOneError("Market not found.", 404);
      if (!product) throw new FarmerOneError("Product not found.", 404);
      if (!grade) throw new FarmerOneError("Quality grade not found.", 404);
      if (!unit) throw new FarmerOneError("Unit not found.", 404);

      const grossWeight = input.grossWeight ?? 0;
      const tareWeight = input.tareWeight ?? 0;
      const netWeight = input.netWeight ?? Math.max(0, grossWeight - tareWeight);

      const produceNumber = await generateProduceNumber(tx, ctx.orgId);
      const produce = await tx.farmerProduce.create({
        data: {
          orgId: ctx.orgId,
          branchId: ctx.branchId ?? null,
          produceNumber,
          farmerId: input.farmerId,
          marketId: input.marketId ?? null,
          productId: input.productId,
          qualityGradeId: input.qualityGradeId,
          unitId: input.unitId,
          quantity: new Prisma.Decimal(input.quantity.toFixed(4)),
          grossWeight: new Prisma.Decimal(input.grossWeight.toFixed(4)),
          tareWeight: new Prisma.Decimal(input.tareWeight.toFixed(4)),
          netWeight: new Prisma.Decimal(netWeight.toFixed(4)),
          moistureContent: input.moistureContent ? new Prisma.Decimal(input.moistureContent.toFixed(2)) : null,
          arrivalDate: new Date(Date.UTC(arrivalDate.getUTCFullYear(), arrivalDate.getUTCMonth(), arrivalDate.getUTCDate())),
          lotNumber: input.lotNumber.trim(),
          vehicleNumber: input.vehicleNumber?.trim() ?? null,
          receivedBy: input.receivedBy ?? null,
          notes: input.notes?.trim() ?? null,
          status: "ACTIVE",
        } as any,
        include: {
          farmer: { select: { id: true, name: true } },
          market: { select: { id: true, code: true, name: true } },
          product: { select: { id: true, name: true, localName: true } },
          qualityGrade: { select: { id: true, code: true, name: true } },
          unit: { select: { id: true, abbreviation: true } },
        },
      });
      return serializeFarmerProduce(produce);
    });
  },

  // Farmer Settlements
  async listSettlements(ctx: TenantContext, query: any) {
    assertTenantContext(ctx);
    const where: any = { orgId: ctx.orgId };
    if (query.farmerId) where.farmerId = query.farmerId;
    if (query.marketId) where.marketId = query.marketId;
    if (query.settlementType) where.settlementType = query.settlementType;
    if (query.status !== "all" && query.status !== undefined) where.status = query.status;
    if (query.fromDate || query.toDate) {
      where.settlementDate = {};
      if (query.fromDate) where.settlementDate.gte = parseUtcDate(query.fromDate);
      if (query.toDate) where.settlementDate.lte = parseUtcDate(query.toDate);
    }

    const [items, total] = await Promise.all([
      prisma.farmerSettlement.findMany({
        where,
        include: {
          farmer: { select: { id: true, name: true } },
          market: { select: { id: true, code: true, name: true } },
          produce: { select: { id: true, lotNumber: true } },
          journal: { select: { id: true, journalNumber: true, status: true } },
          payments: { select: { id: true, paymentNumber: true, amount: true, status: true } },
        },
        orderBy: [{ settlementDate: "desc" }, { createdAt: "desc" }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      prisma.farmerSettlement.count({ where }),
    ]);

    return { data: items.map((s: any) => serializeFarmerSettlement(s)), total, meta: { page: query.page, pageSize: query.pageSize, total } };
  },

  async createSettlement(ctx: TenantContext, input: any) {
    assertTenantContext(ctx);
    const settlementDate = parseUtcDate(input.settlementDate);

    return prisma.$transaction(async (tx) => {
      const [farmer, market, produce] = await Promise.all([
        tx.party.findFirst({ where: { id: input.farmerId, orgId: ctx.orgId, roles: { some: { role: "FARMER" } } } }),
        input.marketId ? tx.aPMCMarket.findFirst({ where: { id: input.marketId, orgId: ctx.orgId } }) : Promise.resolve(null),
        input.produceId ? tx.farmerProduce.findFirst({ where: { id: input.produceId, orgId: ctx.orgId } }) : Promise.resolve(null),
      ]);
      if (!farmer) throw new FarmerOneError("Farmer not found or not a farmer.", 404);
      if (input.marketId && !market) throw new FarmerOneError("Market not found.", 404);
      if (input.produceId && !produce) throw new FarmerOneError("Produce not found.", 404);

      const grossAmount = input.grossAmount;
      const commissionAmount = (grossAmount * input.commissionRate) / 100;
      const netAmount = grossAmount - commissionAmount - input.deductions;

      const settlementNumber = await generateSettlementNumber(tx, ctx.orgId);
      const settlement = await tx.farmerSettlement.create({
        data: {
          orgId: ctx.orgId,
          branchId: ctx.branchId ?? null,
          farmerId: input.farmerId,
          marketId: input.marketId ?? null,
          produceId: input.produceId ?? null,
          settlementNumber,
          settlementDate: new Date(Date.UTC(settlementDate.getUTCFullYear(), settlementDate.getUTCMonth(), settlementDate.getUTCDate())),
          settlementType: input.settlementType,
          grossAmount: new Prisma.Decimal(input.grossAmount.toFixed(4)),
          commissionAmount: new Prisma.Decimal(((grossAmount * input.commissionRate) / 100).toFixed(4)),
          commissionRate: new Prisma.Decimal(input.commissionRate.toFixed(2)),
          deductions: new Prisma.Decimal(input.deductions.toFixed(4)),
          deductionDetails: input.deductionDetails ?? null,
          netAmount: new Prisma.Decimal(netAmount.toFixed(4)),
          amountPaid: new Prisma.Decimal(0),
          balanceDue: new Prisma.Decimal(netAmount.toFixed(4)),
          status: input.postImmediately ? "POSTED" : "DRAFT",
          paymentMethod: input.paymentMethod,
          bankAccountId: input.bankAccountId ?? null,
          referenceNumber: input.referenceNumber?.trim() ?? null,
          chequeNumber: input.chequeNumber?.trim() ?? null,
          notes: input.notes?.trim() ?? null,
          createdBy: ctx.userId,
        },
        include: {
          farmer: { select: { id: true, name: true } },
          market: { select: { id: true, code: true, name: true } },
          produce: { select: { id: true, lotNumber: true } },
          journal: { select: { id: true, journalNumber: true, status: true } },
          payments: { select: { id: true, paymentNumber: true, amount: true, status: true } },
        },
      });

      if (input.postImmediately) {
        return postSettlementInTx(tx, ctx, settlement.id);
      }

      return serializeFarmerSettlement(settlement);
    });
  },

  async postSettlement(ctx: TenantContext, settlementId: string) {
    assertTenantContext(ctx);
    return prisma.$transaction(async (tx) => postSettlementInTx(tx, ctx, settlementId));
  },

  // Farmer Advances
  async listAdvances(ctx: TenantContext, query: any) {
    assertTenantContext(ctx);
    const where: any = { orgId: ctx.orgId };
    if (query.farmerId) where.farmerId = query.farmerId;
    if (query.status !== "all" && query.status !== undefined) where.status = query.status;
    if (query.fromDate || query.toDate) {
      where.advanceDate = {};
      if (query.fromDate) where.advanceDate.gte = parseUtcDate(query.fromDate);
      if (query.toDate) where.advanceDate.lte = parseUtcDate(query.toDate);
    }

    const [items, total] = await Promise.all([
      prisma.farmerAdvance.findMany({
        where,
        include: {
          farmer: { select: { id: true, name: true } },
          settlement: { select: { id: true, settlementNumber: true } },
          journal: { select: { id: true, journalNumber: true, status: true } },
        },
        orderBy: [{ advanceDate: "desc" }, { createdAt: "desc" }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      prisma.farmerAdvance.count({ where }),
    ]);

    return { data: items.map((a: any) => serializeFarmerAdvance(a)), total, meta: { page: query.page, pageSize: query.pageSize, total } };
  },

  async createAdvance(ctx: TenantContext, input: any) {
    assertTenantContext(ctx);
    const advanceDate = parseUtcDate(input.advanceDate);

    return prisma.$transaction(async (tx) => {
      const farmer = await tx.party.findFirst({ where: { id: input.farmerId, orgId: ctx.orgId, roles: { some: { role: "FARMER" } } } });
      if (!farmer) throw new FarmerOneError("Farmer not found or not a farmer.", 404);
      if (input.settlementId) {
        const settlement = await tx.farmerSettlement.findFirst({ where: { id: input.settlementId, orgId: ctx.orgId } });
        if (!settlement) throw new FarmerOneError("Settlement not found.", 404);
      }

      const advanceNumber = await generateAdvanceNumber(tx, ctx.orgId);
      const advance = await tx.farmerAdvance.create({
        data: {
          orgId: ctx.orgId,
          branchId: ctx.branchId ?? null,
          farmerId: input.farmerId,
          settlementId: input.settlementId ?? null,
          advanceNumber,
          advanceDate: new Date(Date.UTC(advanceDate.getUTCFullYear(), advanceDate.getUTCMonth(), advanceDate.getUTCDate())),
          amount: new Prisma.Decimal(input.amount.toFixed(4)),
          purpose: input.purpose,
          amountAdjusted: new Prisma.Decimal(0),
          balanceOutstanding: new Prisma.Decimal(input.amount.toFixed(4)),
          status: "POSTED",
          paymentMethod: input.paymentMethod,
          bankAccountId: input.bankAccountId ?? null,
          referenceNumber: input.referenceNumber?.trim() ?? null,
          chequeNumber: input.chequeNumber?.trim() ?? null,
          notes: input.notes?.trim() ?? null,
          createdBy: ctx.userId,
        },
        include: {
          farmer: { select: { id: true, name: true } },
          settlement: { select: { id: true, settlementNumber: true } },
          journal: { select: { id: true, journalNumber: true, status: true } },
        },
      });
      return serializeFarmerAdvance(advance);
    });
  },
};

async function postSettlementInTx(
  tx: any,
  ctx: TenantContext,
  settlementId: string
) {
  const settlement = await tx.farmerSettlement.findFirst({
    where: { id: settlementId, orgId: ctx.orgId },
    include: {
      farmer: { select: { id: true, name: true } },
      market: { select: { id: true, name: true, commissionRate: true } },
      produce: { select: { id: true, produceNumber: true, productId: true, qualityGradeId: true, unitId: true } },
    },
  });

  if (!settlement) throw new FarmerOneError("Settlement not found.", 404);
  if (settlement.status !== "DRAFT" && settlement.status !== "SUBMITTED") {
    throw new FarmerOneError(`Only DRAFT/SUBMITTED settlements can be posted (current: ${settlement.status}).`, 409);
  }

  const grossAmount = Number(settlement.grossAmount);
  const commissionAmount = Number(settlement.commissionAmount);
  const deductions = Number(settlement.deductions);
  const netAmount = Number(settlement.netAmount);

  const accMap = await resolveSystemAccountMap(tx, ctx.orgId, [
    "1130",
    "4100",
    "2140",
    "2110",
  ]);

  const journalLines = [
    {
      accountId: accMap.get("1130")!,
      partyId: settlement.farmerId,
      description: `Farmer receivable - ${settlement.settlementNumber} (${settlement.farmer?.name})`,
      debit: grossAmount,
      credit: 0,
    },
    {
      accountId: accMap.get("4100")!,
      description: `Produce purchase - ${settlement.settlementNumber}`,
      debit: 0,
      credit: grossAmount,
    },
    {
      accountId: accMap.get("2140")!,
      description: `Output GST - ${settlement.settlementNumber}`,
      debit: 0,
      credit: 0,
    },
    {
      accountId: accMap.get("2110")!,
      partyId: settlement.farmerId,
      description: `Commission payable - ${settlement.settlementNumber}`,
      debit: Number(settlement.commissionAmount),
      credit: 0,
    },
    {
      accountId: accMap.get("1130")!,
      partyId: settlement.farmerId,
      description: `Net payable to farmer - ${settlement.settlementNumber}`,
      debit: 0,
      credit: netAmount,
    },
  ];

  const journal = await accountingService.createJournalInTx(tx, ctx, {
    entryDate: settlement.settlementDate.toISOString().slice(0, 10),
    memo: `Farmer Settlement ${settlement.settlementNumber} (${settlement.farmer?.name})`,
    sourceType: "FARMER_SETTLEMENT",
    sourceId: settlement.id,
    idempotencyKey: `FST:${settlement.id}`,
    postImmediately: true,
    lines: journalLines,
  });

  const posted = await tx.farmerSettlement.update({
    where: { id: settlement.id },
    data: {
      journalId: journal?.id ?? null,
      status: "POSTED",
      postedBy: ctx.userId,
      postedAt: new Date(),
    },
    include: {
      farmer: { select: { id: true, name: true } },
      market: { select: { id: true, code: true, name: true } },
      produce: { select: { id: true, produceNumber: true, lotNumber: true } },
      journal: { select: { id: true, journalNumber: true, status: true } },
      payments: { select: { id: true, paymentNumber: true, amount: true, status: true } },
    },
  });

  await tx.auditLog.create({
    data: {
      orgId: ctx.orgId,
      userId: ctx.userId,
      entityType: "FarmerSettlement",
      entityId: settlement.id,
      action: "POST",
      after: { settlementNumber: settlement.settlementNumber, netAmount, journalId: journal?.id },
    },
  });

  return serializeFarmerSettlement(posted);
}