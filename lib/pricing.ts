export interface PoolSplitInputOrder {
  id: string;
  foodSubtotal: number;
}

export interface PoolSplitResultOrder {
  id: string;
  foodSubtotal: number;
  deliveryShare: number;
  discountShare: number;
  finalTotal: number;
}

export interface PoolPricingInput {
  baseDeliveryFee: number;
  minGroupDiscountThreshold: number;
  groupDiscountAmount: number;
  orders: PoolSplitInputOrder[];
}

export interface PoolPricingSummary {
  totalParticipants: number;
  totalFoodSubtotal: number;
  deliverySharePerParticipant: number;
  isDiscountUnlocked: boolean;
  totalDiscountApplied: number;
  amountToDiscountThreshold: number;
  orders: PoolSplitResultOrder[];
}

/**
 * Calculates each student's equal delivery fee share, rounded up to whole rupees.
 */
export function calculateSplitDeliveryFee(
  baseDeliveryFee: number,
  totalParticipants: number
): number {
  if (baseDeliveryFee <= 0) return 0;
  if (totalParticipants <= 1) return Math.ceil(baseDeliveryFee);
  return Math.ceil(baseDeliveryFee / totalParticipants);
}

/**
 * Computes delivery fee split and proportional group discount across all orders in a pool.
 */
export function calculatePoolPricing(
  input: PoolPricingInput
): PoolPricingSummary {
  const {
    baseDeliveryFee,
    minGroupDiscountThreshold,
    groupDiscountAmount,
    orders,
  } = input;

  const totalParticipants = orders.length;
  const totalFoodSubtotal = orders.reduce(
    (sum, order) => sum + Math.max(0, Math.round(order.foodSubtotal)),
    0
  );

  const deliverySharePerParticipant = calculateSplitDeliveryFee(
    baseDeliveryFee,
    Math.max(1, totalParticipants)
  );

  const isDiscountUnlocked =
    totalParticipants > 0 &&
    groupDiscountAmount > 0 &&
    totalFoodSubtotal >= minGroupDiscountThreshold;

  const amountToDiscountThreshold = Math.max(
    0,
    minGroupDiscountThreshold - totalFoodSubtotal
  );

  if (totalParticipants === 0) {
    return {
      totalParticipants: 0,
      totalFoodSubtotal: 0,
      deliverySharePerParticipant,
      isDiscountUnlocked: false,
      totalDiscountApplied: 0,
      amountToDiscountThreshold,
      orders: [],
    };
  }

  // Compute proportional raw discount shares and distribute integer rounding remainder cleanly.
  const effectivePoolDiscount = isDiscountUnlocked
    ? Math.min(groupDiscountAmount, totalFoodSubtotal)
    : 0;

  const rawShares = orders.map((order) => {
    const safeSubtotal = Math.max(0, Math.round(order.foodSubtotal));
    if (!isDiscountUnlocked || totalFoodSubtotal <= 0) {
      return { id: order.id, foodSubtotal: safeSubtotal, floorShare: 0, remainder: 0 };
    }
    const exact = (safeSubtotal / totalFoodSubtotal) * effectivePoolDiscount;
    const floorShare = Math.min(safeSubtotal, Math.floor(exact));
    return {
      id: order.id,
      foodSubtotal: safeSubtotal,
      floorShare,
      remainder: exact - Math.floor(exact),
    };
  });

  let remainingDiscount =
    effectivePoolDiscount -
    rawShares.reduce((sum, item) => sum + item.floorShare, 0);

  if (remainingDiscount > 0) {
    const sortedIndices = rawShares
      .map((item, idx) => ({ idx, remainder: item.remainder }))
      .sort((a, b) => b.remainder - a.remainder)
      .map((entry) => entry.idx);

    for (const idx of sortedIndices) {
      if (remainingDiscount <= 0) break;
      const item = rawShares[idx];
      if (item.floorShare < item.foodSubtotal) {
        item.floorShare += 1;
        remainingDiscount -= 1;
      }
    }
  }

  const computedOrders: PoolSplitResultOrder[] = rawShares.map((item) => {
    const discountShare = item.floorShare;
    const finalTotal = Math.max(
      0,
      item.foodSubtotal + deliverySharePerParticipant - discountShare
    );
    return {
      id: item.id,
      foodSubtotal: item.foodSubtotal,
      deliveryShare: deliverySharePerParticipant,
      discountShare,
      finalTotal,
    };
  });

  const totalDiscountApplied = computedOrders.reduce(
    (sum, item) => sum + item.discountShare,
    0
  );

  return {
    totalParticipants,
    totalFoodSubtotal,
    deliverySharePerParticipant,
    isDiscountUnlocked,
    totalDiscountApplied,
    amountToDiscountThreshold,
    orders: computedOrders,
  };
}

/**
 * Generates a deterministic or random 3-character pickup code like "B42".
 */
export function generatePickupCode(prefixLetter = "B"): string {
  const letter = (prefixLetter.replace(/[^A-Za-z]/g, "").toUpperCase() || "C")[0];
  const digits = Math.floor(10 + Math.random() * 90);
  return `${letter}${digits}`;
}
