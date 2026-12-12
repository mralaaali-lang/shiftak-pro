import React, { useEffect, useState, useRef } from "react";
import { Navigate, Outlet } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { getSupabaseClient } from "../lib/supabaseClient";
import { isSuperAdmin } from "../lib/admin-constants";
import { logger } from "../lib/logger";
import LoadingFallback from "./LoadingFallback";

interface Props {
  allowedRoles?: string[];
  requireOnboarded?: boolean;
}

const SESSION_TIMEOUT_MS = 15_000;

const TimeoutFallback: React.FC<{ onRetry: () => void }> = ({ onRetry }) => (
  <div className="min-h-screen flex flex-col items-center justify-center bg-background p-xl" dir="rtl">
    <span className="material-symbols-outlined text-5xl text-amber-500 mb-lg">timer_off</span>
    <h2 className="text-lg font-bold text-on-surface mb-sm">جاري إعادة الاتصال...</h2>
    <p className="text-sm text-outline mb-lg text-center max-w-xs">
      استغرق التحقق من البيانات وقتاً أطول من المتوقع. قد تكون الشبكة بطيئة.
    </p>
    <button
      onClick={onRetry}
      className="px-lg py-md bg-primary text-white rounded-xl text-sm font-bold cursor-pointer"
    >
      إعادة المحاولة
    </button>
  </div>
);

const ProtectedRoute: React.FC<Props> = ({ allowedRoles, requireOnboarded }) => {
  const { isAuthenticated, isOnboarded, authStatus, currentUserId, currentUserRole, isAuthLoading } = useAuth();
  const [serverVerified, setServerVerified] = useState<boolean | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout>>();

  useEffect(() => {
    if (isAuthLoading) return;
    if (!allowedRoles || allowedRoles.length === 0 || !currentUserId) {
      setServerVerified(true);
      return;
    }
    const sb = getSupabaseClient();
    if (!sb) {
      setServerVerified(allowedRoles.includes(currentUserRole));
      return;
    }

    let cancelled = false;
    const controller = new AbortController();

    timeoutRef.current = setTimeout(() => {
      if (!cancelled) {
        setTimedOut(true);
        setServerVerified(false);
      }
    }, SESSION_TIMEOUT_MS);

    const verify = async () => {
      try {
        const { data } = await sb.from("profiles").select("role, email").eq("id", currentUserId).maybeSingle();
        if (cancelled) return;
        clearTimeout(timeoutRef.current);
        const roleFromServer = data?.role as string | undefined;
        if (roleFromServer && allowedRoles.includes(roleFromServer)) {
          setServerVerified(true);
          return;
        }
        if (roleFromServer === "super-admin") {
          setServerVerified(true);
          return;
        }
        setServerVerified(false);
      } catch (e) {
        if (cancelled) return;
        clearTimeout(timeoutRef.current);
        logger.error("ProtectedRoute", "Verification failed", e);
        setServerVerified(false);
      }
    };
    verify();
    return () => {
      cancelled = true;
      clearTimeout(timeoutRef.current);
      controller.abort();
    };
  }, [allowedRoles, currentUserId, currentUserRole, isAuthLoading]);

  const handleRetry = () => {
    setTimedOut(false);
    setServerVerified(null);
  };

  if (isAuthLoading || authStatus === "loading") return <LoadingFallback />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (authStatus === "requires_subscription") return <Navigate to="/pricing" replace />;
  if (requireOnboarded && !isOnboarded) return <Navigate to="/onboarding-wizard" replace />;

  if (allowedRoles && allowedRoles.length > 0) {
    if (timedOut) return <TimeoutFallback onRetry={handleRetry} />;
    if (serverVerified === null) return <LoadingFallback />;
    if (!serverVerified) return <Navigate to="/" replace />;
  }

  return <Outlet />;
};

export default ProtectedRoute;
