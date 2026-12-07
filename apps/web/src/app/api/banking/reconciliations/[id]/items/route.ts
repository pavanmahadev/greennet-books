import { NextResponse } from "next/server";
import { AuthError, requireTenantContext } from "@/shared/auth/session";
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

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { tenant } = await requireTenantContext();
    const { id } = await params;

    const items = await bankingService.getReconciliationItems(tenant, id);
    return NextResponse.json({ data: items, error: null });
  } catch (err) {
    return handleError(err, "Failed to load reconciliation items.");
  }
}