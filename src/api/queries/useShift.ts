import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getStore, setStore } from "../storage";
import { KEYS } from "./keys";
import { defaultShift } from "../../constants/defaults";
import type { ShiftData, PastShift, RideOrder } from "../../context/types";
import { getSafeUUID } from "../../lib/uuid";

export function useShift() {
  return useQuery({
    queryKey: [KEYS.shift],
    queryFn: () => getStore<ShiftData>(KEYS.shift, defaultShift),
  });
}

export function useStartShift() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ odometer, cash, appId, startedAt }: { odometer: number; cash: number; appId: string; startedAt: number }) => {
      const next: ShiftData = { isActive: true, startOdometer: odometer, startCash: cash, appId, startedAt };
      return setStore(KEYS.shift, next).then(() => next);
    },
    onMutate: async (vars) => {
      await qc.cancelQueries({ queryKey: [KEYS.shift] });
      const previous = qc.getQueryData<ShiftData>([KEYS.shift]);
      const next: ShiftData = { isActive: true, startOdometer: vars.odometer, startCash: vars.cash, appId: vars.appId, startedAt: vars.startedAt };
      qc.setQueryData<ShiftData>([KEYS.shift], next);
      return { previous };
    },
    onError: (_err, _vars, context) => {
      if (context?.previous) qc.setQueryData([KEYS.shift], context.previous);
    },
    onSettled: () => qc.invalidateQueries({ queryKey: [KEYS.shift] }),
  });
}

export function useEndShift() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ endOdometer, shift, rides }: { endOdometer: number; shift: ShiftData; rides: RideOrder[] }) => {
      if (endOdometer < shift.startOdometer)
        throw new Error("End odometer cannot be less than start odometer");
      const drivenKm = endOdometer - shift.startOdometer;
      const totalEarnings = rides.reduce((sum, r) => sum + r.fareEGP, 0);
      const newShift: PastShift = {
        id: getSafeUUID(),
        date: new Date().toISOString().split("T")[0],
        ordersCount: rides.length,
        totalEarnings,
        drivenKm,
      };
      return Promise.all([
        getStore<PastShift[]>(KEYS.shifts, []).then((prev) =>
          setStore(KEYS.shifts, [newShift, ...prev])
        ),
        setStore(KEYS.shift, defaultShift),
        setStore(KEYS.rides, []),
      ]);
    },
    onMutate: async ({ endOdometer, shift, rides }) => {
      await qc.cancelQueries({ queryKey: [KEYS.shift] });
      await qc.cancelQueries({ queryKey: [KEYS.shifts] });
      await qc.cancelQueries({ queryKey: [KEYS.rides] });
      const prevShift = qc.getQueryData<ShiftData>([KEYS.shift]);
      const prevShifts = qc.getQueryData<PastShift[]>([KEYS.shifts]);
      qc.setQueryData<ShiftData>([KEYS.shift], defaultShift);
      qc.setQueryData<RideOrder[]>([KEYS.rides], []);
      return { prevShift, prevShifts };
    },
    onError: (_err, _vars, context) => {
      if (context?.prevShift) qc.setQueryData([KEYS.shift], context.prevShift);
      if (context?.prevShifts) qc.setQueryData([KEYS.shifts], context.prevShifts);
    },
    onSettled: () => {
      qc.invalidateQueries({ queryKey: [KEYS.shift] });
      qc.invalidateQueries({ queryKey: [KEYS.shifts] });
      qc.invalidateQueries({ queryKey: [KEYS.rides] });
    },
  });
}

export function useShifts() {
  return useQuery({
    queryKey: [KEYS.shifts],
    queryFn: () => getStore<PastShift[]>(KEYS.shifts, []),
  });
}
