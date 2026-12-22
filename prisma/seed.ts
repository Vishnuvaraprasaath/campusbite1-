import { PrismaClient, type Prisma } from "@prisma/client";
import { buildSeedDataset } from "../lib/seed-data";

const prisma = new PrismaClient();

async function main() {
  const dataset = buildSeedDataset(Date.now());

  console.log("Seeding CampusBite PostgreSQL database...");

  // Clear existing data in dependency order for idempotency
  await prisma.$transaction([
    prisma.poolOrder.deleteMany(),
    prisma.orderPool.deleteMany(),
    prisma.menuItem.deleteMany(),
    prisma.restaurant.deleteMany(),
    prisma.user.deleteMany(),
    prisma.demandLog.deleteMany(),
  ]);

  await prisma.user.createMany({
    data: dataset.users.map((user) => ({
      id: user.id,
      name: user.name,
      email: user.email,
      hostelZone: user.hostelZone,
      role: user.role,
      createdAt: new Date(user.createdAt),
    })),
  });

  await prisma.restaurant.createMany({
    data: dataset.restaurants.map((restaurant) => ({
      id: restaurant.id,
      name: restaurant.name,
      cuisine: restaurant.cuisine,
      description: restaurant.description,
      imageUrl: restaurant.imageUrl,
      rating: restaurant.rating,
      prepTimeMins: restaurant.prepTimeMins,
      distanceKm: restaurant.distanceKm,
      baseDeliveryFee: restaurant.baseDeliveryFee,
      minGroupDiscountThreshold: restaurant.minGroupDiscountThreshold,
      groupDiscountAmount: restaurant.groupDiscountAmount,
      isOpen: restaurant.isOpen,
      isOnCampus: restaurant.isOnCampus ?? false,
      campusLocation: restaurant.campusLocation ?? null,
    })),
  });

  await prisma.menuItem.createMany({
    data: dataset.menuItems.map((item) => ({
      id: item.id,
      restaurantId: item.restaurantId,
      name: item.name,
      description: item.description,
      price: item.price,
      isVeg: item.isVeg,
      category: item.category,
      imageUrl: item.imageUrl,
      isAvailable: item.isAvailable,
    })),
  });

  await prisma.orderPool.createMany({
    data: dataset.orderPools.map((pool) => ({
      id: pool.id,
      restaurantId: pool.restaurantId,
      hostelZone: pool.hostelZone,
      pickupPoint: pool.pickupPoint,
      status: pool.status,
      maxParticipants: pool.maxParticipants,
      expiresAt: new Date(pool.expiresAt),
      createdAt: new Date(pool.createdAt),
    })),
  });

  await prisma.poolOrder.createMany({
    data: dataset.poolOrders.map((order) => ({
      id: order.id,
      poolId: order.poolId,
      userId: order.userId,
      items: order.items as unknown as Prisma.InputJsonValue,
      foodSubtotal: order.foodSubtotal,
      deliveryShare: order.deliveryShare,
      discountShare: order.discountShare,
      finalTotal: order.finalTotal,
      pickupCode: order.pickupCode,
      paymentStatus: order.paymentStatus,
      createdAt: new Date(order.createdAt),
    })),
  });

  await prisma.demandLog.createMany({
    data: dataset.demandLogs.map((log) => ({
      id: log.id,
      dayOfWeek: log.dayOfWeek,
      hour: log.hour,
      hostelZone: log.hostelZone,
      orderCount: log.orderCount,
      topCuisine: log.topCuisine,
      isExamWeek: log.isExamWeek,
    })),
  });

  console.log(
    `Seeded ${dataset.restaurants.length} restaurants, ${dataset.menuItems.length} menu items, ${dataset.users.length} users, ${dataset.orderPools.length} active pools, ${dataset.poolOrders.length} pool orders, and ${dataset.demandLogs.length} demand logs.`
  );
}

main()
  .catch((error) => {
    console.error("Failed to seed database:", error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
