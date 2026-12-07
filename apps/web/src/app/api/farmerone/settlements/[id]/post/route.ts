import { NextResponse } from "next/server";
import { AuthError, requireTenantContext } from "@/shared/auth/session";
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

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { tenant } = await requireTenantContext();
    const { id } = await params;

    const settlement = await farmerOneService.postSettlement(tenant, id);
    return NextResponse.json({ data: settlement, error: null });
  } catch (err) {
    return handleError(err, "Failed to post farmer settlement.");
  }
}