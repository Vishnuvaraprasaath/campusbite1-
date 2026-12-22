import { NextRequest, NextResponse } from "next/server";
import { createOrderPool, getRestaurantById } from "@/lib/repository";
import {
  isValidHostelZone,
  reconcilePoolOrderItems,
  sanitizePoolOrderItems,
  VALID_HOSTEL_ZONES,
} from "@/lib/validation";
import type { HostelZone } from "@/types";

const VALID_DURATIONS = [5, 8, 10] as const;
const VALID_MAX_PARTICIPANTS = [4, 6, 8] as const;

export async function POST(request: NextRequest) {
  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body" },
      { status: 400 }
    );
  }

  const restaurantId =
    typeof body.restaurantId === "string" ? body.restaurantId.trim() : "";
  const hostelZone =
    typeof body.hostelZone === "string" ? body.hostelZone.trim() : "";
  const pickupPoint =
    typeof body.pickupPoint === "string" ? body.pickupPoint.trim() : "";
  const userId =
    typeof body.userId === "string" && body.userId.trim()
      ? body.userId.trim()
      : "user-vishnu";
  const maxParticipants = Number(body.maxParticipants);
  const durationMinutes = Number(body.durationMinutes);
  const items = sanitizePoolOrderItems(body.items);

  if (!restaurantId) {
    return NextResponse.json(
      { error: "restaurantId is required" },
      { status: 400 }
    );
  }

  if (!isValidHostelZone(hostelZone)) {
    return NextResponse.json(
      { error: "Invalid hostelZone", allowedZones: VALID_HOSTEL_ZONES },
      { status: 400 }
    );
  }

  if (!pickupPoint) {
    return NextResponse.json(
      { error: "pickupPoint is required" },
      { status: 400 }
    );
  }

  if (
    !VALID_DURATIONS.includes(
      durationMinutes as (typeof VALID_DURATIONS)[number]
    )
  ) {
    return NextResponse.json(
      { error: "durationMinutes must be 5, 8, or 10" },
      { status: 400 }
    );
  }

  if (
    !VALID_MAX_PARTICIPANTS.includes(
      maxParticipants as (typeof VALID_MAX_PARTICIPANTS)[number]
    )
  ) {
    return NextResponse.json(
      { error: "maxParticipants must be 4, 6, or 8" },
      { status: 400 }
    );
  }

  if (!items) {
    return NextResponse.json(
      { error: "items must be a non-empty array of valid dishes" },
      { status: 400 }
    );
  }

  try {
    const restaurant = await getRestaurantById(restaurantId);
    if (!restaurant) {
      return NextResponse.json(
        { error: `Restaurant not found: ${restaurantId}` },
        { status: 404 }
      );
    }

    const verifiedItems = reconcilePoolOrderItems(items, restaurant.menuItems);

    const pool = await createOrderPool({
      restaurantId,
      hostelZone: hostelZone as HostelZone,
      pickupPoint,
      maxParticipants,
      durationMinutes,
      initialOrder: {
        userId,
        items: verifiedItems,
        paymentStatus: "PAID",
      },
    });

    const poolOrder = pool.latestOrder ?? pool.orders[pool.orders.length - 1];

    return NextResponse.json({ pool, poolOrder }, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create order pool";
    if (message.includes("not found")) {
      return NextResponse.json({ error: message }, { status: 404 });
    }
    console.error("[POST /api/pools/create] Error:", error);
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
