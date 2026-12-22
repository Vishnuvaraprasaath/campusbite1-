import { NextRequest, NextResponse } from "next/server";
import { getActivePoolsByZone } from "@/lib/repository";
import { isValidHostelZone, VALID_HOSTEL_ZONES } from "@/lib/validation";

export async function GET(request: NextRequest) {
  const zoneParam =
    request.nextUrl.searchParams.get("zone")?.trim() ?? "GATE_A";

  if (!isValidHostelZone(zoneParam)) {
    return NextResponse.json(
      {
        error: "Invalid campus drop zone parameter",
        allowedZones: VALID_HOSTEL_ZONES,
      },
      { status: 400 }
    );
  }

  try {
    const pools = await getActivePoolsByZone(zoneParam);
    return NextResponse.json(
      {
        pools,
        zone: zoneParam,
        generatedAt: new Date().toISOString(),
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("[GET /api/pools] Failed to load active pools:", error);
    return NextResponse.json(
      { error: "Failed to load active pools" },
      { status: 500 }
    );
  }
}
