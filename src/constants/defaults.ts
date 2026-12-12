import type { VehicleHealth, ShiftData } from "../context/types";

export const defaultHealth: VehicleHealth = {
  currentOdometer: 0, lastOilChangeOdometer: 0, lastFuelOdometer: 0,
  tiresStatus: "good", brakesStatus: "good",
  lastFuelLiters: 0, lastFuelCost: 0, fuelPercentage: 0,
};

export const defaultShift: ShiftData = {
  isActive: false, startOdometer: 0, startCash: 0, appId: "", startedAt: 0,
};

export const defaultDailyEarnings = { total: 0, cash: 0, wallet: 0, tripsCount: 0 };
