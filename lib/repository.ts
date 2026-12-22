import type { Prisma } from "@prisma/client";
import { getPrismaClient } from "@/lib/prisma";
import { getMockStore } from "@/lib/mock-data";
import { calculatePoolPricing, generatePickupCode } from "@/lib/pricing";
import type {
  DemandLog,
  HostelZone,
  MenuItem,
  OrderPool,
  OrderPoolWithDetails,
  PaymentStatus,
  PoolOrder,
  PoolOrderItem,
  PoolStatus,
  Restaurant,
  RestaurantWithMenu,
  User,
} from "@/types";

const ZONE_PICKUP_POINTS: Record<HostelZone, string> = {
  GATE_A: "Gate A",
  GATE_B: "Gate B",
  GATE_C: "Gate C",
};

export const POOL_STATUS_SEQUENCE: readonly PoolStatus[] = [
  "OPEN",
  "LOCKED",
  "PREPARING",
  "AT_PICKUP",
  "DELIVERED",
];

const DEMO_USER_DIRECTORY: Record<string, { name: string; email: string }> = {
  "user-vishnu": { name: "Vishnu S", email: "vishnu@campus.edu" },
  "user-sim-rohan": { name: "Rohan Kapoor", email: "rohan.kapoor@campus.edu" },
  "user-sim-ananya": { name: "Ananya Iyer", email: "ananya.iyer@campus.edu" },
  "user-sim-kabir": { name: "Kabir Sharma", email: "kabir.sharma@campus.edu" },
  "user-sim-meera": { name: "Meera Joshi", email: "meera.joshi@campus.edu" },
  "user-sim-devika": { name: "Devika Patel", email: "devika.patel@campus.edu" },
};

async function ensurePrismaDemoUser(
  tx: Prisma.TransactionClient,
  userId: string,
  hostelZone: HostelZone
): Promise<void> {
  const profile = DEMO_USER_DIRECTORY[userId];
  if (!profile) return;

  await tx.user.upsert({
    where: { id: userId },
    update: { hostelZone },
    create: {
      id: userId,
      name: profile.name,
      email: profile.email,
      hostelZone,
      role: "STUDENT",
    },
  });
}

function ensureMockDemoUser(
  users: User[],
  userId: string,
  hostelZone: HostelZone
): User | undefined {
  const existing = users.find((u) => u.id === userId);
  if (existing) return existing;

  const profile = DEMO_USER_DIRECTORY[userId];
  if (!profile) return undefined;

  const created: User = {
    id: userId,
    name: profile.name,
    email: profile.email,
    hostelZone,
    role: "STUDENT",
    createdAt: new Date().toISOString(),
  };
  users.push(created);
  return created;
}

const DB_COOLDOWN_MS = 60_000;
let dbUnavailableUntil = 0;
let hasLoggedFallback = false;

async function withDbFallback<T>(
  dbOperation: (prisma: NonNullable<ReturnType<typeof getPrismaClient>>) => Promise<T>,
  fallbackOperation: () => T | Promise<T>
): Promise<T> {
  const prisma = getPrismaClient();
  if (!prisma || Date.now() < dbUnavailableUntil) {
    return fallbackOperation();
  }

  try {
    return await dbOperation(prisma);
  } catch (error) {
    dbUnavailableUntil = Date.now() + DB_COOLDOWN_MS;
    if (!hasLoggedFallback) {
      hasLoggedFallback = true;
      console.warn(
        "[CampusBite Repository] PostgreSQL unreachable; falling back to in-memory seed store.",
        error instanceof Error ? error.message : error
      );
    }
    return fallbackOperation();
  }
}

