export type AuthStatus = "loading" | "authenticated" | "requires_subscription";
export type UserRole = "driver" | "super-admin" | "manager" | "admin";

export interface AuthState {
  isAuthenticated: boolean;
  isOnboarded: boolean;
  currentUserId: string;
  currentUserRole: UserRole;
  isAuthLoading: boolean;
  authStatus: AuthStatus;
}

export interface SignUpData {
  fullName: string;
  phone: string;
  password: string;
  governorate: string;
  vehicleType: string;
}

export interface UserProfile {
  fullName: string;
  email: string;
  phone: string;
  profileImage: string;
  governorate?: string;
}

export interface VehicleInfo {
  type: "car" | "motorcycle";
  brand: string;
  model: string;
  year: string;
  plateNumber: string;
}

export interface VehicleHealth {
  currentOdometer: number;
  lastOilChangeOdometer: number;
  lastFuelOdometer: number;
  tiresStatus: "good" | "warning" | "critical";
  brakesStatus: "good" | "warning" | "critical";
  lastFuelTime?: string;
  lastFuelLiters: number;
  lastFuelCost: number;
  fuelPercentage: number;
}

export interface MaintenanceRecord {
  id: string;
  type: "oil_change" | "fuel";
  timestamp: string;
  odometerReading: number;
  cost: number;
  detail: string;
  liters?: number;
}

export interface ExpenseEntry {
  id: string;
  timestamp: string;
  category: "maintenance" | "fuel" | "other";
  amount: number;
  description: string;
  shiftId?: number;
}

export interface RideOrder {
  id: string;
  platform: string;
  timestamp: string;
  distanceKM: number;
  fareEGP: number;
  paymentMethod: "cash" | "wallet";
}

export interface PastShift {
  id: string;
  date: string;
  ordersCount: number;
  totalEarnings: number;
  drivenKm: number;
}

export interface ShiftData {
  isActive: boolean;
  startOdometer: number;
  startCash: number;
  appId: string;
  startedAt: number;
}

export interface NotificationEntry {
  id: string;
  type: "fuel" | "oil" | "goal";
  message: string;
  timestamp: string;
  dismissed: boolean;
}

export interface SubscriptionPlan {
  id: string;
  name: string;
  nameAr: string;
  price: number;
  currency: string;
  maxShiftsPerDay: number | null;
  maxShiftsPerMonth?: number | null;
  features: string[];
  premium: boolean;
  popular: boolean;
}

export interface UserSubscription {
  planId: string;
  status: "active" | "expired" | "cancelled" | "trial" | "pending";
  startDate: string;
  endDate: string;
  paymentMethod?: string;
  lastPaymentDate?: string;
}

export interface SubscriptionRequest {
  id: string;
  userId: string;
  userFullName: string;
  userPhone: string;
  walletNumber: string;
  screenshotDataUrl?: string;
  planId: string;
  planName: string;
  amount: number;
  currency: string;
  status: "pending" | "approved" | "rejected";
  createdAt: string;
  reviewedAt?: string;
  reviewedBy?: string;
}

export interface PaymentTransaction {
  id: string;
  userId: string;
  planId: string;
  amount: number;
  currency: string;
  method: string;
  status: "pending" | "completed" | "failed" | "refunded";
  gateway: string;
  gatewayReference?: string;
  timestamp: string;
}

export const SUBSCRIPTION_PLANS: SubscriptionPlan[] = [
  {
    id: "free",
    name: "Free",
    nameAr: "مجاني",
    price: 0,
    currency: "EGP",
    maxShiftsPerDay: null,
    maxShiftsPerMonth: 5,
    features: [
      "5 شفتات تجريبية شهرياً",
      "تسجيل الرحلات الأساسي",
      "التقارير المالية",
      "دعم فني عبر الشات",
    ],
    premium: false,
    popular: false,
  },
  {
    id: "premium_monthly",
    name: "Premium Monthly",
    nameAr: "بريميوم شهري",
    price: 50,
    currency: "EGP",
    maxShiftsPerDay: null,
    maxShiftsPerMonth: null,
    features: [
      "ورديات غير محدودة",
      "شات المساعد الذكي بالذكاء الاصطناعي",
      "شاشة صحة المرككة المتقدمة",
      "تصدير التقارير PDF و Excel",
      "مزامنة سحابية للبيانات",
      "دعم فني متميز 24/7",
      "بدون إعلانات",
    ],
    premium: true,
    popular: true,
  },
];

export interface ProfileChangeRequest {
  id: string;
  subscriberId: string;
  requestedAt: string;
  reviewedAt?: string;
  oldData: {
    fullName: string;
    phone: string;
    email: string;
    vehicleType?: string;
    vehicleBrand?: string;
    vehicleModel?: string;
    vehiclePlateNumber?: string;
    vehicleYear?: string;
  };
  newData: {
    fullName: string;
    phone: string;
    email: string;
    vehicleType?: string;
    vehicleBrand?: string;
    vehicleModel?: string;
    vehiclePlateNumber?: string;
    vehicleYear?: string;
  };
  status: "pending" | "approved" | "rejected";
}

export interface Subscriber {
  id: string;
  phone: string;
  email: string;
  fullName: string;
  isActivated: boolean;
  registeredAt: string;
  lastLogin?: string;
  totalEarnings?: number;
  role?: UserRole;
  vehicleType?: string;
  subscriptionStart?: string;
  subscriptionEnd?: string;
  deletedAt?: string;
}
