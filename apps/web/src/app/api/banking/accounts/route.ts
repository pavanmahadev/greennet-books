import { NextResponse } from "next/server";
import { AuthError, requireTenantContext } from "@/shared/auth/session";
import { createBankAccountSchema, listBankAccountsQuerySchema } from "@/modules/banking/schema";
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

    const parsed = listBankAccountsQuerySchema.safeParse({
      type: searchParams.get("type") ?? undefined,
      status: searchParams.get("status") ?? undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { data: null, error: { message: parsed.error.issues[0]?.message || "Invalid query." } },
        { status: 400 }
      );
    }

    const accounts = await bankingService.listAccounts(tenant, parsed.data);
    return NextResponse.json({ data: accounts, error: null });
  } catch (err) {
    return handleError(err, "Failed to load bank accounts.");
  }
}

export async function POST(request: Request) {
  try {
    const { tenant } = await requireTenantContext();
    const body = await request.json().catch(() => null);
    const parsed = createBankAccountSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          data: null,
          error: {
            message: parsed.error.issues[0]?.message || "Invalid bank account data.",
            issues: parsed.error.issues,
          },
        },
        { status: 400 }
      );
    }

    const created = await bankingService.createAccount(tenant, parsed.data);
    return NextResponse.json({ data: created, error: null }, { status: 201 });
  } catch (err) {
    return handleError(err, "Failed to create bank account.");
  }
}