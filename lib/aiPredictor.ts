import { calculateSplitDeliveryFee } from "@/lib/pricing";
import type { DemandLog, HostelZone, Restaurant } from "@/types";

export interface HourlyDemandPoint {
  hour: number;
  label: string;
  shortLabel: string;
  demandScore: number;
  predictedOrders: number;
  topCuisine: string;
  recommendedPoolSize: number;
  isPeak: boolean;
  isLowWait: boolean;
}

export interface PeakWindowSummary {
  label: string;
  peakHour: number;
  expectedStudents: number;
  confidence: number;
  topCuisine: string;
}

export interface LowWaitWindowSummary {
  label: string;
  hour: number;
  expectedPrepMins: number;
  expectedStudents: number;
}

export interface SmartNudge {
  id: string;
  title: string;
  description: string;
  cuisine: string;
  windowLabel: string;
  estimatedSplitFee: number;
  estimatedSavings: number;
  restaurantId: string;
  restaurantName: string;
}

export interface DemandInsights {
  zone: HostelZone;
  zoneLabel: string;
  isExamWeek: boolean;
  totalLogsAnalyzed: number;
  hourlySeries: HourlyDemandPoint[];
  nextPeakWindow: PeakWindowSummary;
  bestLowWaitWindow: LowWaitWindowSummary;
  estimatedCampusSavings: number;
  smartNudges: SmartNudge[];
}

const ZONE_LABELS: Record<HostelZone, string> = {
  GATE_A: "Gate A",
  GATE_B: "Gate B",
  GATE_C: "Gate C",
};

const DEFAULT_CUISINE_RESTAURANTS: Record<
  string,
  { id: string; name: string; baseDeliveryFee: number }
> = {
  Biryani: {
    id: "rest-biryani-house",
    name: "Biryani House",
    baseDeliveryFee: 60,
  },
  Pizza: {
    id: "rest-midnight-pizza",
    name: "Midnight Pizza Co.",
    baseDeliveryFee: 50,
  },
  "South Indian": {
    id: "rest-south-indian-tiffin",
    name: "South Indian Tiffin",
    baseDeliveryFee: 40,
  },
  "Fast Food": {
    id: "rest-burger-barn",
    name: "Burger Barn",
    baseDeliveryFee: 55,
  },
  Snacks: {
    id: "rest-shivam-canteen",
    name: "Shivam Canteen",
    baseDeliveryFee: 15,
  },
  "Meals & Bowls": {
    id: "rest-cafeteria-shop-1",
    name: "Cafeteria · Shop 1",
    baseDeliveryFee: 15,
  },
  "Bakery & Puffs": {
    id: "rest-kasthuri-bakes",
    name: "Kasthuri Bakes",
    baseDeliveryFee: 15,
  },
  "Beverages & Shakes": {
    id: "rest-cafeteria-shop-3",
    name: "Cafeteria · Shop 3",
    baseDeliveryFee: 15,
  },
  "Snacks & Sweets": {
    id: "rest-hema-delights",
    name: "Hema Delights",
    baseDeliveryFee: 15,
  },
};

function formatHour(hour24: number): string {
  const normalized = ((hour24 % 24) + 24) % 24;
  if (normalized === 0) return "12:00 AM";
  if (normalized === 12) return "12:00 PM";
  if (normalized < 12) return `${normalized}:00 AM`;
  return `${normalized - 12}:00 PM`;
}

function formatShortHour(hour24: number): string {
  const normalized = ((hour24 % 24) + 24) % 24;
  if (normalized === 0) return "12a";
  if (normalized === 12) return "12p";
  if (normalized < 12) return `${normalized}a`;
  return `${normalized - 12}p`;
}

function formatHourWindow(startHour: number, endHour: number): string {
  return `${formatHour(startHour)} – ${formatHour(endHour)}`;
}

function average(nums: number[]): number {
  if (nums.length === 0) return 0;
  return nums.reduce((sum, n) => sum + n, 0) / nums.length;
}

function pickModeCuisine(rows: DemandLog[], fallbackHour: number): string {
  if (rows.length > 0) {
    const counts = new Map<string, number>();
    for (const row of rows) {
      counts.set(row.topCuisine, (counts.get(row.topCuisine) ?? 0) + 1);
    }
    let bestCuisine = rows[0].topCuisine;
    let bestCount = -1;
    for (const [cuisine, count] of counts.entries()) {
      if (count > bestCount) {
        bestCuisine = cuisine;
        bestCount = count;
      }
    }
    return bestCuisine;
  }

  if (fallbackHour >= 11 && fallbackHour <= 14) return "Biryani";
  if (fallbackHour >= 16 && fallbackHour <= 19) return "Snacks";
  if (fallbackHour >= 20 || fallbackHour <= 2) return "Pizza";
  return "South Indian";
}