function hydratePoolDetails(
  pool: OrderPool,
  restaurant: Restaurant,
  ordersWithUsers: Array<PoolOrder & { user: User }>
): OrderPoolWithDetails {
  const pricing = calculatePoolPricing({
    baseDeliveryFee: restaurant.baseDeliveryFee,
    minGroupDiscountThreshold: restaurant.minGroupDiscountThreshold,
    groupDiscountAmount: restaurant.groupDiscountAmount,
    orders: ordersWithUsers.map((o) => ({
      id: o.id,
      foodSubtotal: o.foodSubtotal,
    })),
  });

  return {
    ...pool,
    restaurant,
    orders: ordersWithUsers,
    totalFoodSubtotal: pricing.totalFoodSubtotal,
    participantCount: pricing.totalParticipants,
    currentDeliveryShare: pricing.deliverySharePerParticipant,
    discountUnlocked: pricing.isDiscountUnlocked,
    totalDiscountApplied: pricing.totalDiscountApplied,
    amountToDiscountThreshold: pricing.amountToDiscountThreshold,
  };
}

function toIso(date: Date | string): string {
  return date instanceof Date ? date.toISOString() : date;
}

function mapPrismaPoolToDetails(rawPool: {
  id: string;
  restaurantId: string;
  hostelZone: HostelZone;
  pickupPoint: string;
  status: OrderPool["status"];
  maxParticipants: number;
  expiresAt: Date;
  createdAt: Date;
  restaurant: Restaurant;
  orders: Array<{
    id: string;
    poolId: string;
    userId: string;
    items: Prisma.JsonValue;
    foodSubtotal: number;
    deliveryShare: number;
    discountShare: number;
    finalTotal: number;
    pickupCode: string;
    paymentStatus: PaymentStatus;
    createdAt: Date;
    user: {
      id: string;
      name: string;
      email: string;
      hostelZone: HostelZone;
      role: User["role"];
      createdAt: Date;
    };
  }>;
}): OrderPoolWithDetails {
  const mappedOrders: Array<PoolOrder & { user: User }> = rawPool.orders.map(
    (order) => ({
      id: order.id,
      poolId: order.poolId,
      userId: order.userId,
      items: (Array.isArray(order.items) ? order.items : []) as unknown as PoolOrderItem[],
      foodSubtotal: order.foodSubtotal,
      deliveryShare: order.deliveryShare,
      discountShare: order.discountShare,
      finalTotal: order.finalTotal,
      pickupCode: order.pickupCode,
      paymentStatus: order.paymentStatus,
      createdAt: toIso(order.createdAt),
      user: {
        ...order.user,
        createdAt: toIso(order.user.createdAt),
      },
    })
  );

  return hydratePoolDetails(
    {
      id: rawPool.id,
      restaurantId: rawPool.restaurantId,
      hostelZone: rawPool.hostelZone,
      pickupPoint: rawPool.pickupPoint,
      status: rawPool.status,
      maxParticipants: rawPool.maxParticipants,
      expiresAt: toIso(rawPool.expiresAt),
      createdAt: toIso(rawPool.createdAt),
    },
    rawPool.restaurant,
    mappedOrders
  );
}

export type RestaurantSourceFilter = "all" | "campus" | "outside";

