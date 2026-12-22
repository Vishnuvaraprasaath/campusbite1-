import { NextRequest, NextResponse } from "next/server";
import { getDemandLogs, getRestaurants } from "@/lib/repository";
import { generateDemandInsights } from "@/lib/aiPredictor";
import { isValidHostelZone, VALID_HOSTEL_ZONES } from "@/lib/validation";

export async function GET(request: NextRequest) {
  const zoneParam =
    request.nextUrl.searchParams.get("zone")?.trim() ?? "GATE_A";
  const examWeekParam = request.nextUrl.searchParams.get("examWeek");
  const isExamWeek = examWeekParam === "true" || examWeekParam === "1";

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
    const [logs, restaurants] = await Promise.all([
      getDemandLogs(),
      getRestaurants(),
    ]);
    const insights = generateDemandInsights(
      logs,
      zoneParam,
      isExamWeek,
      restaurants
    );

    return NextResponse.json(
      {
        insights,
        zone: zoneParam,
        isExamWeek,
        generatedAt: new Date().toISOString(),
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("[GET /api/insights] Error:", error);
    return NextResponse.json(
      { error: "Failed to generate campus insights" },
      { status: 500 }
    );
  }
}
