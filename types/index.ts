export type Role = "STUDENT" | "RESTAURANT_ADMIN";

export type HostelZone = "GATE_A" | "GATE_B" | "GATE_C";

export type HostelZoneName = "Gate A" | "Gate B" | "Gate C";

export interface HostelZoneInfo {
  id: string;
  code: HostelZone;
  name: HostelZoneName;
  shortName: string;
  deliveryPoint: string;
  campusArea: string;
}

export type PoolStatus =
  | "OPEN"
  | "LOCKED"
  | "PREPARING"
  | "AT_PICKUP"
  | "DELIVERED";

export type PaymentStatus = "PENDING" | "PAID" | "REFUNDED";

export interface User {
  id: string;
  name: string;
  email: string;
  hostelZone: HostelZone;
  role: Role;
  createdAt: string;
}

export interface Restaurant {
  id: string;
  name: string;
  cuisine: string;
  description: string;
  imageUrl: string;
  rating: number;
  prepTimeMins: number;
  distanceKm: number;
  baseDeliveryFee: number;
  minGroupDiscountThreshold: number;
  groupDiscountAmount: number;
  isOpen: boolean;
  isOnCampus?: boolean;
  campusLocation?: string | null;
}

export interface MenuItem {
  id: string;
  restaurantId: string;
  name: string;
  description: string;
  price: number;
  isVeg: boolean;
  category: string;
  imageUrl: string;
  isAvailable: boolean;
}

export interface RestaurantWithMenu extends Restaurant {
  menuItems: MenuItem[];
}

export interface PoolOrderItem {
  menuItemId: string;
  name: string;
  qty: number;
  unitPrice: number;
}

export interface PoolOrder {
  id: string;
  poolId: string;
  userId: string;
  items: PoolOrderItem[];
  foodSubtotal: number;
  deliveryShare: number;
  discountShare: number;
  finalTotal: number;
  pickupCode: string;
  paymentStatus: PaymentStatus;
  createdAt: string;
  user?: User;
}

export interface OrderPool {
  id: string;
  restaurantId: string;
  hostelZone: HostelZone;
  pickupPoint: string;
  status: PoolStatus;
  maxParticipants: number;
  expiresAt: string;
  createdAt: string;
  restaurant?: Restaurant;
  orders?: PoolOrder[];
}

export interface OrderPoolWithDetails extends OrderPool {
  restaurant: Restaurant;
  orders: Array<PoolOrder & { user: User }>;
  latestOrder?: PoolOrder & { user: User };
  totalFoodSubtotal: number;
  participantCount: number;
  currentDeliveryShare: number;
  discountUnlocked: boolean;
  totalDiscountApplied: number;
  amountToDiscountThreshold: number;
}

export interface DemandLog {
  id: string;
  dayOfWeek: number;
  hour: number;
  hostelZone: HostelZone;
  orderCount: number;
  topCuisine: string;
  isExamWeek: boolean;
}