export async function getRestaurants(
  cuisine?: string,
  search?: string,
  source: RestaurantSourceFilter = "all"
): Promise<RestaurantWithMenu[]> {
  const normalizedCuisine = cuisine?.trim();
  const normalizedSearch = search?.trim().toLowerCase();

  return withDbFallback(
    async (prisma) => {
      const rows = await prisma.restaurant.findMany({
        where: {
          ...(source === "campus"
            ? { isOnCampus: true }
            : source === "outside"
              ? { isOnCampus: false }
              : {}),
          ...(normalizedCuisine && normalizedCuisine !== "All"
            ? { cuisine: { equals: normalizedCuisine, mode: "insensitive" } }
            : {}),
          ...(normalizedSearch
            ? {
                OR: [
                  { name: { contains: normalizedSearch, mode: "insensitive" } },
                  { cuisine: { contains: normalizedSearch, mode: "insensitive" } },
                  { description: { contains: normalizedSearch, mode: "insensitive" } },
                  { campusLocation: { contains: normalizedSearch, mode: "insensitive" } },
                ],
              }
            : {}),
        },
        include: {
          menuItems: {
            where: { isAvailable: true },
            orderBy: { category: "asc" },
          },
        },
        orderBy: [{ isOnCampus: "desc" }, { rating: "desc" }],
      });
      return rows;
    },
    () => {
      const store = getMockStore();
      return store.restaurants
        .filter((restaurant) => {
          if (source === "campus" && !restaurant.isOnCampus) return false;
          if (source === "outside" && restaurant.isOnCampus) return false;
          if (
            normalizedCuisine &&
            normalizedCuisine !== "All" &&
            restaurant.cuisine.toLowerCase() !== normalizedCuisine.toLowerCase()
          ) {
            return false;
          }
          if (normalizedSearch) {
            const haystack = `${restaurant.name} ${restaurant.cuisine} ${restaurant.description} ${restaurant.campusLocation ?? ""}`.toLowerCase();
            if (!haystack.includes(normalizedSearch)) return false;
          }
          return true;
        })
        .sort(
          (a, b) =>
            Number(Boolean(b.isOnCampus)) - Number(Boolean(a.isOnCampus)) ||
            b.rating - a.rating
        )
        .map((restaurant) => ({
          ...restaurant,
          menuItems: store.menuItems.filter(
            (item) => item.restaurantId === restaurant.id && item.isAvailable
          ),
        }));
    }
  );
}

export async function getRestaurantById(
  id: string
): Promise<RestaurantWithMenu | null> {
  return withDbFallback(
    async (prisma) => {
      const row = await prisma.restaurant.findUnique({
        where: { id },
        include: {
          menuItems: {
            orderBy: [{ category: "asc" }, { price: "asc" }],
          },
        },
      });
      return row;
    },
    () => {
      const store = getMockStore();
      const restaurant = store.restaurants.find((r) => r.id === id);
      if (!restaurant) return null;
      return {
        ...restaurant,
        menuItems: store.menuItems
          .filter((item) => item.restaurantId === restaurant.id)
          .sort((a, b) => a.category.localeCompare(b.category) || a.price - b.price),
      };
    }
  );
}

export async function getActivePoolsByZone(
  zone: HostelZone
): Promise<OrderPoolWithDetails[]> {
  const now = new Date();

  return withDbFallback(
    async (prisma) => {
      const pools = await prisma.orderPool.findMany({
        where: {
          hostelZone: zone,
          status: "OPEN",
          expiresAt: { gt: now },
        },
        include: {
          restaurant: true,
          orders: {
            include: { user: true },
            orderBy: { createdAt: "asc" },
          },
        },
        orderBy: { expiresAt: "asc" },
      });

      return pools.map(mapPrismaPoolToDetails);
    },
    () => {
      const store = getMockStore();
      const nowMs = Date.now();
      return store.orderPools
        .filter(
          (pool) =>
            pool.hostelZone === zone &&
            pool.status === "OPEN" &&
            new Date(pool.expiresAt).getTime() > nowMs
        )
        .sort(
          (a, b) =>
            new Date(a.expiresAt).getTime() - new Date(b.expiresAt).getTime()
        )
        .map((pool) => {
          const restaurant = store.restaurants.find(
            (r) => r.id === pool.restaurantId
          )!;
          const orders = store.poolOrders
            .filter((o) => o.poolId === pool.id)
            .sort(
              (a, b) =>
                new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
            )
            .map((order) => ({
              ...order,
              user: store.users.find((u) => u.id === order.userId)!,
            }));
          return hydratePoolDetails(pool, restaurant, orders);
        });
    }
  );
}

