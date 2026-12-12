import { useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getStore, setStore } from "../storage";
import { getSupabaseClient, isSupabaseConfigured } from "../../lib/supabaseClient";
import { KEYS } from "./keys";
import type { NotificationEntry } from "../../context/types";
import { logger } from "../../lib/logger";

export function useNotifications() {
  const qc = useQueryClient();

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const sb = getSupabaseClient();
    if (!sb) return;
    const channel = sb.channel("notifications_realtime")
      .on("postgres_changes",
        { event: "*", schema: "public", table: "notifications" },
        () => qc.invalidateQueries({ queryKey: [KEYS.notifications] })
      )
      .subscribe();
    return () => { sb.removeChannel(channel); };
  }, [qc]);

  return useQuery({
    queryKey: [KEYS.notifications],
    queryFn: () => getStore<NotificationEntry[]>(KEYS.notifications, []),
  });
}

export function useAddNotification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (entry: NotificationEntry) =>
      getStore<NotificationEntry[]>(KEYS.notifications, []).then((prev) => {
        const next = [entry, ...prev];
        return setStore(KEYS.notifications, next).then(() => next);
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: [KEYS.notifications] }),
  });
}

export function useDismissNotification() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      getStore<NotificationEntry[]>(KEYS.notifications, []).then((prev) => {
        const next = prev.map((n) => (n.id === id ? { ...n, dismissed: true } : n));
        return setStore(KEYS.notifications, next).then(() => next);
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: [KEYS.notifications] }),
  });
}
