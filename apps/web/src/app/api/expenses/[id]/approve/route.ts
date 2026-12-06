import { NextResponse } from "next/server";
import { AuthError, requireTenantContext } from "@/shared/auth/session";
import { approveExpenseSchema } from "@/modules/expenses/schema";
import { ExpenseError, expenseService } from "@/modules/expenses/service";

function handleError(err: unknown, fallback: string) {
  if (err instanceof AuthError || err instanceof ExpenseError) {
    return NextResponse.json(
      { data: null, error: { message: err.message } },
      { status: err.status }
    );
  }
  console.error(fallback, err);
  return NextResponse.json({ data: null, error: { message: fallback } }, { status: 500 });
}

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { tenant } = await requireTenantContext();
    const { id } = await params;
    const body = await request.json().catch(() => ({}));

    const parsed = approveExpenseSchema.safeParse({ expenseId: id, ...body });
    if (!parsed.success) {
      return NextResponse.json(
        { data: null, error: { message: parsed.error.issues[0]?.message || "Invalid request." } },
        { status: 400 }
      );
    }

    const expense = await expenseService.approve(tenant, parsed.data);
    return NextResponse.json({ data: expense, error: null });
  } catch (err) {
    return handleError(err, "Failed to approve expense.");
  }
}