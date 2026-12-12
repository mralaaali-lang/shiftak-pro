import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getStore, setStore } from "../storage";
import { KEYS } from "./keys";
import { defaultDailyEarnings } from "../../constants/defaults";
import type { RideOrder } from "../../context/types";
import { getSafeUUID } from "../../lib/uuid";

export function useRides() {
  return useQuery({
    queryKey: [KEYS.rides],
    queryFn: () => getStore<RideOrder[]>(KEYS.rides, []),
  });
}

export function useAddRide() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (order: Omit<RideOrder, "id" | "timestamp">) => {
      const newRide: RideOrder = {
        ...order,
        id: getSafeUUID(),
        timestamp: new Date().toISOString(),
      };
      return getStore<RideOrder[]>(KEYS.rides, []).then((prev) =>
        setStore(KEYS.rides, [newRide, ...prev]).then(() => newRide)
      );
    },
    onMutate: async (order) => {
      await qc.cancelQueries({ queryKey: [KEYS.rides] });
      const previous = qc.getQueryData<RideOrder[]>([KEYS.rides]);
      const optimistic: RideOrder = {
        ...order,
        id: `opt-${Date.now()}`,
        timestamp: new Date().toISOString(),
      };
      qc.setQueryData<RideOrder[]>([KEYS.rides], (old) => [optimistic, ...(old || [])]);
      return { previous };
    },
    onError: (_err, _order, context) => {
      if (context?.previous) qc.setQueryData([KEYS.rides], context.previous);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: [KEYS.rides] });
      qc.invalidateQueries({ queryKey: [KEYS.health] });
      qc.invalidateQueries({ queryKey: [KEYS.dailyEarnings] });
    },
  });
}

export function useDailyEarnings() {
  return useQuery({
    queryKey: [KEYS.dailyEarnings],
    queryFn: () => getStore(KEYS.dailyEarnings, defaultDailyEarnings),
  });
}