export async function getPoolById(
  id: string
): Promise<OrderPoolWithDetails | null> {
  return withDbFallback(
    async (prisma) => {
      const pool = await prisma.orderPool.findUnique({
        where: { id },
        include: {
          restaurant: true,
          orders: {
            include: { user: true },
            orderBy: { createdAt: "asc" },
          },
        },
      });
      return pool ? mapPrismaPoolToDetails(pool) : null;
    },
    () => {
      const store = getMockStore();
      const pool = store.orderPools.find((p) => p.id === id);
      if (!pool) return null;
      const restaurant = store.restaurants.find(
        (r) => r.id === pool.restaurantId
      );
      if (!restaurant) return null;
      const orders = store.poolOrders
        .filter((o) => o.poolId === pool.id)
        .sort(
          (a, b) =>
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        )
        .map((order) => ({
          ...order,
          user: store.users.find((u) => u.id === order.userId)!,
        }));
      return hydratePoolDetails(pool, restaurant, orders);
    }
  );
}

export interface CreateOrderPoolInput {
  restaurantId: string;
  hostelZone: HostelZone;
  pickupPoint?: string;
  maxParticipants?: number;
  durationMinutes?: number;
  initialOrder?: {
    userId: string;
    items: PoolOrderItem[];
    paymentStatus?: PaymentStatus;
  };
}

export async function createOrderPool(
  input: CreateOrderPoolInput
): Promise<OrderPoolWithDetails> {
  const {
    restaurantId,
    hostelZone,
    pickupPoint = ZONE_PICKUP_POINTS[hostelZone],
    maxParticipants = 6,
    durationMinutes = 15,
    initialOrder,
  } = input;

  const expiresAt = new Date(Date.now() + durationMinutes * 60 * 1000);

  return withDbFallback(
    async (prisma) => {
      const { createdPoolId, createdOrderId } = await prisma.$transaction(
        async (tx) => {
          const restaurant = await tx.restaurant.findUnique({
            where: { id: restaurantId },
          });
          if (!restaurant) {
            throw new Error(`Restaurant not found: ${restaurantId}`);
          }

          const pool = await tx.orderPool.create({
            data: {
              restaurantId,
              hostelZone,
              pickupPoint,
              status: "OPEN",
              maxParticipants,
              expiresAt,
            },
          });

          let orderId: string | undefined;

          if (initialOrder && initialOrder.items.length > 0) {
            await ensurePrismaDemoUser(tx, initialOrder.userId, hostelZone);

            const foodSubtotal = initialOrder.items.reduce(
              (sum, item) => sum + item.unitPrice * item.qty,
              0
            );
            const pricing = calculatePoolPricing({
              baseDeliveryFee: restaurant.baseDeliveryFee,
              minGroupDiscountThreshold: restaurant.minGroupDiscountThreshold,
              groupDiscountAmount: restaurant.groupDiscountAmount,
              orders: [{ id: "initial", foodSubtotal }],
            });
            const split = pricing.orders[0];

            const created = await tx.poolOrder.create({
              data: {
                poolId: pool.id,
                userId: initialOrder.userId,
                items: initialOrder.items as unknown as Prisma.InputJsonValue,
                foodSubtotal: split.foodSubtotal,
                deliveryShare: split.deliveryShare,
                discountShare: split.discountShare,
                finalTotal: split.finalTotal,
                pickupCode: generatePickupCode(hostelZone.slice(-1)),
                paymentStatus: initialOrder.paymentStatus ?? "PAID",
              },
            });
            orderId = created.id;
          }

          return { createdPoolId: pool.id, createdOrderId: orderId };
        }
      );

      const hydrated = await getPoolById(createdPoolId);
      if (!hydrated) {
        throw new Error("Failed to load newly created pool");
      }
      if (createdOrderId) {
        hydrated.latestOrder = hydrated.orders.find(
          (o) => o.id === createdOrderId
        );
      }
      return hydrated;
    },
    () => {
      const store = getMockStore();
      const restaurant = store.restaurants.find((r) => r.id === restaurantId);
      if (!restaurant) {
        throw new Error(`Restaurant not found: ${restaurantId}`);
      }

      const poolId = `pool-${Date.now().toString(36)}-${Math.random()
        .toString(36)
        .slice(2, 6)}`;
      const nowIso = new Date().toISOString();

      const newPool: OrderPool = {
        id: poolId,
        restaurantId,
        hostelZone,
        pickupPoint,
        status: "OPEN",
        maxParticipants,
        expiresAt: expiresAt.toISOString(),
        createdAt: nowIso,
      };
      store.orderPools.push(newPool);

      const joinedOrders: Array<PoolOrder & { user: User }> = [];

      if (initialOrder && initialOrder.items.length > 0) {
        const user = ensureMockDemoUser(
          store.users,
          initialOrder.userId,
          hostelZone
        );
        if (!user) {
          throw new Error(`User not found: ${initialOrder.userId}`);
        }

        const foodSubtotal = initialOrder.items.reduce(
          (sum, item) => sum + item.unitPrice * item.qty,
          0
        );
        const orderId = `po-${Date.now().toString(36)}-${Math.random()
          .toString(36)
          .slice(2, 6)}`;
        const pricing = calculatePoolPricing({
          baseDeliveryFee: restaurant.baseDeliveryFee,
          minGroupDiscountThreshold: restaurant.minGroupDiscountThreshold,
          groupDiscountAmount: restaurant.groupDiscountAmount,
          orders: [{ id: orderId, foodSubtotal }],
        });
        const split = pricing.orders[0];

        const order: PoolOrder = {
          id: orderId,
          poolId,
          userId: initialOrder.userId,
          items: initialOrder.items,
          foodSubtotal: split.foodSubtotal,
          deliveryShare: split.deliveryShare,
          discountShare: split.discountShare,
          finalTotal: split.finalTotal,
          pickupCode: generatePickupCode(hostelZone.slice(-1)),
          paymentStatus: initialOrder.paymentStatus ?? "PAID",
          createdAt: nowIso,
        };
        store.poolOrders.push(order);
        joinedOrders.push({ ...order, user });
      }

      const details = hydratePoolDetails(newPool, restaurant, joinedOrders);
      if (joinedOrders.length > 0) {
        details.latestOrder = joinedOrders[joinedOrders.length - 1];
      }
      return details;
    }
  );
}

