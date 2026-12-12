import { useEffect, useRef, useCallback } from "react";

interface UseSessionTimeoutOptions {
  timeoutMs?: number;
  onTimeout: () => void;
  enabled?: boolean;
}

export function useSessionTimeout({ timeoutMs = 900_000, onTimeout, enabled = true }: UseSessionTimeoutOptions) {
  const timerRef = useRef<ReturnType<typeof setTimeout>>();
  const onTimeoutRef = useRef(onTimeout);
  onTimeoutRef.current = onTimeout;

  const reset = useCallback(() => {
    if (!enabled) return;
    if (timerRef.current) clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => onTimeoutRef.current(), timeoutMs);
  }, [timeoutMs, enabled]);

  useEffect(() => {
    if (!enabled) return;
    const events = ["mousedown", "keydown", "touchstart", "scroll"];
    events.forEach((e) => window.addEventListener(e, reset));
    reset();
    return () => {
      events.forEach((e) => window.removeEventListener(e, reset));
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, [reset, enabled]);

  return { reset };
}
