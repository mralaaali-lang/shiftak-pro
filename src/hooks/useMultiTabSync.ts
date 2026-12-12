import { useEffect, useRef, useCallback } from "react";

const SYNC_CHANNEL = "dh_auth_sync";

export type AuthSyncEvent =
  | { type: "LOGIN"; userId: string; role: string }
  | { type: "LOGOUT" }
  | { type: "ONBOARDED" }
  | { type: "ROLE_CHANGED"; role: string }
  | { type: "STATUS_CHANGED"; status: string };

export function useMultiTabSync(handler: (event: AuthSyncEvent) => void) {
  const handlerRef = useRef(handler);
  handlerRef.current = handler;

  useEffect(() => {
    if (typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel(SYNC_CHANNEL);
    channel.onmessage = (ev: MessageEvent<AuthSyncEvent>) => {
      handlerRef.current(ev.data);
    };
    return () => channel.close();
  }, []);
}

export function broadcastAuthEvent(event: AuthSyncEvent) {
  try {
    if (typeof BroadcastChannel === "undefined") return;
    const channel = new BroadcastChannel(SYNC_CHANNEL);
    channel.postMessage(event);
    channel.close();
  } catch {
    // silently fail — BroadcastChannel not supported
  }
}

export function useBroadcastLogin() {
  return useCallback((userId: string, role: string) => {
    broadcastAuthEvent({ type: "LOGIN", userId, role });
  }, []);
}

export function useBroadcastLogout() {
  return useCallback(() => {
    broadcastAuthEvent({ type: "LOGOUT" });
  }, []);
}