export interface JoinOrderPoolInput {
  poolId: string;
  userId: string;
  items: PoolOrderItem[];
  paymentStatus?: PaymentStatus;
}

export async function joinOrderPool(
  input: JoinOrderPoolInput
): Promise<OrderPoolWithDetails>;
export async function joinOrderPool(
  poolId: string,
  userId: string,
  items: PoolOrderItem[],
  paymentStatus?: PaymentStatus
): Promise<OrderPoolWithDetails>;
export async function joinOrderPool(
  inputOrPoolId: JoinOrderPoolInput | string,
  maybeUserId?: string,
  maybeItems?: PoolOrderItem[],
  maybePaymentStatus?: PaymentStatus
): Promise<OrderPoolWithDetails> {
  const {
    poolId,
    userId,
    items,
    paymentStatus = "PAID",
  } = typeof inputOrPoolId === "string"
    ? {
        poolId: inputOrPoolId,
        userId: maybeUserId ?? "user-vishnu",
        items: maybeItems ?? [],
        paymentStatus: maybePaymentStatus ?? "PAID",
      }
    : inputOrPoolId;

  if (!items.length) {
    throw new Error("Cannot join pool with an empty order");
  }

  const newFoodSubtotal = items.reduce(
    (sum, item) => sum + item.unitPrice * item.qty,
    0
  );

  return withDbFallback(
    async (prisma) => {
      const createdOrderId = await prisma.$transaction(async (tx) => {
        const pool = await tx.orderPool.findUnique({
          where: { id: poolId },
          include: {
            restaurant: true,
            orders: true,
          },
        });

        if (!pool) {
          throw new Error(`OrderPool not found: ${poolId}`);
        }
        if (pool.status !== "OPEN") {
          throw new Error("This group pool is no longer open");
        }
        if (pool.expiresAt.getTime() <= Date.now()) {
          throw new Error("This group pool has expired");
        }
        if (pool.orders.length >= pool.maxParticipants) {
          throw new Error("This group pool is already full");
        }

        await ensurePrismaDemoUser(tx, userId, pool.hostelZone);

        const createdOrder = await tx.poolOrder.create({
          data: {
            poolId,
            userId,
            items: items as unknown as Prisma.InputJsonValue,
            foodSubtotal: newFoodSubtotal,
            deliveryShare: 0,
            discountShare: 0,
            finalTotal: newFoodSubtotal,
            pickupCode: generatePickupCode(pool.hostelZone.slice(-1)),
            paymentStatus,
          },
        });

        const allOrders = [
          ...pool.orders.map((o) => ({
            id: o.id,
            foodSubtotal: o.foodSubtotal,
          })),
          { id: createdOrder.id, foodSubtotal: newFoodSubtotal },
        ];

        const pricing = calculatePoolPricing({
          baseDeliveryFee: pool.restaurant.baseDeliveryFee,
          minGroupDiscountThreshold:
            pool.restaurant.minGroupDiscountThreshold,
          groupDiscountAmount: pool.restaurant.groupDiscountAmount,
          orders: allOrders,
        });

        await Promise.all(
          pricing.orders.map((split) =>
            tx.poolOrder.update({
              where: { id: split.id },
              data: {
                deliveryShare: split.deliveryShare,
                discountShare: split.discountShare,
                finalTotal: split.finalTotal,
              },
            })
          )
        );

        return createdOrder.id;
      });

      const updated = await getPoolById(poolId);
      if (!updated) {
        throw new Error("Failed to reload updated pool");
      }
      updated.latestOrder = updated.orders.find((o) => o.id === createdOrderId);
      return updated;
    },
    () => {
      const store = getMockStore();
      const pool = store.orderPools.find((p) => p.id === poolId);
      if (!pool) {
        throw new Error(`OrderPool not found: ${poolId}`);
      }
      if (pool.status !== "OPEN") {
        throw new Error("This group pool is no longer open");
      }
      if (new Date(pool.expiresAt).getTime() <= Date.now()) {
        throw new Error("This group pool has expired");
      }

      const existingOrders = store.poolOrders.filter((o) => o.poolId === poolId);
      if (existingOrders.length >= pool.maxParticipants) {
        throw new Error("This group pool is already full");
      }

      const restaurant = store.restaurants.find(
        (r) => r.id === pool.restaurantId
      );
      if (!restaurant) {
        throw new Error(`Restaurant not found: ${pool.restaurantId}`);
      }

      const user = ensureMockDemoUser(store.users, userId, pool.hostelZone);
      if (!user) {
        throw new Error(`User not found: ${userId}`);
      }

      const newOrderId = `po-${Date.now().toString(36)}-${Math.random()
        .toString(36)
        .slice(2, 6)}`;

      const newOrder: PoolOrder = {
        id: newOrderId,
        poolId,
        userId,
        items,
        foodSubtotal: newFoodSubtotal,
        deliveryShare: 0,
        discountShare: 0,
        finalTotal: newFoodSubtotal,
        pickupCode: generatePickupCode(pool.hostelZone.slice(-1)),
        paymentStatus,
        createdAt: new Date().toISOString(),
      };
      store.poolOrders.push(newOrder);

      const poolOrders = store.poolOrders.filter((o) => o.poolId === poolId);
      const pricing = calculatePoolPricing({
        baseDeliveryFee: restaurant.baseDeliveryFee,
        minGroupDiscountThreshold: restaurant.minGroupDiscountThreshold,
        groupDiscountAmount: restaurant.groupDiscountAmount,
        orders: poolOrders.map((o) => ({
          id: o.id,
          foodSubtotal: o.foodSubtotal,
        })),
      });

      for (const order of poolOrders) {
        const split = pricing.orders.find((s) => s.id === order.id);
        if (split) {
          order.deliveryShare = split.deliveryShare;
          order.discountShare = split.discountShare;
          order.finalTotal = split.finalTotal;
        }
      }

      const hydratedOrders = poolOrders
        .sort(
          (a, b) =>
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        )
        .map((order) => ({
          ...order,
          user: store.users.find((u) => u.id === order.userId)!,
        }));

      const details = hydratePoolDetails(pool, restaurant, hydratedOrders);
      details.latestOrder = hydratedOrders.find((o) => o.id === newOrderId);
      return details;
    }
  );
}

