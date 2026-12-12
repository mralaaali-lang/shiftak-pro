import { z } from "zod";

export const userProfileSchema = z.object({
  fullName: z.string().min(1, "الاسم مطلوب"),
  email: z.string().email("البريد الإلكتروني غير صحيح"),
  phone: z.string().min(7, "رقم الهاتف مطلوب"),
  profileImage: z.string(),
});

export const vehicleInfoSchema = z.object({
  type: z.enum(["car", "motorcycle"]),
  brand: z.string(),
  model: z.string(),
  year: z.string(),
  plateNumber: z.string(),
});

export const vehicleHealthSchema = z.object({
  currentOdometer: z.number().min(0),
  lastOilChangeOdometer: z.number().min(0),
  lastFuelOdometer: z.number().min(0),
  tiresStatus: z.enum(["good", "warning", "critical"]),
  brakesStatus: z.enum(["good", "warning", "critical"]),
  lastFuelTime: z.string().optional(),
  lastFuelLiters: z.number().min(0),
  lastFuelCost: z.number().min(0),
  fuelPercentage: z.number().min(0).max(100),
});

export const shiftDataSchema = z.object({
  isActive: z.boolean(),
  startOdometer: z.number().min(0),
  startCash: z.number().min(0),
  appId: z.string(),
  startedAt: z.number().min(0),
});

export const rideOrderSchema = z.object({
  id: z.string(),
  platform: z.string(),
  timestamp: z.string(),
  distanceKM: z.number().min(0),
  fareEGP: z.number().min(0),
  paymentMethod: z.enum(["cash", "wallet"]),
});

export const pastShiftSchema = z.object({
  id: z.string(),
  date: z.string(),
  ordersCount: z.number().min(0),
  totalEarnings: z.number().min(0),
  drivenKm: z.number().min(0),
});

export const maintenanceRecordSchema = z.object({
  id: z.string(),
  type: z.enum(["oil_change", "fuel"]),
  timestamp: z.string(),
  odometerReading: z.number().min(0),
  cost: z.number().min(0),
  detail: z.string(),
  liters: z.number().min(0).optional(),
});

export const expenseEntrySchema = z.object({
  id: z.string(),
  timestamp: z.string(),
  category: z.enum(["maintenance", "fuel", "other"]),
  amount: z.number().min(0),
  description: z.string(),
  shiftId: z.number().optional(),
});

export const notificationEntrySchema = z.object({
  id: z.string(),
  type: z.enum(["fuel", "oil", "goal"]),
  message: z.string(),
  timestamp: z.string(),
  dismissed: z.boolean(),
});

export const subscriberSchema = z.object({
  id: z.string(),
  phone: z.string(),
  email: z.string(),
  fullName: z.string(),
  isActivated: z.boolean(),
  registeredAt: z.string(),
  lastLogin: z.string().optional(),
  totalEarnings: z.number().optional(),
  role: z.enum(["driver", "admin", "super-admin"]).optional(),
  vehicleType: z.string().optional(),
  subscriptionStart: z.string().optional(),
  subscriptionEnd: z.string().optional(),
});

export const subscriptionPlanSchema = z.object({
  id: z.string(),
  name: z.string(),
  nameAr: z.string(),
  price: z.number().min(0),
  currency: z.string().default("EGP"),
  maxShiftsPerDay: z.number().min(0).nullable(),
  maxShiftsPerMonth: z.number().min(0).nullable().optional(),
  features: z.array(z.string()),
  premium: z.boolean(),
  popular: z.boolean().default(false),
});

export const userSubscriptionSchema = z.object({
  planId: z.string(),
  status: z.enum(["active", "expired", "cancelled", "trial", "pending"]),
  startDate: z.string(),
  endDate: z.string(),
  paymentMethod: z.string().optional(),
  lastPaymentDate: z.string().optional(),
});

export const paymentTransactionSchema = z.object({
  id: z.string(),
  userId: z.string(),
  planId: z.string(),
  amount: z.number().min(0),
  currency: z.string(),
  method: z.string(),
  status: z.enum(["pending", "completed", "failed", "refunded"]),
  gateway: z.string(),
  gatewayReference: z.string().optional(),
  timestamp: z.string(),
});
