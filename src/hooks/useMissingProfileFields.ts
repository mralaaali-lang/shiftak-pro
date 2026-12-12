import { useMemo } from "react";
import { useUserProfile, useVehicle } from "../api/queries";
import { useQuery } from "@tanstack/react-query";
import { getItem } from "../services/storage.service";

export interface MissingFieldItem {
  field: string;
  label: string;
  labelAr: string;
  icon: string;
}

const ALL_FIELDS: MissingFieldItem[] = [
  { field: "phone", label: "Phone Number", labelAr: "رقم الهاتف", icon: "phone" },
  { field: "email", label: "Email Address", labelAr: "البريد الإلكتروني", icon: "mail" },
  { field: "vehicleBrand", label: "Vehicle Brand", labelAr: "ماركة المركبة", icon: "directions_car" },
  { field: "vehicleModel", label: "Vehicle Model", labelAr: "موديل المركبة", icon: "settings" },
  { field: "plateNumber", label: "Plate Number", labelAr: "رقم اللوحة", icon: "123" },
];

export function useMissingProfileFields(locale: "ar" | "en"): MissingFieldItem[] {
  const { data: user } = useUserProfile();
  const { data: vehicle } = useVehicle();
  const { data: isOnboarded } = useQuery({
    queryKey: ["isOnboarded"],
    queryFn: () => getItem<boolean>("isOnboarded", false),
  });

  return useMemo(() => {
    const result: MissingFieldItem[] = [];

    if (!isOnboarded) {
      result.push({ field: "onboarding", label: "Complete Registration", labelAr: "أكمل التسجيل", icon: "assignment" });
    }
    const findField = (field: string): MissingFieldItem | undefined => ALL_FIELDS.find((f) => f.field === field);
    if (!user?.phone) {
      const f = findField("phone"); if (f) result.push(f);
    }
    if (!user?.email) {
      const f = findField("email"); if (f) result.push(f);
    }
    if (!vehicle?.brand) {
      const f = findField("vehicleBrand"); if (f) result.push(f);
    }
    if (!vehicle?.model) {
      const f = findField("vehicleModel"); if (f) result.push(f);
    }
    if (!vehicle?.plateNumber) {
      const f = findField("plateNumber"); if (f) result.push(f);
    }

    return result;
  }, [user, vehicle, isOnboarded]);
}
