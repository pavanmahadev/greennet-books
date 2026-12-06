import { NextResponse } from "next/server";
import { AuthError, requireTenantContext } from "@/shared/auth/session";
import { createExpenseCategorySchema, listExpenseCategoriesQuerySchema } from "@/modules/expenses/schema";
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

export async function GET(request: Request) {
  try {
    const { tenant } = await requireTenantContext();
    const { searchParams } = new URL(request.url);

    const parsed = listExpenseCategoriesQuerySchema.safeParse({
      status: searchParams.get("status") ?? undefined,
      type: searchParams.get("type") ?? undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { data: null, error: { message: parsed.error.issues[0]?.message || "Invalid query." } },
        { status: 400 }
      );
    }

    const categories = await expenseService.listCategories(tenant, parsed.data);
    return NextResponse.json({ data: categories, error: null });
  } catch (err) {
    return handleError(err, "Failed to load expense categories.");
  }
}

export async function POST(request: Request) {
  try {
    const { tenant } = await requireTenantContext();
    const body = await request.json().catch(() => null);
    const parsed = createExpenseCategorySchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          data: null,
          error: {
            message: parsed.error.issues[0]?.message || "Invalid category data.",
            issues: parsed.error.issues,
          },
        },
        { status: 400 }
      );
    }

    const created = await expenseService.createCategory(tenant, parsed.data);
    return NextResponse.json({ data: created, error: null }, { status: 201 });
  } catch (err) {
    return handleError(err, "Failed to create expense category.");
  }
}