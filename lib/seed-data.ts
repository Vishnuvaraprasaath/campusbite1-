import type {
  DemandLog,
  HostelZone,
  MenuItem,
  OrderPool,
  PoolOrder,
  PoolOrderItem,
  Restaurant,
  User,
} from "@/types";
import { calculatePoolPricing } from "@/lib/pricing";

export const SEED_DATA_VERSION = "2026-12-21-campus-stores-v2";

export interface SeedDataset {
  users: User[];
  restaurants: Restaurant[];
  menuItems: MenuItem[];
  orderPools: OrderPool[];
  poolOrders: PoolOrder[];
  demandLogs: DemandLog[];
}

const HOSTEL_PICKUP_POINTS: Record<HostelZone, string> = {
  GATE_A: "Gate A",
  GATE_B: "Gate B",
  GATE_C: "Gate C",
};

const ALL_ZONES: HostelZone[] = ["GATE_A", "GATE_B", "GATE_C"];

function buildOrderItems(
  menuItems: MenuItem[],
  picks: Array<{ id: string; qty: number }>
): { items: PoolOrderItem[]; foodSubtotal: number } {
  const items: PoolOrderItem[] = [];
  let foodSubtotal = 0;

  for (const pick of picks) {
    const found = menuItems.find((item) => item.id === pick.id);
    if (!found) continue;
    items.push({
      menuItemId: found.id,
      name: found.name,
      qty: pick.qty,
      unitPrice: found.price,
    });
    foodSubtotal += found.price * pick.qty;
  }

  return { items, foodSubtotal };
}

function generateDemandLogs(): DemandLog[] {
  const logs: DemandLog[] = [];

  const getCuisineForHour = (hour: number, day: number): string => {
    if (hour >= 11 && hour <= 14) {
      return day % 2 === 0 ? "Biryani" : "South Indian";
    }
    if (hour >= 16 && hour <= 19) {
      return hour === 17 ? "Snacks" : "Fast Food";
    }
    if (hour >= 20 || hour <= 2) {
      if (hour === 22 || hour === 23) return "Pizza";
      return day % 3 === 0 ? "Biryani" : "Snacks";
    }
    return "South Indian";
  };

  const getBaseCount = (hour: number, day: number, zoneIdx: number): number => {
    const isWeekend = day === 0 || day === 5 || day === 6;
    const zoneFactor = zoneIdx === 0 ? 1.15 : zoneIdx === 2 ? 1.08 : 0.94;

    let base = 4;
    if (hour >= 12 && hour <= 14) {
      base = 24; // Lunch rush
    } else if (hour >= 17 && hour <= 19) {
      base = 21; // Evening snacks
    } else if (hour >= 20 && hour <= 23) {
      base = 30; // Dinner & late-night cravings
    } else if (hour === 0 || hour === 1) {
      base = 18; // Midnight cravings
    } else if (hour >= 8 && hour <= 10) {
      base = 12; // Morning tiffin
    } else {
      base = 3; // Quiet hours
    }

    const weekendBoost = isWeekend ? 1.18 : 1.0;
    const deterministicJitter = ((day * 7 + hour * 3 + zoneIdx * 5) % 6) - 2;
    return Math.max(1, Math.round(base * zoneFactor * weekendBoost + deterministicJitter));
  };

  // 7 days x 24 hours = 168 regular records across campus zones
  for (let dayOfWeek = 0; dayOfWeek < 7; dayOfWeek++) {
    for (let hour = 0; hour < 24; hour++) {
      const zoneIdx = (dayOfWeek + hour) % ALL_ZONES.length;
      const hostelZone = ALL_ZONES[zoneIdx];
      logs.push({
        id: `dlog-reg-${dayOfWeek}-${hour}`,
        dayOfWeek,
        hour,
        hostelZone,
        orderCount: getBaseCount(hour, dayOfWeek, zoneIdx),
        topCuisine: getCuisineForHour(hour, dayOfWeek),
        isExamWeek: false,
      });
    }
  }

  // 28 boosted exam-week late-night craving records (8 PM - 1 AM slots across 7 days)
  const examHours = [21, 22, 23, 0];
  for (let dayOfWeek = 0; dayOfWeek < 7; dayOfWeek++) {
    for (const hour of examHours) {
      const zoneIdx = (dayOfWeek + hour) % ALL_ZONES.length;
      const hostelZone = ALL_ZONES[zoneIdx];
      const regularBase = getBaseCount(hour, dayOfWeek, zoneIdx);
      logs.push({
        id: `dlog-exam-${dayOfWeek}-${hour}`,
        dayOfWeek,
        hour,
        hostelZone,
        orderCount: Math.round(regularBase * 1.95) + 8,
        topCuisine: hour === 22 ? "Pizza" : hour === 0 ? "Snacks" : "Biryani",
        isExamWeek: true,
      });
    }
  }

  return logs;
}

/**
 * Builds the deterministic CampusBite dataset with fresh relative timestamps.
 */
