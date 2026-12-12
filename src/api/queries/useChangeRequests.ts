import { useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { getStore, setStore } from "../storage";
import { syncToCloud } from "../supabase-storage";
import { getSupabaseClient, isSupabaseConfigured } from "../../lib/supabaseClient";
import { KEYS } from "./keys";
import { getSafeUUID } from "../../lib/uuid";
import type { ProfileChangeRequest, Subscriber, VehicleInfo } from "../../context/types";
import { logger } from "../../lib/logger";

export function useChangeRequests() {
  const qc = useQueryClient();

  useEffect(() => {
    if (!isSupabaseConfigured()) return;
    const sb = getSupabaseClient();
    if (!sb) return;
    const channel = sb.channel("change_requests_updates")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "change_requests" },
        () => qc.invalidateQueries({ queryKey: [KEYS.changeRequests] })
      )
      .subscribe();

    return () => {
      sb.removeChannel(channel);
    };
  }, [qc]);

  return useQuery({
    queryKey: [KEYS.changeRequests],
    queryFn: async () => {
      if (isSupabaseConfigured()) {
        const sb = getSupabaseClient();
        if (sb) {
          try {
            const { data, error } = await sb.from("change_requests").select("*");
            if (!error && data) {
              await setStore(KEYS.changeRequests, data);
              return data as ProfileChangeRequest[];
            }
            logger.warn("useChangeRequests", "Supabase returned error", error);
          } catch (err) {
            logger.error("useChangeRequests", "Failed to fetch change requests", err);
          }
        }
      }
      return getStore<ProfileChangeRequest[]>(KEYS.changeRequests, []);
    },
  });
}

export function useAddChangeRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (req: Omit<ProfileChangeRequest, "id" | "requestedAt" | "status">) => {
      const newReq: ProfileChangeRequest = {
        ...req,
        id: getSafeUUID(),
        requestedAt: new Date().toISOString(),
        status: "pending",
      };

      if (isSupabaseConfigured()) {
        const sb = getSupabaseClient();
        if (sb) {
          const { error } = await sb.from("change_requests").insert(newReq);
          if (!error) return newReq;
          logger.error("useAddChangeRequest", "Failed to insert to Supabase", error);
        }
      }

      const prev = await getStore<ProfileChangeRequest[]>(KEYS.changeRequests, []);
      await setStore(KEYS.changeRequests, [...prev, newReq]);
      return newReq;
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: [KEYS.changeRequests] }),
  });
}

async function writeAuditLog(action: string, targetId: string, details: string) {
  const log = {
    id: getSafeUUID(),
    adminId: "super-admin",
    action,
    targetId,
    details,
    timestamp: new Date().toISOString(),
  };
  await syncToCloud("adminAuditLog", log);
}

export function useApproveChangeRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (req: ProfileChangeRequest) => {
      const approvedPayload = { status: "approved" as const, reviewedAt: new Date().toISOString() };

      if (isSupabaseConfigured()) {
        const sb = getSupabaseClient();
        if (sb) {
          await sb.from("change_requests").update(approvedPayload).eq("id", req.id);
          if (req.newData.fullName || req.newData.email) {
            await sb.from("subscribers").update(req.newData).eq("id", req.subscriberId);
            await sb.from("profiles").update({ full_name: req.newData.fullName, email: req.newData.email }).eq("id", req.subscriberId);
          }
          if (req.newData.vehicleType) {
            await sb.from("vehicles").update({
              type: req.newData.vehicleType,
              brand: req.newData.vehicleBrand,
              model: req.newData.vehicleModel,
              plate_number: req.newData.vehiclePlateNumber,
              year: req.newData.vehicleYear,
            }).eq("subscriber_id", req.subscriberId);
          }
          writeAuditLog("approve_change_request", req.id, `Approved change for ${req.subscriberId}: ${JSON.stringify(req.newData)}`);
          return;
        }
      }

      const prev = await getStore<ProfileChangeRequest[]>(KEYS.changeRequests, []);
      const next = prev.map((r) =>
        r.id === req.id ? { ...r, ...approvedPayload } : r
      );
      await setStore(KEYS.changeRequests, next);

      const subs = await getStore<Subscriber[]>(KEYS.subscribers, []);
      const updated = subs.map((s) =>
        s.id === req.subscriberId ? { ...s, ...req.newData } : s
      );
      await setStore(KEYS.subscribers, updated);

      if (req.newData.vehicleType) {
        const prevVehicle = await getStore<VehicleInfo>(KEYS.vehicle, {} as VehicleInfo);
        const nextVehicle = {
          ...prevVehicle,
          type: req.newData.vehicleType as "car" | "motorcycle",
          brand: req.newData.vehicleBrand || prevVehicle.brand,
          model: req.newData.vehicleModel || prevVehicle.model,
          plateNumber: req.newData.vehiclePlateNumber || prevVehicle.plateNumber,
          year: req.newData.vehicleYear || prevVehicle.year,
        };
        await setStore(KEYS.vehicle, nextVehicle);
      }
      writeAuditLog("approve_change_request", req.id, `Approved change for ${req.subscriberId}`);
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [KEYS.changeRequests] });
      qc.invalidateQueries({ queryKey: [KEYS.subscribers] });
      qc.invalidateQueries({ queryKey: [KEYS.vehicle] });
    },
  });
}

export function useRejectChangeRequest() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (req: ProfileChangeRequest) => {
      if (isSupabaseConfigured()) {
        const sb = getSupabaseClient();
        if (sb) {
          await sb.from("change_requests").update({ status: "rejected", reviewed_at: new Date().toISOString() }).eq("id", req.id);
          writeAuditLog("reject_change_request", req.id, `Rejected change for ${req.subscriberId}`);
          return;
        }
      }

      const prev = await getStore<ProfileChangeRequest[]>(KEYS.changeRequests, []);
      const next = prev.map((r) =>
        r.id === req.id ? { ...r, status: "rejected" as const, reviewedAt: new Date().toISOString() } : r
      );
      await setStore(KEYS.changeRequests, next);
      writeAuditLog("reject_change_request", req.id, `Rejected change for ${req.subscriberId}`);
    },
    onSuccess: () => qc.invalidateQueries({ queryKey: [KEYS.changeRequests] }),
  });
}

function getNextNotifId(): Promise<number> {
  return getStore<{ id: number; title: string; message: string }[]>("notifications", []).then(
    (list) => (list.length > 0 ? Math.max(...list.map((n) => n.id)) + 1 : 1)
  );
}

export function addNotification(title: string, message: string) {
  return getNextNotifId().then((id) =>
    getStore<{ id: number; title: string; message: string }[]>("notifications", []).then(
      (prev) => setStore("notifications", [...prev, { id, title, message }])
    )
  );
}
