import { NextRequest, NextResponse } from "next/server";
import { getPoolById } from "@/lib/repository";

export async function GET(
  _request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id || !id.trim()) {
    return NextResponse.json(
      { error: "Pool id is required" },
      { status: 400 }
    );
  }

  try {
    const pool = await getPoolById(id);
    if (!pool) {
      return NextResponse.json(
        { error: `OrderPool not found: ${id}` },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        pool,
        updatedAt: new Date().toISOString(),
      },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("[GET /api/pools/[id]] Error:", error);
    return NextResponse.json(
      { error: "Failed to load order pool" },
      { status: 500 }
    );
  }
}