export function buildSeedDataset(nowMs: number = Date.now()): SeedDataset {
  const createdBaseIso = new Date(nowMs - 4 * 60 * 1000).toISOString();

  const users: User[] = [
    {
      id: "user-arjun",
      name: "Arjun Mehta",
      email: "arjun.mehta@campus.edu",
      hostelZone: "GATE_A",
      role: "STUDENT",
      createdAt: new Date(nowMs - 14 * 24 * 3600 * 1000).toISOString(),
    },
    {
      id: "user-priya",
      name: "Priya Nair",
      email: "priya.nair@campus.edu",
      hostelZone: "GATE_A",
      role: "STUDENT",
      createdAt: new Date(nowMs - 10 * 24 * 3600 * 1000).toISOString(),
    },
    {
      id: "user-karthik",
      name: "Karthik Rao",
      email: "karthik.rao@campus.edu",
      hostelZone: "GATE_B",
      role: "STUDENT",
      createdAt: new Date(nowMs - 8 * 24 * 3600 * 1000).toISOString(),
    },
    {
      id: "user-sneha",
      name: "Sneha Verma",
      email: "sneha.verma@campus.edu",
      hostelZone: "GATE_C",
      role: "STUDENT",
      createdAt: new Date(nowMs - 5 * 24 * 3600 * 1000).toISOString(),
    },
  ];

  const restaurants: Restaurant[] = [
    {
      id: "rest-biryani-house",
      name: "Biryani House",
      cuisine: "Biryani",
      description:
        "Slow-cooked Hyderabadi dum biryanis, fragrant basmati, and rich kebabs packed hot for hostel squads.",
      imageUrl: "/images/restaurants/biryani-house.jpg",
      rating: 4.7,
      prepTimeMins: 25,
      distanceKm: 1.8,
      baseDeliveryFee: 60,
      minGroupDiscountThreshold: 800,
      groupDiscountAmount: 150,
      isOpen: true,
      isOnCampus: false,
      campusLocation: null,
    },
    {
      id: "rest-midnight-pizza",
      name: "Midnight Pizza Co.",
      cuisine: "Pizza",
      description:
        "Hand-stretched wood-fired sourdough pizzas, garlic knots, and molten cheese dips till 2 AM.",
      imageUrl: "/images/restaurants/midnight-pizza.jpg",
      rating: 4.6,
      prepTimeMins: 22,
      distanceKm: 1.4,
      baseDeliveryFee: 50,
      minGroupDiscountThreshold: 700,
      groupDiscountAmount: 120,
      isOpen: true,
      isOnCampus: false,
      campusLocation: null,
    },
    {
      id: "rest-south-indian-tiffin",
      name: "South Indian Tiffin",
      cuisine: "South Indian",
      description:
        "Crisp ghee roast dosas, fluffy idli vadas, and piping hot filter coffee straight from the tawa.",
      imageUrl: "/images/restaurants/south-indian-tiffin.jpg",
      rating: 4.8,
      prepTimeMins: 15,
      distanceKm: 0.9,
      baseDeliveryFee: 40,
      minGroupDiscountThreshold: 450,
      groupDiscountAmount: 80,
      isOpen: true,
      isOnCampus: false,
      campusLocation: null,
    },
    {
      id: "rest-burger-barn",
      name: "Burger Barn",
      cuisine: "Fast Food",
      description:
        "Juicy smash burgers, peri-peri fries, and thick cold brews built for study breaks.",
      imageUrl: "/images/restaurants/burger-barn.jpg",
      rating: 4.5,
      prepTimeMins: 20,
      distanceKm: 2.1,
      baseDeliveryFee: 55,
      minGroupDiscountThreshold: 600,
      groupDiscountAmount: 100,
      isOpen: true,
      isOnCampus: false,
      campusLocation: null,
    },
    {
      id: "rest-chai-rolls",
      name: "Chai & Rolls",
      cuisine: "Snacks",
      description:
        "Flaky Kolkata kathi rolls, crispy samosas, and steaming kulhad masala chai outside campus gate.",
      imageUrl: "/images/restaurants/chai-rolls.jpg",
      rating: 4.7,
      prepTimeMins: 12,
      distanceKm: 0.6,
      baseDeliveryFee: 35,
      minGroupDiscountThreshold: 350,
      groupDiscountAmount: 70,
      isOpen: true,
      isOnCampus: false,
      campusLocation: null,
    },

    // On-Campus Food Stores (8 outlets)
    {
      id: "rest-cafeteria-shop-1",
      name: "Cafeteria · Shop 1",
      cuisine: "Meals & Bowls",
      description:
        "Hot campus-style fried rice, hakka noodles, and crispy Indo-Chinese bowls inside the main Cafeteria.",
      imageUrl: "/images/restaurants/campus-meals.jpg",
      rating: 4.6,
      prepTimeMins: 10,
      distanceKm: 0.3,
      baseDeliveryFee: 15,
      minGroupDiscountThreshold: 280,
      groupDiscountAmount: 45,
      isOpen: true,
      isOnCampus: true,
      campusLocation: "Cafeteria",
    },
    {
      id: "rest-cafeteria-shop-2",
      name: "Cafeteria · Shop 2",
      cuisine: "South Indian",
      description:
        "Fresh tawa dosas, steaming idli-vada plates, and quick lunch thalis served all day at the Cafeteria.",
      imageUrl: "/images/restaurants/south-indian-tiffin.jpg",
      rating: 4.7,
      prepTimeMins: 8,
      distanceKm: 0.3,
      baseDeliveryFee: 15,
      minGroupDiscountThreshold: 250,
      groupDiscountAmount: 40,
      isOpen: true,
      isOnCampus: true,
      campusLocation: "Cafeteria",
    },
    {
      id: "rest-cafeteria-shop-3",
      name: "Cafeteria · Shop 3",
      cuisine: "Beverages & Shakes",
      description:
        "Chilled cold coffee, Oreo shakes, fresh watermelon juice, and brownies right inside the Cafeteria.",
      imageUrl: "/images/restaurants/campus-beverages.jpg",
      rating: 4.5,
      prepTimeMins: 6,
      distanceKm: 0.3,
      baseDeliveryFee: 15,
      minGroupDiscountThreshold: 220,
      groupDiscountAmount: 35,
      isOpen: true,
      isOnCampus: true,
      campusLocation: "Cafeteria",
    },
    {
      id: "rest-shivam-canteen",
      name: "Shivam Canteen",
      cuisine: "Snacks",
      description:
        "Popular AS Block snacks canteen serving hot samosa chaat, stuffed parathas, Maggi, and ginger chai.",
      imageUrl: "/images/restaurants/chai-rolls.jpg",
      rating: 4.8,
      prepTimeMins: 8,
      distanceKm: 0.2,
      baseDeliveryFee: 15,
      minGroupDiscountThreshold: 240,
      groupDiscountAmount: 40,
      isOpen: true,
      isOnCampus: true,
      campusLocation: "Snacks Canteen · AS Block",
    },
    {
      id: "rest-kasthuri-bakes",
      name: "Kasthuri Bakes",
      cuisine: "Bakery & Puffs",
      description:
        "Freshly baked flaky veg & paneer puffs, chicken rolls, and cream pastries at AS Block Snacks Canteen.",
      imageUrl: "/images/restaurants/campus-bakery.jpg",
      rating: 4.7,
      prepTimeMins: 6,
      distanceKm: 0.2,
      baseDeliveryFee: 15,
      minGroupDiscountThreshold: 220,
      groupDiscountAmount: 40,
      isOpen: true,
      isOnCampus: true,
      campusLocation: "Snacks Canteen · AS Block",
    },
    {
      id: "rest-smily-snacks",
      name: "Smily Snacks",
      cuisine: "Snacks",
      description:
        "Cheese corn Maggi, crispy fries, steamed veg momos, and chilled rose milk at AS Block Snacks Canteen.",
      imageUrl: "/images/restaurants/burger-barn.jpg",
      rating: 4.6,
      prepTimeMins: 7,
      distanceKm: 0.2,
      baseDeliveryFee: 15,
      minGroupDiscountThreshold: 220,
      groupDiscountAmount: 35,
      isOpen: true,
      isOnCampus: true,
      campusLocation: "Snacks Canteen · AS Block",
    },
    {
      id: "rest-mech-shop-1",
      name: "Mechanical Block · Shop 1",
      cuisine: "Snacks",
      description:
        "Quick class-break bun maskaa, poha, frankie rolls, and grill sandwiches at the Mechanical Block.",
      imageUrl: "/images/restaurants/campus-meals.jpg",
      rating: 4.5,
      prepTimeMins: 7,
      distanceKm: 0.2,
      baseDeliveryFee: 15,
      minGroupDiscountThreshold: 200,
      groupDiscountAmount: 30,
      isOpen: true,
      isOnCampus: true,
      campusLocation: "Mechanical Block",
    },
    {
      id: "rest-hema-delights",
      name: "Hema Delights",
      cuisine: "Snacks & Sweets",
      description:
        "Warm gulab jamun, kesar badam milk, paneer wraps, and crispy gobi manchurian at Sunflower Block.",
      imageUrl: "/images/restaurants/campus-delights.jpg",
      rating: 4.8,
      prepTimeMins: 8,
      distanceKm: 0.2,
      baseDeliveryFee: 15,
      minGroupDiscountThreshold: 250,
      groupDiscountAmount: 45,
      isOpen: true,
      isOnCampus: true,
      campusLocation: "Sunflower Block",
    },
  ];

  const menuItems: MenuItem[] = [
    // 1. Biryani House
    {
      id: "item-bh-1",
      restaurantId: "rest-biryani-house",
      name: "Hyderabadi Chicken Dum Biryani",
      description: "Saffron basmati rice layered with marinated chicken, mint, and raita.",
      price: 260,
      isVeg: false,
      category: "Mains",
      imageUrl: "/images/restaurants/biryani-house.jpg",
      isAvailable: true,
    },
    {
      id: "item-bh-2",
      restaurantId: "rest-biryani-house",
      name: "Paneer Tikka Subz Biryani",
      description: "Char-grilled paneer cubes cooked in spiced dum masala and basmati.",
      price: 230,
      isVeg: true,
      category: "Mains",
      imageUrl: "/images/restaurants/biryani-house.jpg",
      isAvailable: true,
    },
    {
      id: "item-bh-3",
      restaurantId: "rest-biryani-house",
      name: "Chicken 65 Starters",
      description: "Crispy South-style spiced chicken bites tossed with curry leaves.",
      price: 190,
      isVeg: false,
      category: "Starters",
      imageUrl: "/images/restaurants/biryani-house.jpg",
      isAvailable: true,
    },
    {
      id: "item-bh-4",
      restaurantId: "rest-biryani-house",
      name: "Hostel Feast Biryani Combo",
      description: "Mini dum biryani paired with 2 pieces of galouti kebab and mint chaas.",
      price: 290,
      isVeg: false,
      category: "Combos",
      imageUrl: "/images/restaurants/biryani-house.jpg",
      isAvailable: true,
    },
    {
      id: "item-bh-5",
      restaurantId: "rest-biryani-house",
      name: "Mint Masala Chaas",
      description: "Chilled spiced buttermilk with roasted cumin and fresh coriander.",
      price: 80,
      isVeg: true,
      category: "Beverages",
      imageUrl: "/images/restaurants/biryani-house.jpg",
      isAvailable: true,
    },

    // 2. Midnight Pizza Co.
    {
      id: "item-mp-1",
      restaurantId: "rest-midnight-pizza",
      name: "Classic Burrata Margherita (10\")",
      description: "San Marzano tomato sauce, fresh basil, and creamy mozzarella.",
      price: 250,
      isVeg: true,
      category: "Mains",
      imageUrl: "/images/restaurants/midnight-pizza.jpg",
      isAvailable: true,
    },
    {
      id: "item-mp-2",
      restaurantId: "rest-midnight-pizza",
      name: "Smoky Pepperoni & Jalapeno (10\")",
      description: "Crisp pepperoni slices, pickled jalapenos, and wildflower honey drizzle.",
      price: 290,
      isVeg: false,
      category: "Mains",
      imageUrl: "/images/restaurants/midnight-pizza.jpg",
      isAvailable: true,
    },
    {
      id: "item-mp-3",
      restaurantId: "rest-midnight-pizza",
      name: "Cheesy Pull-Apart Garlic Knots",
      description: "4 warm sourdough knots brushed with roasted garlic herb butter.",
      price: 130,
      isVeg: true,
      category: "Starters",
      imageUrl: "/images/restaurants/midnight-pizza.jpg",
      isAvailable: true,
    },
    {
      id: "item-mp-4",
      restaurantId: "rest-midnight-pizza",
      name: "Late-Night Slice & Coke Combo",
      description: "Two jumbo Margherita slices with spiced potato wedges and cola.",
      price: 240,
      isVeg: true,
      category: "Combos",
      imageUrl: "/images/restaurants/midnight-pizza.jpg",
      isAvailable: true,
    },
    {
      id: "item-mp-5",
      restaurantId: "rest-midnight-pizza",
      name: "Peach Mint Iced Tea",
      description: "Brewed black tea shaken over ice with white peach puree.",
      price: 90,
      isVeg: true,
      category: "Beverages",
      imageUrl: "/images/restaurants/midnight-pizza.jpg",
      isAvailable: true,
    },

    // 3. South Indian Tiffin
    {
      id: "item-si-1",
      restaurantId: "rest-south-indian-tiffin",
      name: "Ghee Roast Masala Dosa",
      description: "Golden crispy dosa stuffed with spiced potato masala and 3 chutneys.",
      price: 130,
      isVeg: true,
      category: "Mains",
      imageUrl: "/images/restaurants/south-indian-tiffin.jpg",
      isAvailable: true,
    },
    {
      id: "item-si-2",
      restaurantId: "rest-south-indian-tiffin",
      name: "Thatte Idli & Medu Vada Plate",
      description: "Two pillowy steamed idlis, crisp medu vada, and hot tiffin sambar.",
      price: 110,
      isVeg: true,
      category: "Starters",
      imageUrl: "/images/restaurants/south-indian-tiffin.jpg",
      isAvailable: true,
    },
    {
      id: "item-si-3",
      restaurantId: "rest-south-indian-tiffin",
      name: "Podi Onion Uttapam",
      description: "Thick fermented rice pancake topped with caramelized onions and gun-powder podi.",
      price: 140,
      isVeg: true,
      category: "Mains",
      imageUrl: "/images/restaurants/south-indian-tiffin.jpg",
      isAvailable: true,
    },
    {
      id: "item-si-4",
      restaurantId: "rest-south-indian-tiffin",
      name: "Breakfast Study Combo",
      description: "Mini masala dosa, 2 idlis, kesari bath, and authentic filter coffee.",
      price: 190,
      isVeg: true,
      category: "Combos",
      imageUrl: "/images/restaurants/south-indian-tiffin.jpg",
      isAvailable: true,
    },
    {
      id: "item-si-5",
      restaurantId: "rest-south-indian-tiffin",
      name: "Madras Filter Coffee",
      description: "Froth-pulled Chikmagalur decoction coffee with farm milk.",
      price: 80,
      isVeg: true,
      category: "Beverages",
      imageUrl: "/images/restaurants/south-indian-tiffin.jpg",
      isAvailable: true,
    },

    // 4. Burger Barn
    {
      id: "item-bb-1",
      restaurantId: "rest-burger-barn",
      name: "Double Cheddar Smash Burger",
      description: "Two seared chicken patties, melted sharp cheddar, and house smoky mayo.",
      price: 230,
      isVeg: false,
      category: "Mains",
      imageUrl: "/images/restaurants/burger-barn.jpg",
      isAvailable: true,
    },
    {
      id: "item-bb-2",
      restaurantId: "rest-burger-barn",
      name: "Crispy Paneer Makhani Burger",
      description: "Panko-crusted paneer slab glazed in spiced makhani slaw on brioche.",
      price: 200,
      isVeg: true,
      category: "Mains",
      imageUrl: "/images/restaurants/burger-barn.jpg",
      isAvailable: true,
    },
    {
      id: "item-bb-3",
      restaurantId: "rest-burger-barn",
      name: "Loaded Peri-Peri Fries",
      description: "Crisp crinkle fries dusted in peri-peri spice with jalapeno cheese dip.",
      price: 140,
      isVeg: true,
      category: "Starters",
      imageUrl: "/images/restaurants/burger-barn.jpg",
      isAvailable: true,
    },
    {
      id: "item-bb-4",
      restaurantId: "rest-burger-barn",
      name: "All-Nighter Burger Meal",
      description: "Double Smash or Paneer Burger with regular fries and cold coffee.",
      price: 280,
      isVeg: true,
      category: "Combos",
      imageUrl: "/images/restaurants/burger-barn.jpg",
      isAvailable: true,
    },
    {
      id: "item-bb-5",
      restaurantId: "rest-burger-barn",
      name: "Belgian Chocolate Thick Shake",
      description: "Creamy dark chocolate milkshake topped with cocoa nibs.",
      price: 120,
      isVeg: true,
      category: "Beverages",
      imageUrl: "/images/restaurants/burger-barn.jpg",
      isAvailable: true,
    },

    // 5. Chai & Rolls
    {
      id: "item-cr-1",
      restaurantId: "rest-chai-rolls",
      name: "Double Egg Chicken Kathi Roll",
      description: "Flaky lachha paratha wrapped around charred chicken tikka and pickled onions.",
      price: 160,
      isVeg: false,
      category: "Mains",
      imageUrl: "/images/restaurants/chai-rolls.jpg",
      isAvailable: true,
    },
    {
      id: "item-cr-2",
      restaurantId: "rest-chai-rolls",
      name: "Paneer Bhurji Mint Roll",
      description: "Spiced scrambled cottage cheese folded in warm paratha with mint chutney.",
      price: 140,
      isVeg: true,
      category: "Mains",
      imageUrl: "/images/restaurants/chai-rolls.jpg",
      isAvailable: true,
    },
    {
      id: "item-cr-3",
      restaurantId: "rest-chai-rolls",
      name: "Crispy Punjabi Samosa Duo",
      description: "Two golden spiced potato-pea samosas with tamarind and green chutneys.",
      price: 85,
      isVeg: true,
      category: "Starters",
      imageUrl: "/images/restaurants/chai-rolls.jpg",
      isAvailable: true,
    },
    {
      id: "item-cr-4",
      restaurantId: "rest-chai-rolls",
      name: "Hostel Chai & Roll Combo",
      description: "Any signature kathi roll paired with 2 steaming cups of ginger cardamom chai.",
      price: 210,
      isVeg: true,
      category: "Combos",
      imageUrl: "/images/restaurants/chai-rolls.jpg",
      isAvailable: true,
    },
    {
      id: "item-cr-5",
      restaurantId: "rest-chai-rolls",
      name: "Adrak Elaichi Kulhad Chai (2 Cups)",
      description: "Freshly brewed Assam tea simmered with crushed ginger and cardamom.",
      price: 80,
      isVeg: true,
      category: "Beverages",
      imageUrl: "/images/restaurants/chai-rolls.jpg",
      isAvailable: true,
    },

    // 6. Cafeteria · Shop 1
    {
      id: "item-c1-1",
      restaurantId: "rest-cafeteria-shop-1",
      name: "Veg Schezwan Fried Rice",
      description: "Wok-tossed basmati rice with crunchy veggies and tangy schezwan spice.",
      price: 70,
      isVeg: true,
      category: "Mains",
      imageUrl: "/images/restaurants/campus-meals.jpg",
      isAvailable: true,
    },
    {
      id: "item-c1-2",
      restaurantId: "rest-cafeteria-shop-1",
      name: "Paneer Hakka Noodles",
      description: "Street-style hakka noodles tossed with grilled paneer strips and bell peppers.",
      price: 85,
      isVeg: true,
      category: "Mains",
      imageUrl: "/images/restaurants/campus-meals.jpg",
      isAvailable: true,
    },
    {
      id: "item-c1-3",
      restaurantId: "rest-cafeteria-shop-1",
      name: "Chilli Chicken Dry",
      description: "Crispy diced chicken tossed in soy, green chilli, and garlic sauce.",
      price: 110,
      isVeg: false,
      category: "Starters",
      imageUrl: "/images/restaurants/campus-meals.jpg",
      isAvailable: true,
    },
    {
      id: "item-c1-4",
      restaurantId: "rest-cafeteria-shop-1",
      name: "Fried Rice & Chilli Paneer Combo",
      description: "Full veg fried rice bowl served with spicy chilli paneer gravy.",
      price: 105,
      isVeg: true,
      category: "Combos",
      imageUrl: "/images/restaurants/campus-meals.jpg",
      isAvailable: true,
    },
    {
      id: "item-c1-5",
      restaurantId: "rest-cafeteria-shop-1",
      name: "Fresh Lime Mint Soda",
      description: "Sparkling chilled lemon soda with crushed mint leaves.",
      price: 30,
      isVeg: true,
      category: "Beverages",
      imageUrl: "/images/restaurants/campus-meals.jpg",
      isAvailable: true,
    },

    // 7. Cafeteria · Shop 2
    {
      id: "item-c2-1",
      restaurantId: "rest-cafeteria-shop-2",
      name: "Cafeteria Masala Dosa",
      description: "Crisp golden dosa with spiced potato filling, coconut chutney, and sambar.",
      price: 55,
      isVeg: true,
      category: "Mains",
      imageUrl: "/images/restaurants/south-indian-tiffin.jpg",
      isAvailable: true,
    },
    {
      id: "item-c2-2",
      restaurantId: "rest-cafeteria-shop-2",
      name: "Idli Vada Plate (2+1)",
      description: "Two fluffy steamed idlis and one crispy medu vada with hot sambar.",
      price: 40,
      isVeg: true,
      category: "Starters",
      imageUrl: "/images/restaurants/south-indian-tiffin.jpg",
      isAvailable: true,
    },
    {
      id: "item-c2-3",
      restaurantId: "rest-cafeteria-shop-2",
      name: "Campus Veg Meals Thali",
      description: "Steamed rice, chapati, sambar, rasam, poriyal, curd, and appalam.",
      price: 85,
      isVeg: true,
      category: "Combos",
      imageUrl: "/images/restaurants/south-indian-tiffin.jpg",
      isAvailable: true,
    },
    {
      id: "item-c2-4",
      restaurantId: "rest-cafeteria-shop-2",
      name: "Ghee Plain Roast",
      description: "Crispy golden roast dosa brushed with aromatic cow ghee.",
      price: 45,
      isVeg: true,
      category: "Mains",
      imageUrl: "/images/restaurants/south-indian-tiffin.jpg",
      isAvailable: true,
    },
    {
      id: "item-c2-5",
      restaurantId: "rest-cafeteria-shop-2",
      name: "Hot Filter Coffee",
      description: "Traditional brass-tumbler filter coffee brewed fresh.",
      price: 25,
      isVeg: true,
      category: "Beverages",
      imageUrl: "/images/restaurants/south-indian-tiffin.jpg",
      isAvailable: true,
    },

    // 8. Cafeteria · Shop 3
    {
      id: "item-c3-1",
      restaurantId: "rest-cafeteria-shop-3",
      name: "Classic Iced Cold Coffee",
      description: "Double-shot espresso blended creamy with vanilla ice cream and cocoa.",
      price: 55,
      isVeg: true,
      category: "Beverages",
      imageUrl: "/images/restaurants/campus-beverages.jpg",
      isAvailable: true,
    },
    {
      id: "item-c3-2",
      restaurantId: "rest-cafeteria-shop-3",
      name: "Oreo Crumble Thick Shake",
      description: "Rich chocolate milkshake spun with crushed Oreo cookies.",
      price: 75,
      isVeg: true,
      category: "Beverages",
      imageUrl: "/images/restaurants/campus-beverages.jpg",
      isAvailable: true,
    },
    {
      id: "item-c3-3",
      restaurantId: "rest-cafeteria-shop-3",
      name: "Fresh Watermelon Juice",
      description: "Cold-pressed sweet watermelon juice with a pinch of chaat masala.",
      price: 45,
      isVeg: true,
      category: "Beverages",
      imageUrl: "/images/restaurants/campus-beverages.jpg",
      isAvailable: true,
    },
    {
      id: "item-c3-4",
      restaurantId: "rest-cafeteria-shop-3",
      name: "Warm Fudge Brownie",
      description: "Gooey dark chocolate walnut brownie served warm.",
      price: 65,
      isVeg: true,
      category: "Starters",
      imageUrl: "/images/restaurants/campus-beverages.jpg",
      isAvailable: true,
    },
    {
      id: "item-c3-5",
      restaurantId: "rest-cafeteria-shop-3",
      name: "Brownie & Cold Coffee Combo",
      description: "Fudge brownie paired with a tall glass of iced cold coffee.",
      price: 105,
      isVeg: true,
      category: "Combos",
      imageUrl: "/images/restaurants/campus-beverages.jpg",
      isAvailable: true,
    },

    // 9. Shivam Canteen (AS Block)
    {
      id: "item-sc-1",
      restaurantId: "rest-shivam-canteen",
      name: "Samosa Chole Chaat",
      description: "Crushed crisp samosas topped with spicy chole, dahi, and tamarind chutney.",
      price: 40,
      isVeg: true,
      category: "Starters",
      imageUrl: "/images/restaurants/chai-rolls.jpg",
      isAvailable: true,
    },
    {
      id: "item-sc-2",
      restaurantId: "rest-shivam-canteen",
      name: "Aloo Paratha with Curd",
      description: "Two homestyle stuffed potato parathas served with butter, curd, and pickle.",
      price: 60,
      isVeg: true,
      category: "Mains",
      imageUrl: "/images/restaurants/chai-rolls.jpg",
      isAvailable: true,
    },
    {
      id: "item-sc-3",
      restaurantId: "rest-shivam-canteen",
      name: "Masala Bread Omelette",
      description: "Two-egg spiced omelette folded with toasted sandwich bread and green chutney.",
      price: 45,
      isVeg: false,
      category: "Mains",
      imageUrl: "/images/restaurants/chai-rolls.jpg",
      isAvailable: true,
    },
    {
      id: "item-sc-4",
      restaurantId: "rest-shivam-canteen",
      name: "AS Block Break Combo",
      description: "Hot masala Maggi bowl paired with two cups of adrak elaichi chai.",
      price: 65,
      isVeg: true,
      category: "Combos",
      imageUrl: "/images/restaurants/chai-rolls.jpg",
      isAvailable: true,
    },
    {
      id: "item-sc-5",
      restaurantId: "rest-shivam-canteen",
      name: "Cutting Ginger Chai",
      description: "Steaming strong ginger masala tea brewed fresh every 15 minutes.",
      price: 15,
      isVeg: true,
      category: "Beverages",
      imageUrl: "/images/restaurants/chai-rolls.jpg",
      isAvailable: true,
    },

    // 10. Kasthuri Bakes (AS Block)
    {
      id: "item-kb-1",
      restaurantId: "rest-kasthuri-bakes",
      name: "Crispy Veg Puff",
      description: "Golden flaky puff pastry stuffed with spiced mixed veggies and potatoes.",
      price: 25,
      isVeg: true,
      category: "Starters",
      imageUrl: "/images/restaurants/campus-bakery.jpg",
      isAvailable: true,
    },
    {
      id: "item-kb-2",
      restaurantId: "rest-kasthuri-bakes",
      name: "Paneer Masala Puff",
      description: "Buttery layered puff pastry loaded with tandoori-spiced paneer.",
      price: 35,
      isVeg: true,
      category: "Starters",
      imageUrl: "/images/restaurants/campus-bakery.jpg",
      isAvailable: true,
    },
    {
      id: "item-kb-3",
      restaurantId: "rest-kasthuri-bakes",
      name: "Chicken Bakery Roll",
      description: "Soft baked bun roll packed with peppery shredded chicken filling.",
      price: 65,
      isVeg: false,
      category: "Mains",
      imageUrl: "/images/restaurants/campus-bakery.jpg",
      isAvailable: true,
    },
    {
      id: "item-kb-4",
      restaurantId: "rest-kasthuri-bakes",
      name: "Black Forest Pastry",
      description: "Classic layered chocolate sponge with whipped cream and dark chocolate shavings.",
      price: 55,
      isVeg: true,
      category: "Combos",
      imageUrl: "/images/restaurants/campus-bakery.jpg",
      isAvailable: true,
    },
    {
      id: "item-kb-5",
      restaurantId: "rest-kasthuri-bakes",
      name: "Sweet Butter Bun & Coffee",
      description: "Warm toasted bakery bun with whipped butter and hot coffee.",
      price: 45,
      isVeg: true,
      category: "Beverages",
      imageUrl: "/images/restaurants/campus-bakery.jpg",
      isAvailable: true,
    },

    // 11. Smily Snacks (AS Block)
    {
      id: "item-ss-1",
      restaurantId: "rest-smily-snacks",
      name: "Cheese Corn Maggi",
      description: "Hot masala noodles topped with melted cheddar and sweet golden corn.",
      price: 60,
      isVeg: true,
      category: "Mains",
      imageUrl: "/images/restaurants/burger-barn.jpg",
      isAvailable: true,
    },
    {
      id: "item-ss-2",
      restaurantId: "rest-smily-snacks",
      name: "Steamed Veg Momos (6 pcs)",
      description: "Juicy cabbage-carrot dumplings served with fiery red garlic chutney.",
      price: 65,
      isVeg: true,
      category: "Starters",
      imageUrl: "/images/restaurants/burger-barn.jpg",
      isAvailable: true,
    },
    {
      id: "item-ss-3",
      restaurantId: "rest-smily-snacks",
      name: "Crispy Peri-Peri Fries",
      description: "Golden French fries tossed in peri-peri seasoning with mayo dip.",
      price: 55,
      isVeg: true,
      category: "Starters",
      imageUrl: "/images/restaurants/burger-barn.jpg",
      isAvailable: true,
    },
    {
      id: "item-ss-4",
      restaurantId: "rest-smily-snacks",
      name: "Momos & Rose Milk Combo",
      description: "Six hot veg momos paired with chilled creamy rose milk.",
      price: 90,
      isVeg: true,
      category: "Combos",
      imageUrl: "/images/restaurants/burger-barn.jpg",
      isAvailable: true,
    },
    {
      id: "item-ss-5",
      restaurantId: "rest-smily-snacks",
      name: "Chilled Rose Milk",
      description: "Sweet chilled milk infused with fragrant rose syrup and sabja seeds.",
      price: 35,
      isVeg: true,
      category: "Beverages",
      imageUrl: "/images/restaurants/burger-barn.jpg",
      isAvailable: true,
    },

    // 12. Mechanical Block · Shop 1
    {
      id: "item-mb-1",
      restaurantId: "rest-mech-shop-1",
      name: "Bombay Cheese Grill Sandwich",
      description: "Three-layer toasted sandwich loaded with mint chutney, potato, and cheese.",
      price: 65,
      isVeg: true,
      category: "Mains",
      imageUrl: "/images/restaurants/campus-meals.jpg",
      isAvailable: true,
    },
    {
      id: "item-mb-2",
      restaurantId: "rest-mech-shop-1",
      name: "Veg Frankie Roll",
      description: "Soft roti wrapped around spicy aloo-paneer masala and crunchy onions.",
      price: 55,
      isVeg: true,
      category: "Mains",
      imageUrl: "/images/restaurants/campus-meals.jpg",
      isAvailable: true,
    },
    {
      id: "item-mb-3",
      restaurantId: "rest-mech-shop-1",
      name: "Kanda Poha Plate",
      description: "Light flattened rice tempered with mustard seeds, peanuts, and sev.",
      price: 35,
      isVeg: true,
      category: "Starters",
      imageUrl: "/images/restaurants/campus-meals.jpg",
      isAvailable: true,
    },
    {
      id: "item-mb-4",
      restaurantId: "rest-mech-shop-1",
      name: "Bun Maskaa & Chai Combo",
      description: "Toasted soft bun with salted butter and a hot cup of masala chai.",
      price: 35,
      isVeg: true,
      category: "Combos",
      imageUrl: "/images/restaurants/campus-meals.jpg",
      isAvailable: true,
    },
    {
      id: "item-mb-5",
      restaurantId: "rest-mech-shop-1",
      name: "Lemon Iced Tea",
      description: "Refreshing chilled brewed iced tea with zesty lemon.",
      price: 35,
      isVeg: true,
      category: "Beverages",
      imageUrl: "/images/restaurants/campus-meals.jpg",
      isAvailable: true,
    },

    // 13. Hema Delights (Sunflower Block)
    {
      id: "item-hd-1",
      restaurantId: "rest-hema-delights",
      name: "Paneer Tikka Wrap",
      description: "Smoky marinated paneer cubes wrapped with mint mayo and crisp slaw.",
      price: 80,
      isVeg: true,
      category: "Mains",
      imageUrl: "/images/restaurants/campus-delights.jpg",
      isAvailable: true,
    },
    {
      id: "item-hd-2",
      restaurantId: "rest-hema-delights",
      name: "Crispy Gobi Manchurian",
      description: "Crunchy cauliflower florets tossed in sweet-spicy Manchurian glaze.",
      price: 75,
      isVeg: true,
      category: "Starters",
      imageUrl: "/images/restaurants/campus-delights.jpg",
      isAvailable: true,
    },
    {
      id: "item-hd-3",
      restaurantId: "rest-hema-delights",
      name: "Hot Gulab Jamun (2 pcs)",
      description: "Melt-in-mouth khoya dumplings soaked in warm cardamom saffron syrup.",
      price: 40,
      isVeg: true,
      category: "Starters",
      imageUrl: "/images/restaurants/campus-delights.jpg",
      isAvailable: true,
    },
    {
      id: "item-hd-4",
      restaurantId: "rest-hema-delights",
      name: "Sunflower Special Snack Combo",
      description: "Paneer Tikka Wrap paired with 2 warm gulab jamuns and badam milk.",
      price: 110,
      isVeg: true,
      category: "Combos",
      imageUrl: "/images/restaurants/campus-delights.jpg",
      isAvailable: true,
    },
    {
      id: "item-hd-5",
      restaurantId: "rest-hema-delights",
      name: "Kesar Badam Milk",
      description: "Chilled saffron almond milk topped with crushed pistachios.",
      price: 45,
      isVeg: true,
      category: "Beverages",
      imageUrl: "/images/restaurants/campus-delights.jpg",
      isAvailable: true,
    },
  ];

  // 2 active OPEN pools at GATE_A, 2 at GATE_B, and 2 at GATE_C
  const orderPools: OrderPool[] = [
    {
      id: "pool-gate-a-biryani",
      restaurantId: "rest-biryani-house",
      hostelZone: "GATE_A",
      pickupPoint: HOSTEL_PICKUP_POINTS.GATE_A,
      status: "OPEN",
      maxParticipants: 6,
      expiresAt: new Date(nowMs + 9 * 60 * 1000).toISOString(),
      createdAt: createdBaseIso,
    },
    {
      id: "pool-gate-a-pizza",
      restaurantId: "rest-midnight-pizza",
      hostelZone: "GATE_A",
      pickupPoint: HOSTEL_PICKUP_POINTS.GATE_A,
      status: "OPEN",
      maxParticipants: 6,
      expiresAt: new Date(nowMs + 6 * 60 * 1000).toISOString(),
      createdAt: createdBaseIso,
    },
    {
      id: "pool-gate-a-shivam",
      restaurantId: "rest-shivam-canteen",
      hostelZone: "GATE_A",
      pickupPoint: HOSTEL_PICKUP_POINTS.GATE_A,
      status: "OPEN",
      maxParticipants: 6,
      expiresAt: new Date(nowMs + 12 * 60 * 1000).toISOString(),
      createdAt: createdBaseIso,
    },
    {
      id: "pool-gate-b-chai",
      restaurantId: "rest-chai-rolls",
      hostelZone: "GATE_B",
      pickupPoint: HOSTEL_PICKUP_POINTS.GATE_B,
      status: "OPEN",
      maxParticipants: 6,
      expiresAt: new Date(nowMs + 14 * 60 * 1000).toISOString(),
      createdAt: createdBaseIso,
    },
    {
      id: "pool-gate-b-burger",
      restaurantId: "rest-burger-barn",
      hostelZone: "GATE_B",
      pickupPoint: HOSTEL_PICKUP_POINTS.GATE_B,
      status: "OPEN",
      maxParticipants: 6,
      expiresAt: new Date(nowMs + 8 * 60 * 1000).toISOString(),
      createdAt: createdBaseIso,
    },
    {
      id: "pool-gate-c-tiffin",
      restaurantId: "rest-south-indian-tiffin",
      hostelZone: "GATE_C",
      pickupPoint: HOSTEL_PICKUP_POINTS.GATE_C,
      status: "OPEN",
      maxParticipants: 6,
      expiresAt: new Date(nowMs + 11 * 60 * 1000).toISOString(),
      createdAt: createdBaseIso,
    },
    {
      id: "pool-gate-c-pizza",
      restaurantId: "rest-midnight-pizza",
      hostelZone: "GATE_C",
      pickupPoint: HOSTEL_PICKUP_POINTS.GATE_C,
      status: "OPEN",
      maxParticipants: 6,
      expiresAt: new Date(nowMs + 13 * 60 * 1000).toISOString(),
      createdAt: createdBaseIso,
    },
    {
      id: "pool-gate-c-cafeteria",
      restaurantId: "rest-cafeteria-shop-1",
      hostelZone: "GATE_C",
      pickupPoint: HOSTEL_PICKUP_POINTS.GATE_C,
      status: "OPEN",
      maxParticipants: 6,
      expiresAt: new Date(nowMs + 10 * 60 * 1000).toISOString(),
      createdAt: createdBaseIso,
    },
  ];

  // Raw pre-joined PoolOrders (split pricing computed below via calculatePoolPricing)
  const rawOrderSpecs: Array<{
    id: string;
    poolId: string;
    userId: string;
    pickupCode: string;
    picks: Array<{ id: string; qty: number }>;
  }> = [
    // Pool 1: Biryani House (Gate A) - 3 participants, crosses ₹800 threshold
    {
      id: "po-bh-1",
      poolId: "pool-gate-a-biryani",
      userId: "user-arjun",
      pickupCode: "A14",
      picks: [
        { id: "item-bh-1", qty: 1 },
        { id: "item-bh-5", qty: 1 },
      ], // 260 + 80 = 340
    },
    {
      id: "po-bh-2",
      poolId: "pool-gate-a-biryani",
      userId: "user-priya",
      pickupCode: "A27",
      picks: [{ id: "item-bh-2", qty: 1 }], // 230
    },
    {
      id: "po-bh-3",
      poolId: "pool-gate-a-biryani",
      userId: "user-sneha",
      pickupCode: "A38",
      picks: [{ id: "item-bh-4", qty: 1 }], // 290 (total = 860 >= 800!)
    },

    // Pool 2: Midnight Pizza Co. (Gate A) - 2 participants, ₹70 away from ₹700 threshold
    {
      id: "po-mp-1",
      poolId: "pool-gate-a-pizza",
      userId: "user-priya",
      pickupCode: "A19",
      picks: [
        { id: "item-mp-1", qty: 1 },
        { id: "item-mp-5", qty: 1 },
      ], // 250 + 90 = 340
    },
    {
      id: "po-mp-2",
      poolId: "pool-gate-a-pizza",
      userId: "user-arjun",
      pickupCode: "A42",
      picks: [{ id: "item-mp-2", qty: 1 }], // 290 (total = 630)
    },

    // Pool 3: Chai & Rolls (Gate B) - 2 participants, crosses ₹350 threshold
    {
      id: "po-cr-1",
      poolId: "pool-gate-b-chai",
      userId: "user-karthik",
      pickupCode: "B11",
      picks: [{ id: "item-cr-4", qty: 1 }], // 210
    },
    {
      id: "po-cr-2",
      poolId: "pool-gate-b-chai",
      userId: "user-priya",
      pickupCode: "B25",
      picks: [
        { id: "item-cr-2", qty: 1 },
        { id: "item-cr-3", qty: 1 },
      ], // 140 + 85 = 225 (total = 435 >= 350!)
    },

    // Pool 4: Burger Barn (Gate B) - 2 participants
    {
      id: "po-bb-1",
      poolId: "pool-gate-b-burger",
      userId: "user-karthik",
      pickupCode: "B21",
      picks: [{ id: "item-bb-4", qty: 1 }], // 280
    },
    {
      id: "po-bb-2",
      poolId: "pool-gate-b-burger",
      userId: "user-arjun",
      pickupCode: "B48",
      picks: [{ id: "item-bb-2", qty: 1 }], // 200 (total = 480)
    },

    // Pool 5: South Indian Tiffin (Gate C) - 2 participants
    {
      id: "po-si-1",
      poolId: "pool-gate-c-tiffin",
      userId: "user-sneha",
      pickupCode: "C16",
      picks: [{ id: "item-si-4", qty: 1 }], // 190
    },
    {
      id: "po-si-2",
      poolId: "pool-gate-c-tiffin",
      userId: "user-karthik",
      pickupCode: "C33",
      picks: [
        { id: "item-si-1", qty: 1 },
        { id: "item-si-5", qty: 1 },
      ], // 130 + 80 = 210 (total = 400)
    },

    // Pool 6: Midnight Pizza Co. (Gate C) - 2 participants for Girls Hostel late-night craving
    {
      id: "po-gc-1",
      poolId: "pool-gate-c-pizza",
      userId: "user-sneha",
      pickupCode: "C52",
      picks: [{ id: "item-mp-4", qty: 1 }], // 240
    },
    {
      id: "po-gc-2",
      poolId: "pool-gate-c-pizza",
      userId: "user-priya",
      pickupCode: "C64",
      picks: [
        { id: "item-mp-1", qty: 1 },
        { id: "item-mp-3", qty: 1 },
      ], // 250 + 130 = 380 (total = 620)
    },

    // Pool 7: Shivam Canteen (On-Campus AS Block -> Gate A) - 2 participants
    {
      id: "po-sc-1",
      poolId: "pool-gate-a-shivam",
      userId: "user-arjun",
      pickupCode: "A55",
      picks: [
        { id: "item-sc-2", qty: 1 },
        { id: "item-sc-4", qty: 1 },
      ], // 60 + 65 = 125
    },
    {
      id: "po-sc-2",
      poolId: "pool-gate-a-shivam",
      userId: "user-priya",
      pickupCode: "A67",
      picks: [
        { id: "item-sc-1", qty: 2 },
        { id: "item-sc-3", qty: 1 },
      ], // 80 + 45 = 125 (total = 250 >= 240!)
    },

    // Pool 8: Cafeteria Shop 1 (On-Campus -> Gate C) - 2 participants
    {
      id: "po-caf-1",
      poolId: "pool-gate-c-cafeteria",
      userId: "user-sneha",
      pickupCode: "C71",
      picks: [
        { id: "item-c1-4", qty: 1 },
        { id: "item-c1-5", qty: 1 },
      ], // 105 + 30 = 135
    },
    {
      id: "po-caf-2",
      poolId: "pool-gate-c-cafeteria",
      userId: "user-karthik",
      pickupCode: "C84",
      picks: [{ id: "item-c1-3", qty: 1 }], // 110 (total = 245, ₹35 away from ₹45 off!)
    },
  ];

  const poolOrders: PoolOrder[] = [];

  for (const pool of orderPools) {
    const restaurant = restaurants.find((r) => r.id === pool.restaurantId)!;
    const poolRaw = rawOrderSpecs.filter((spec) => spec.poolId === pool.id);
    const built = poolRaw.map((spec) => {
      const { items, foodSubtotal } = buildOrderItems(menuItems, spec.picks);
      return { ...spec, items, foodSubtotal };
    });

    const pricing = calculatePoolPricing({
      baseDeliveryFee: restaurant.baseDeliveryFee,
      minGroupDiscountThreshold: restaurant.minGroupDiscountThreshold,
      groupDiscountAmount: restaurant.groupDiscountAmount,
      orders: built.map((b) => ({ id: b.id, foodSubtotal: b.foodSubtotal })),
    });

    built.forEach((orderSpec, idx) => {
      const split = pricing.orders.find((o) => o.id === orderSpec.id)!;
      poolOrders.push({
        id: orderSpec.id,
        poolId: orderSpec.poolId,
        userId: orderSpec.userId,
        items: orderSpec.items,
        foodSubtotal: split.foodSubtotal,
        deliveryShare: split.deliveryShare,
        discountShare: split.discountShare,
        finalTotal: split.finalTotal,
        pickupCode: orderSpec.pickupCode,
        paymentStatus: "PAID",
        createdAt: new Date(nowMs - (3 - idx) * 60 * 1000).toISOString(),
      });
    });
  }

  return {
    users,
    restaurants,
    menuItems,
    orderPools,
    poolOrders,
    demandLogs: generateDemandLogs(),
  };
}
