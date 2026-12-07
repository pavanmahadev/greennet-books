import { NextResponse } from "next/server";
import { AuthError, requireTenantContext } from "@/shared/auth/session";
import { createAPMCMarketSchema, listAPMCMarketsQuerySchema } from "@/modules/farmerone/schema";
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

    const parsed = listAPMCMarketsQuerySchema.safeParse({
      isActive: searchParams.get("isActive") ?? undefined,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { data: null, error: { message: parsed.error.issues[0]?.message || "Invalid query." } },
        { status: 400 }
      );
    }

    const markets = await farmerOneService.listMarkets(tenant, parsed.data);
    return NextResponse.json({ data: markets, error: null });
  } catch (err) {
    return handleError(err, "Failed to load markets.");
  }
}

export async function POST(request: Request) {
  try {
    const { tenant } = await requireTenantContext();
    const body = await request.json().catch(() => null);
    const parsed = createAPMCMarketSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          data: null,
          error: {
            message: parsed.error.issues[0]?.message || "Invalid market data.",
            issues: parsed.error.issues,
          },
        },
        { status: 400 }
      );
    }

    const created = await farmerOneService.createMarket(tenant, parsed.data);
    return NextResponse.json({ data: created, error: null }, { status: 201 });
  } catch (err) {
    return handleError(err, "Failed to create market.");
  }
}