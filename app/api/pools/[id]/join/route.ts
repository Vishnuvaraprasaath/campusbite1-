import { NextRequest, NextResponse } from "next/server";
import { getPoolById, getRestaurantById, joinOrderPool } from "@/lib/repository";
import {
  reconcilePoolOrderItems,
  sanitizePoolOrderItems,
} from "@/lib/validation";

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

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body" },
      { status: 400 }
    );
  }

  const userId =
    typeof body.userId === "string" && body.userId.trim()
      ? body.userId.trim()
      : "user-vishnu";
  const items = sanitizePoolOrderItems(body.items);

  if (!items) {
    return NextResponse.json(
      { error: "items must be a non-empty array of valid dishes" },
      { status: 400 }
    );
  }

  try {
    const existingPool = await getPoolById(id);
    if (!existingPool) {
      return NextResponse.json(
        { error: `OrderPool not found: ${id}` },
        { status: 404 }
      );
    }

    const restaurant = await getRestaurantById(existingPool.restaurantId);
    const verifiedItems = restaurant
      ? reconcilePoolOrderItems(items, restaurant.menuItems)
      : items;

    const pool = await joinOrderPool(id, userId, verifiedItems, "PAID");
    const poolOrder = pool.latestOrder ?? pool.orders[pool.orders.length - 1];

    return NextResponse.json({ pool, poolOrder }, { status: 200 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to join order pool";
    const lower = message.toLowerCase();

    if (lower.includes("not found")) {
      return NextResponse.json({ error: message }, { status: 404 });
    }
    if (
      lower.includes("expired") ||
      lower.includes("no longer open") ||
      lower.includes("already full")
    ) {
      return NextResponse.json({ error: message }, { status: 409 });
    }
    if (lower.includes("empty order")) {
      return NextResponse.json({ error: message }, { status: 400 });
    }

    console.error("[POST /api/pools/[id]/join] Error:", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
