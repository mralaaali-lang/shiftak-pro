import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getStore, setStore } from "../storage";
import { KEYS } from "./keys";
import type { UserProfile } from "../../context/types";

const defaultUser: UserProfile = {
  fullName: "مستخدم جديد",
  email: "",
  phone: "",
  profileImage: "",
};

export function useUserProfile() {
  return useQuery({
    queryKey: [KEYS.user],
    queryFn: () => getStore<UserProfile>(KEYS.user, defaultUser),
  });
}

export function useUpdateProfile() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (data: Partial<UserProfile>) =>
      getStore<UserProfile>(KEYS.user, defaultUser).then((prev) => {
        const next = { ...prev, ...data };
        return setStore(KEYS.user, next).then(() => next);
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: [KEYS.user] }),
  });
}
