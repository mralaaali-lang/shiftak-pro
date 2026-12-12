import { useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getStore, setStore } from "../storage";
import { syncToCloud } from "../supabase-storage";
import { getSupabaseClient, isSupabaseConfigured } from "../../lib/supabaseClient";
import { KEYS } from "./keys";
import { getSafeUUID } from "../../lib/uuid";
import type { Subscriber } from "../../context/types";
import { logger } from "../../lib/logger";

export function useSubscribers() {
  const qc = useQueryClient();

  // Subscribe to real-time changes from Supabase
  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    
    const sb = getSupabaseClient();
    if (!sb) return;

    const channel = sb.channel("subscribers_updates")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "subscribers" },
        (payload: { eventType: string }) => {
          logger.info("useSubscribers", "Supabase change detected", payload.eventType);
          qc.invalidateQueries({ queryKey: [KEYS.subscribers] });
        }
      )
      .subscribe((status) => {
        logger.info("useSubscribers", "Subscription status", status);
      });

    return () => {
      sb.removeChannel(channel);
    };
  }, [qc]);

  return useQuery({
    queryKey: [KEYS.subscribers],
    queryFn: async () => {
      if (isSupabaseConfigured()) {
        const sb = getSupabaseClient();
        if (sb) {
          try {
            const { data, error } = await sb.from("subscribers").select("*");
            if (!error && data) {
              // Sync to localStorage cache
              await setStore(KEYS.subscribers, data);
              return data as Subscriber[];
            }
          } catch (e) {
            logger.error("useSubscribers", "Failed to fetch from Supabase", e);
          }
        }
      }
      // Fallback to localStorage
      return getStore<Subscriber[]>(KEYS.subscribers, []);
    },
  });
}

export function useSubscriber(id: string) {
  return useQuery({
    queryKey: [KEYS.subscribers, id],
    queryFn: async () => {
      if (isSupabaseConfigured()) {
        const sb = getSupabaseClient();
        if (sb) {
          try {
            const { data, error } = await sb.from("subscribers").select("*").eq("id", id).maybeSingle();
            if (!error && data) return data as Subscriber;
          } catch (e) {
            logger.error("useSubscriber", "Failed to fetch from Supabase", e);
          }
        }
      }
      // Fallback to localStorage
      const list = await getStore<Subscriber[]>(KEYS.subscribers, []);
      return list.find((s) => s.id === id);
    },
    enabled: !!id,
  });
}

export function useAddSubscriber() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (sub: Omit<Subscriber, "id" | "registeredAt">) => {
      const newSub: Subscriber = {
        ...sub,
        id: getSafeUUID(),
        registeredAt: new Date().toISOString(),
      };

      if (isSupabaseConfigured()) {
        const sb = getSupabaseClient();
        if (sb) {
          try {
            const { error } = await sb.from("subscribers").insert([newSub]);
            if (error) {
              logger.error("useAddSubscriber", "Failed to insert to Supabase", error);
              // Fall back to localStorage only
            } else {
              logger.info("useAddSubscriber", "Inserted to Supabase successfully");
              return newSub;
            }
          } catch (e) {
            logger.error("useAddSubscriber", "Exception", e);
          }
        }
      }

      // Fallback: Update localStorage
      const prev = await getStore<Subscriber[]>(KEYS.subscribers, []);
      await setStore(KEYS.subscribers, [...prev, newSub]);
      await syncToCloud(KEYS.subscribers, [...prev, newSub]);
      return newSub;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: [KEYS.subscribers] }),
  });
}

export function useUpdateSubscriber() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, changes }: { id: string; changes: Partial<Subscriber> }) => {
      if (isSupabaseConfigured()) {
        const sb = getSupabaseClient();
        if (sb) {
          try {
            const { error } = await sb.from("subscribers").update(changes).eq("id", id);
            if (error) {
              logger.error("useUpdateSubscriber", "Failed to update in Supabase", error);
            } else {
              logger.info("useUpdateSubscriber", "Updated in Supabase successfully");
              return;
            }
          } catch (e) {
            logger.error("useUpdateSubscriber", "Exception", e);
          }
        }
      }

      // Fallback: Update localStorage
      const prev = await getStore<Subscriber[]>(KEYS.subscribers, []);
      const next = prev.map((s) => (s.id === id ? { ...s, ...changes } : s));
      await setStore(KEYS.subscribers, next);
      await syncToCloud(KEYS.subscribers, next);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: [KEYS.subscribers] }),
  });
}

export function useDeleteSubscriber() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      const softDeletePayload = { isActivated: false, deletedAt: new Date().toISOString() };

      if (isSupabaseConfigured()) {
        const sb = getSupabaseClient();
        if (sb) {
          try {
            const { error } = await sb.from("subscribers").update(softDeletePayload).eq("id", id);
            if (error) {
              logger.error("useDeleteSubscriber", "Failed to soft-delete in Supabase", error);
            } else {
              logger.info("useDeleteSubscriber", "Soft-deleted in Supabase successfully");
              await syncToCloud(KEYS.subscribers, { id, ...softDeletePayload });
              return;
            }
          } catch (e) {
            logger.error("useDeleteSubscriber", "Exception", e);
          }
        }
      }

      const prev = await getStore<Subscriber[]>(KEYS.subscribers, []);
      const next = prev.map((s) => (s.id === id ? { ...s, ...softDeletePayload } : s));
      await setStore(KEYS.subscribers, next);
      await syncToCloud(KEYS.subscribers, next);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: [KEYS.subscribers] }),
  });
}
