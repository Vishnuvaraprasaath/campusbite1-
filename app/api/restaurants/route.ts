import { NextRequest, NextResponse } from "next/server";
import {
  getRestaurants,
  type RestaurantSourceFilter,
} from "@/lib/repository";

const VALID_SOURCES: readonly RestaurantSourceFilter[] = [
  "all",
  "campus",
  "outside",
];

export async function GET(request: NextRequest) {
  const cuisine = request.nextUrl.searchParams.get("cuisine") ?? undefined;
  const search = request.nextUrl.searchParams.get("search") ?? undefined;
  const rawSource =
    request.nextUrl.searchParams.get("source")?.trim().toLowerCase() ?? "all";

  const source: RestaurantSourceFilter = (
    VALID_SOURCES as readonly string[]
  ).includes(rawSource)
    ? (rawSource as RestaurantSourceFilter)
    : "all";

  try {
    const restaurants = await getRestaurants(cuisine, search, source);
    return NextResponse.json(
      { restaurants },
      {
        headers: {
          "Cache-Control": "no-store",
        },
      }
    );
  } catch (error) {
    console.error("[GET /api/restaurants] Failed to load restaurants:", error);
    return NextResponse.json(
      { error: "Failed to load restaurants" },
      { status: 500 }
    );
  }
}
