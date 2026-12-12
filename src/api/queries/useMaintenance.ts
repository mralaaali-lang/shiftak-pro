import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getStore, setStore } from "../storage";
import { KEYS } from "./keys";
import type { MaintenanceRecord, ExpenseEntry } from "../../context/types";

export function useMaintenanceLog() {
  return useQuery({
    queryKey: [KEYS.maintenance],
    queryFn: () => getStore<MaintenanceRecord[]>(KEYS.maintenance, []),
  });
}

export function useExpenses() {
  return useQuery({
    queryKey: [KEYS.expenses],
    queryFn: () => getStore<ExpenseEntry[]>(KEYS.expenses, []),
  });
}

export function useAddMaintenanceRecord() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (record: MaintenanceRecord) =>
      getStore<MaintenanceRecord[]>(KEYS.maintenance, []).then((prev) => {
        const next = [record, ...prev];
        return setStore(KEYS.maintenance, next).then(() => next);
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: [KEYS.maintenance] }),
  });
}

export function useAddExpense() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (expense: ExpenseEntry) =>
      getStore<ExpenseEntry[]>(KEYS.expenses, []).then((prev) => {
        const next = [expense, ...prev];
        return setStore(KEYS.expenses, next).then(() => next);
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: [KEYS.expenses] }),
  });
}
