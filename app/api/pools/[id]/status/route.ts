import { NextRequest, NextResponse } from "next/server";
import { advancePoolStatus, POOL_STATUS_SEQUENCE } from "@/lib/repository";
import type { PoolStatus } from "@/types";

export async function POST(
  request: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  if (!id || !id.trim()) {
    return NextResponse.json(
      { error: "Pool id is required" },
      { status: 400 }
    );
  }

  let explicitStatus: PoolStatus | undefined;

  const rawText = await request.text();
  if (rawText.trim()) {
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(rawText) as Record<string, unknown>;
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body" },
        { status: 400 }
      );
    }

    if (parsed.status !== undefined) {
      if (
        typeof parsed.status !== "string" ||
        !(POOL_STATUS_SEQUENCE as readonly string[]).includes(parsed.status)
      ) {
        return NextResponse.json(
          {
            error: "Invalid pool status",
            allowedStatuses: POOL_STATUS_SEQUENCE,
          },
          { status: 400 }
        );
      }
      explicitStatus = parsed.status as PoolStatus;
    }
  }

  try {
    const pool = await advancePoolStatus(id, explicitStatus);
    return NextResponse.json(
      { pool },
      {
        status: 200,
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to update pool status";
    if (message.toLowerCase().includes("not found")) {
      return NextResponse.json({ error: message }, { status: 404 });
    }
    console.error("[POST /api/pools/[id]/status] Error:", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