export async function getDemandLogs(zone?: HostelZone): Promise<DemandLog[]> {
  return withDbFallback(
    async (prisma) => {
      return prisma.demandLog.findMany({
        where: zone ? { hostelZone: zone } : undefined,
        orderBy: [{ dayOfWeek: "asc" }, { hour: "asc" }],
      });
    },
    () => {
      const store = getMockStore();
      return store.demandLogs
        .filter((log) => (!zone ? true : log.hostelZone === zone))
        .sort((a, b) => a.dayOfWeek - b.dayOfWeek || a.hour - b.hour);
    }
  );
}

export async function getMenuItemsByRestaurant(
  restaurantId: string
): Promise<MenuItem[]> {
  return withDbFallback(
    async (prisma) => {
      return prisma.menuItem.findMany({
        where: { restaurantId, isAvailable: true },
        orderBy: [{ category: "asc" }, { price: "asc" }],
      });
    },
    () => {
      const store = getMockStore();
      return store.menuItems
        .filter((item) => item.restaurantId === restaurantId && item.isAvailable)
        .sort((a, b) => a.category.localeCompare(b.category) || a.price - b.price);
    }
  );
}

export async function getUsers(): Promise<User[]> {
  return withDbFallback(
    async (prisma) => {
      const rows = await prisma.user.findMany({
        orderBy: { createdAt: "asc" },
      });
      return rows.map((u) => ({
        ...u,
        createdAt: toIso(u.createdAt),
      }));
    },
    () => {
      return [...getMockStore().users];
    }
  );
}

