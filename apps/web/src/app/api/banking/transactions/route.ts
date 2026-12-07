import { NextResponse } from "next/server";
import { AuthError, requireTenantContext } from "@/shared/auth/session";
import { createBankTransactionSchema, listBankTransactionsQuerySchema } from "@/modules/banking/schema";
import { BankingError, bankingService } from "@/modules/banking/service";

function handleError(err: unknown, fallback: string) {
  if (err instanceof AuthError || err instanceof BankingError) {
    return NextResponse.json(
      { data: null, error: { message: err.message } },
      { status: err.status }
    );
  }
  console.error(fallback, err);
  return NextResponse.json({ data: null, error: { message: fallback } }, { status: 500 });
}

export async function GET(request: Request) {
  try {
    const { tenant } = await requireTenantContext();
    const { searchParams } = new URL(request.url);

    const parsed = listBankTransactionsQuerySchema.safeParse({
      bankAccountId: searchParams.get("bankAccountId") ?? undefined,
      type: searchParams.get("type") ?? undefined,
      reconciliationStatus: searchParams.get("reconciliationStatus") ?? undefined,
      status: searchParams.get("status") ?? undefined,
      fromDate: searchParams.get("fromDate") ?? undefined,
      toDate: searchParams.get("toDate") ?? undefined,
      page: searchParams.get("page") ?? undefined,
      pageSize: searchParams.get("pageSize") ?? undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { data: null, error: { message: parsed.error.issues[0]?.message || "Invalid query." } },
        { status: 400 }
      );
    }

    const result = await bankingService.listTransactions(tenant, parsed.data);
    return NextResponse.json({ data: result.data, meta: result.meta, error: null });
  } catch (err) {
    return handleError(err, "Failed to load bank transactions.");
  }
}

export async function POST(request: Request) {
  try {
    const { tenant } = await requireTenantContext();
    const body = await request.json().catch(() => null);
    const parsed = createBankTransactionSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          data: null,
          error: {
            message: parsed.error.issues[0]?.message || "Invalid transaction data.",
            issues: parsed.error.issues,
          },
        },
        { status: 400 }
      );
    }

    const created = await bankingService.createTransaction(tenant, parsed.data);
    return NextResponse.json({ data: created, error: null }, { status: 201 });
  } catch (err) {
    return handleError(err, "Failed to create bank transaction.");
  }
}