function resolveRestaurantForCuisine(
  cuisine: string,
  restaurants: Restaurant[]
): { id: string; name: string; baseDeliveryFee: number } {
  const matched = restaurants.find(
    (r) => r.cuisine.toLowerCase() === cuisine.toLowerCase()
  );
  if (matched) {
    return {
      id: matched.id,
      name: matched.name,
      baseDeliveryFee: matched.baseDeliveryFee,
    };
  }
  return (
    DEFAULT_CUISINE_RESTAURANTS[cuisine] ?? DEFAULT_CUISINE_RESTAURANTS.Pizza
  );
}

/**
 * Generates an explainable 24-hour demand forecast, peak/low-wait windows,
 * campus savings projection, and actionable early-pool nudges from DemandLog rows.
 */
export function generateDemandInsights(
  logs: DemandLog[],
  zone: HostelZone,
  isExamWeek: boolean,
  restaurants: Restaurant[] = []
): DemandInsights {
  const zoneLogs = logs.filter((log) => log.hostelZone === zone);
  const hasZoneSubset = zoneLogs.length > 0;
  const primaryPool = hasZoneSubset ? zoneLogs : logs;

  const zoneRegularAvg = average(
    primaryPool.filter((l) => !l.isExamWeek).map((l) => l.orderCount)
  );
  const campusRegularAvg = average(
    logs.filter((l) => !l.isExamWeek).map((l) => l.orderCount)
  );

  // Subtle zone multiplier reflects gate order density when campus-wide logs are passed
  const zoneFactor =
    campusRegularAvg > 0 && zoneRegularAvg > 0
      ? Math.min(1.3, Math.max(0.78, zoneRegularAvg / campusRegularAvg))
      : zone === "GATE_A"
        ? 1.12
        : zone === "GATE_C"
          ? 1.04
          : 0.92;

  // Build raw hourly predictions (0..23)
  const rawHourly: Array<{
    hour: number;
    predictedOrders: number;
    topCuisine: string;
  }> = [];

  for (let hour = 0; hour < 24; hour++) {
    const regZoneRows = primaryPool.filter(
      (l) => l.hour === hour && !l.isExamWeek
    );
    const regCampusRows = logs.filter(
      (l) => l.hour === hour && !l.isExamWeek
    );

    const baselineFromZone =
      regZoneRows.length > 0 ? average(regZoneRows.map((r) => r.orderCount)) : 0;
    const baselineFromCampus =
      regCampusRows.length > 0
        ? average(regCampusRows.map((r) => r.orderCount)) * zoneFactor
        : 0;

    let baseOrders =
      baselineFromZone > 0 && baselineFromCampus > 0
        ? baselineFromZone * 0.65 + baselineFromCampus * 0.35
        : baselineFromZone > 0
          ? baselineFromZone
          : baselineFromCampus > 0
            ? baselineFromCampus
            : 6;

    // Slight realistic profile adjustment between Gate A, Gate B, and Gate C
    if (zone === "GATE_C" && (hour >= 20 || hour <= 1)) {
      baseOrders *= 1.14;
    } else if (zone === "GATE_B" && hour >= 16 && hour <= 19) {
      baseOrders *= 1.12;
    }

    const examZoneRows = primaryPool.filter(
      (l) => l.hour === hour && l.isExamWeek
    );
    const examCampusRows = logs.filter(
      (l) => l.hour === hour && l.isExamWeek
    );

    let predictedOrders = baseOrders;

    if (isExamWeek) {
      const isLateNightStudy = hour >= 20 || hour <= 1;
      if (examZoneRows.length > 0) {
        const examAvg = average(examZoneRows.map((r) => r.orderCount));
        predictedOrders = examAvg * 0.78 + baseOrders * 1.35 * 0.22;
      } else if (examCampusRows.length > 0) {
        const campusExamAvg =
          average(examCampusRows.map((r) => r.orderCount)) * zoneFactor;
        predictedOrders = campusExamAvg;
      } else if (isLateNightStudy) {
        predictedOrders = baseOrders * 1.72;
      } else if (hour >= 17 && hour <= 19) {
        predictedOrders = baseOrders * 1.15;
      }
    }

    const relevantRows =
      isExamWeek && examZoneRows.length > 0
        ? examZoneRows
        : regZoneRows.length > 0
          ? regZoneRows
          : regCampusRows;

    rawHourly.push({
      hour,
      predictedOrders: Math.max(1, Math.round(predictedOrders)),
      topCuisine: pickModeCuisine(relevantRows, hour),
    });
  }

  const maxOrders = Math.max(...rawHourly.map((item) => item.predictedOrders), 1);

  // Peak threshold: top ~25% of demand or >= 68 normalized score
  const peakThreshold = Math.round(maxOrders * 0.68);

  // Identify lowest daytime/evening congestion hour (10 AM - 8 PM) for low-wait suggestion
  const daytimeHours = rawHourly.filter(
    (item) => item.hour >= 10 && item.hour <= 20
  );
  const lowestDaytimePoint = daytimeHours.reduce((best, current) =>
    current.predictedOrders < best.predictedOrders ? current : best
  );

  const hourlySeries: HourlyDemandPoint[] = rawHourly.map((item) => {
    const demandScore = Math.round((item.predictedOrders / maxOrders) * 100);
    const isPeak = item.predictedOrders >= peakThreshold;
    const isLowWait = item.hour === lowestDaytimePoint.hour;
    const recommendedPoolSize =
      demandScore >= 80 ? 6 : demandScore >= 50 ? 4 : 3;

    return {
      hour: item.hour,
      label: formatHour(item.hour),
      shortLabel: formatShortHour(item.hour),
      demandScore,
      predictedOrders: item.predictedOrders,
      topCuisine: item.topCuisine,
      recommendedPoolSize,
      isPeak,
      isLowWait,
    };
  });

  // Highest predicted peak hour
  const peakPoint = hourlySeries.reduce((best, current) =>
    current.predictedOrders > best.predictedOrders ? current : best
  );

  const confidence = Math.min(
    94,
    Math.max(
      81,
      Math.round(83 + Math.min(8, primaryPool.length / 8) + (isExamWeek ? 2 : 0))
    )
  );

  const nextPeakWindow: PeakWindowSummary = {
    label: formatHourWindow(peakPoint.hour - 1, peakPoint.hour + 1),
    peakHour: peakPoint.hour,
    expectedStudents: peakPoint.predictedOrders,
    confidence,
    topCuisine: peakPoint.topCuisine,
  };

  const bestLowWaitWindow: LowWaitWindowSummary = {
    label: formatHourWindow(lowestDaytimePoint.hour, lowestDaytimePoint.hour + 2),
    hour: lowestDaytimePoint.hour,
    expectedPrepMins: lowestDaytimePoint.predictedOrders <= 12 ? 13 : 16,
    expectedStudents: lowestDaytimePoint.predictedOrders,
  };

  // Modeled campus savings if peak-hour solo orders form 4-person pools (~₹35 saved per order)
  const peakOrdersTotal = hourlySeries
    .filter((point) => point.isPeak)
    .reduce((sum, point) => sum + point.predictedOrders, 0);
  const estimatedCampusSavings = Math.max(420, Math.round(peakOrdersTotal * 35));

  // Build 3 actionable Smart Nudges for distinct peak slots
  const candidateWindows: Array<{
    id: string;
    hours: number[];
    windowTitle: string;
  }> = [
    {
      id: "nudge-latenight",
      hours: [21, 22, 23, 0],
      windowTitle: isExamWeek ? "Exam-Night Craving Surge" : "Late-Night Pool Window",
    },
    {
      id: "nudge-snacks",
      hours: [17, 18, 19],
      windowTitle: "Evening Chai & Study Break",
    },
    {
      id: "nudge-lunch",
      hours: [12, 13, 14],
      windowTitle: "Midday Hostel Lunch Rush",
    },
  ];

  const zoneName = ZONE_LABELS[zone];
  const usedRestaurantIds = new Set<string>();

  const smartNudges: SmartNudge[] = candidateWindows.map((win) => {
    const windowPoints = hourlySeries.filter((p) => win.hours.includes(p.hour));
    const bestInWindow = windowPoints.reduce((best, cur) =>
      cur.predictedOrders > best.predictedOrders ? cur : best
    );

    let restaurant = resolveRestaurantForCuisine(
      bestInWindow.topCuisine,
      restaurants
    );

    // Ensure distinct restaurant recommendations across nudges when possible
    if (usedRestaurantIds.has(restaurant.id) && restaurants.length > 0) {
      const alt = restaurants.find((r) => !usedRestaurantIds.has(r.id));
      if (alt) {
        restaurant = {
          id: alt.id,
          name: alt.name,
          baseDeliveryFee: alt.baseDeliveryFee,
        };
      }
    }
    usedRestaurantIds.add(restaurant.id);

    const poolTarget = Math.min(
      4,
      Math.max(3, bestInWindow.recommendedPoolSize)
    );
    const splitFee = calculateSplitDeliveryFee(
      restaurant.baseDeliveryFee,
      poolTarget
    );
    const estimatedSavings = Math.max(0, restaurant.baseDeliveryFee - splitFee);
    const windowLabel = formatHourWindow(
      win.hours[0],
      (win.hours[win.hours.length - 1] + 1) % 24
    );

    return {
      id: win.id,
      title: win.windowTitle,
      description: `High ${bestInWindow.topCuisine} demand in ${zoneName} (~${bestInWindow.predictedOrders} orders/hr) — start a group pool early to split delivery to ${"₹"}${splitFee}.`,
      cuisine: bestInWindow.topCuisine,
      windowLabel,
      estimatedSplitFee: splitFee,
      estimatedSavings,
      restaurantId: restaurant.id,
      restaurantName: restaurant.name,
    };
  });

  return {
    zone,
    zoneLabel: zoneName,
    isExamWeek,
    totalLogsAnalyzed: logs.length,
    hourlySeries,
    nextPeakWindow,
    bestLowWaitWindow,
    estimatedCampusSavings,
    smartNudges,
  };
}
