import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getStore, setStore } from "../storage";
import { KEYS } from "./keys";
import type { VehicleHealth } from "../../context/types";

const defaultHealth: VehicleHealth = {
  currentOdometer: 0,
  lastOilChangeOdometer: 0,
  lastFuelOdometer: 0,
  tiresStatus: "good",
  brakesStatus: "good",
  lastFuelLiters: 0,
  lastFuelCost: 0,
  fuelPercentage: 0,
};

export function useHealth() {
  return useQuery({
    queryKey: [KEYS.health],
    queryFn: () => getStore<VehicleHealth>(KEYS.health, defaultHealth),
  });
}

export function useUpdateHealth() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<VehicleHealth>) =>
      getStore<VehicleHealth>(KEYS.health, defaultHealth).then((prev) => {
        const next = { ...prev, ...data };
        return setStore(KEYS.health, next).then(() => next);
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: [KEYS.health] }),
  });
}