export async function advancePoolStatus(
  poolId: string,
  explicitStatus?: PoolStatus
): Promise<OrderPoolWithDetails> {
  return withDbFallback(
    async (prisma) => {
      const existing = await prisma.orderPool.findUnique({
        where: { id: poolId },
      });
      if (!existing) {
        throw new Error(`OrderPool not found: ${poolId}`);
      }

      const nextStatus: PoolStatus =
        explicitStatus ??
        POOL_STATUS_SEQUENCE[
          Math.min(
            POOL_STATUS_SEQUENCE.length - 1,
            POOL_STATUS_SEQUENCE.indexOf(existing.status) + 1
          )
        ];

      await prisma.orderPool.update({
        where: { id: poolId },
        data: { status: nextStatus },
      });

      const updated = await getPoolById(poolId);
      if (!updated) {
        throw new Error(`OrderPool not found: ${poolId}`);
      }
      return updated;
    },
    () => {
      const store = getMockStore();
      const pool = store.orderPools.find((p) => p.id === poolId);
      if (!pool) {
        throw new Error(`OrderPool not found: ${poolId}`);
      }

      const nextStatus: PoolStatus =
        explicitStatus ??
        POOL_STATUS_SEQUENCE[
          Math.min(
            POOL_STATUS_SEQUENCE.length - 1,
            POOL_STATUS_SEQUENCE.indexOf(pool.status) + 1
          )
        ];

      pool.status = nextStatus;

      const restaurant = store.restaurants.find(
        (r) => r.id === pool.restaurantId
      );
      if (!restaurant) {
        throw new Error(`Restaurant not found: ${pool.restaurantId}`);
      }

      const orders = store.poolOrders
        .filter((o) => o.poolId === pool.id)
        .sort(
          (a, b) =>
            new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
        )
        .map((order) => ({
          ...order,
          user: store.users.find((u) => u.id === order.userId)!,
        }));

      return hydratePoolDetails(pool, restaurant, orders);
    }
  );
}
