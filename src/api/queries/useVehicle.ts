import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getStore, setStore } from "../storage";
import { KEYS } from "./keys";
import type { VehicleInfo } from "../../context/types";

const defaultVehicle: VehicleInfo = {
  type: "car",
  brand: "",
  model: "",
  year: "2022",
  plateNumber: "",
};

export function useVehicle() {
  return useQuery({
    queryKey: [KEYS.vehicle],
    queryFn: () => getStore<VehicleInfo>(KEYS.vehicle, defaultVehicle),
  });
}

export function useUpdateVehicle() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<VehicleInfo>) =>
      getStore<VehicleInfo>(KEYS.vehicle, defaultVehicle).then((prev) => {
        const next = { ...prev, ...data };
        return setStore(KEYS.vehicle, next).then(() => next);
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: [KEYS.vehicle] }),
  });
}
