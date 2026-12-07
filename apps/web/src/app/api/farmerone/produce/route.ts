import { NextResponse } from "next/server";
import { AuthError, requireTenantContext } from "@/shared/auth/session";
import { createFarmerProduceSchema, listFarmerProduceQuerySchema } from "@/modules/farmerone/schema";
import { FarmerOneError, farmerOneService } from "@/modules/farmerone/service";

function handleError(err: unknown, fallback: string) {
  if (err instanceof AuthError || err instanceof FarmerOneError) {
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

    const parsed = listFarmerProduceQuerySchema.safeParse({
      farmerId: searchParams.get("farmerId") ?? undefined,
      marketId: searchParams.get("marketId") ?? undefined,
      productId: searchParams.get("productId") ?? undefined,
      qualityGradeId: searchParams.get("qualityGradeId") ?? undefined,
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

    const result = await farmerOneService.listProduce(tenant, parsed.data);
    return NextResponse.json({ data: result.data, meta: result.meta, error: null });
  } catch (err) {
    return handleError(err, "Failed to load farmer produce.");
  }
}

export async function POST(request: Request) {
  try {
    const { tenant } = await requireTenantContext();
    const body = await request.json().catch(() => null);
    const parsed = createFarmerProduceSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          data: null,
          error: {
            message: parsed.error.issues[0]?.message || "Invalid produce data.",
            issues: parsed.error.issues,
          },
        },
        { status: 400 }
      );
    }

    const created = await farmerOneService.createProduce(tenant, parsed.data);
    return NextResponse.json({ data: created, error: null }, { status: 201 });
  } catch (err) {
    return handleError(err, "Failed to record farmer produce.");
  }
}