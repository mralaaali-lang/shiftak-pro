import React from "react";
import { createContext, useContext, useCallback, useEffect, useRef, useReducer } from "react";
import { getItem, setItem, removeItem } from "../services/storage.service";
import { seedDefaults, initCloudSync, pullAllFromCloud, startSyncRetry, stopSyncRetry } from "../api/storage";
import { getSupabaseClient, isSupabaseConfigured } from "../lib/supabaseClient";
import { setSyncUser, getSyncUserId } from "../api/supabase-storage";
import { setCryptoUserId, setCryptoSessionToken } from "../lib/crypto-utils";
import { logger } from "../lib/logger";
import { checkRateLimit, resetRateLimit } from "../lib/rate-limiter";
import { sanitizeEmail, sanitizeName } from "../lib/sanitize";
import { useSessionTimeout } from "../hooks/useSessionTimeout";
import { useMultiTabSync, broadcastAuthEvent } from "../hooks/useMultiTabSync";
import type { AuthStatus, UserRole } from "../context/types";
import type { Subscriber } from "../context/types";

type AuthState = {
  isAuthenticated: boolean;
  isOnboarded: boolean;
  currentUserId: string;
  currentUserRole: UserRole;
  isAuthLoading: boolean;
  authStatus: AuthStatus;
};

type AuthAction =
  | { type: "LOGIN"; userId: string; role?: UserRole }
  | { type: "LOGOUT" }
  | { type: "SET_ROLE"; role: UserRole }
  | { type: "SET_ONBOARDED"; value: boolean }
  | { type: "SET_STATUS"; status: AuthStatus }
  | { type: "SET_LOADING"; loading: boolean }
  | { type: "RESTORE"; state: Partial<AuthState> };

const initialState: AuthState = {
  isAuthenticated: false,
  isOnboarded: false,
  currentUserId: "",
  currentUserRole: "driver",
  isAuthLoading: true,
  authStatus: "loading",
};

export function getRedirectPath(role: string, isOnboarded: boolean): string {
  if (role === "super-admin") return "/super-admin";
  if (!isOnboarded) return "/onboarding-wizard";
  return "/";
}

function authReducer(state: AuthState, action: AuthAction): AuthState {
  switch (action.type) {
    case "LOGIN":
      return {
        ...state,
        isAuthenticated: true,
        currentUserId: action.userId,
        currentUserRole: action.role || "driver",
        authStatus: "authenticated",
        isAuthLoading: false,
      };
    case "LOGOUT":
      return {
        ...initialState,
        isAuthLoading: false,
      };
    case "SET_ROLE":
      return { ...state, currentUserRole: action.role };
    case "SET_ONBOARDED":
      return { ...state, isOnboarded: action.value };
    case "SET_STATUS":
      return { ...state, authStatus: action.status };
    case "SET_LOADING":
      return { ...state, isAuthLoading: action.loading };
    case "RESTORE":
      return { ...state, ...action.state };
    default:
      return state;
  }
}

interface AuthContextValue {
  isAuthenticated: boolean;
  isOnboarded: boolean;
  currentUserId: string;
  currentUserRole: UserRole;
  isAuthLoading: boolean;
  authStatus: AuthStatus;
  login: (subscriberId: string) => void;
  logout: () => Promise<void>;
  completeOnboarding: () => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  signUpWithEmail: (email: string, password: string, fullName: string, metadata?: Record<string, string>) => Promise<void>;
  resendConfirmation: (email: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue>({
  isAuthenticated: false,
  isOnboarded: false,
  currentUserId: "",
  currentUserRole: "driver",
  isAuthLoading: false,
  authStatus: "authenticated",
  login: () => {},
  logout: async () => {},
  completeOnboarding: () => {},
  signInWithGoogle: async () => {},
  signInWithEmail: async () => {},
  signUpWithEmail: async () => {},
  resendConfirmation: async () => {},
  resetPassword: async () => {},
});

let roleCache = new Map<string, UserRole>();

function resetRoleCache() {
  roleCache = new Map<string, UserRole>();
}

const ensureSubscriber = async (uid: string, email: string, fullName: string) => {
  const subs = getItem("subscribers", []) as Subscriber[];
  if (subs.some((s) => s.id === uid)) return;
  const newSub: Subscriber = {
    id: uid, phone: "", email, fullName: fullName || email,
    isActivated: false, registeredAt: new Date().toISOString(),
    lastLogin: new Date().toISOString(), totalEarnings: 0,
    role: "driver", vehicleType: "",
  };
  setItem("subscribers", [...subs, newSub]);
  const sb = getSupabaseClient();
  if (sb) {
    try {
      // Server-side RPC creates only the caller's own row with safe
      // defaults (role=driver, is_activated=false). Direct table
      // writes on subscribers are admin-only.
      const { error } = await sb.rpc("register_subscriber");
      if (error) logger.warn("ensureSubscriber", "register_subscriber failed", error);
    } catch (e) { logger.warn("ensureSubscriber", "Supabase RPC failed", e); }
  }
};

async function fetchUserRole(supabaseUserId: string): Promise<UserRole> {
  if (roleCache.has(supabaseUserId)) return roleCache.get(supabaseUserId)!;
  try {
    const sb = getSupabaseClient();
    if (!sb) return "driver";
    const { data } = await sb.from("profiles").select("role, email").eq("id", supabaseUserId).maybeSingle();
    let role: UserRole = "driver";
    // Role must come from the database (RLS-protected). Email is not trusted.
    if (data?.role === "super-admin" || data?.role === "manager") {
      role = data.role as UserRole;
    }
    roleCache.set(supabaseUserId, role);
    return role;
  } catch (e) {
    logger.error("fetchUserRole", "Failed", e);
    return "driver";
  }
}

async function checkCloudSubscription(): Promise<AuthStatus> {
  if (!isSupabaseConfigured()) return "authenticated";
  const sb = getSupabaseClient();
  if (!sb) return "authenticated";
  const supabaseUserId = getSyncUserId();
  if (!supabaseUserId) return "authenticated";
  try {
    const { data: profile } = await sb
      .from("profiles")
      .select("email, role")
      .eq("id", supabaseUserId)
      .maybeSingle();
    // Role is taken from the profile row only (server-side enforced).
    if (profile?.role === "super-admin") return "authenticated";

    const { data, error } = await sb
      .from("user_subscriptions")
      .select("status, end_date, plan_id")
      .eq("user_id", supabaseUserId)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle();
    if (error || !data) return "requires_subscription";
    if (data.status !== "active") return "requires_subscription";
    if (new Date(data.end_date) <= new Date()) return "requires_subscription";
    return "authenticated";
  } catch (err) {
    // Fail closed: a failed subscription check must not grant access.
    logger.warn("checkCloudSubscription", "Check failed, denying access", err);
    return "requires_subscription";
  }
}

// FIX: Rebuild local state from Supabase session (replaces stale signOut)
async function rebuildFromSession(sessionUserId: string, dispatch: React.Dispatch<AuthAction>) {
  setItem("auth", true);
  setItem("currentUserId", sessionUserId);
  setCryptoUserId(sessionUserId);
  setItem("isOnboarded", getItem("isOnboarded", false));

  await ensureSubscriber(sessionUserId, "", "");
  const role = await fetchUserRole(sessionUserId);

  dispatch({
    type: "RESTORE",
    state: {
      isAuthenticated: true,
      currentUserId: sessionUserId,
      currentUserRole: role,
      isOnboarded: getItem("isOnboarded", false),
    },
  });

  setItem("currentUserRole", role);
  initCloudSync(sessionUserId);
  pullAllFromCloud(sessionUserId);
  startSyncRetry();
  const status = await checkCloudSubscription();
  dispatch({ type: "SET_STATUS", status });
  dispatch({ type: "SET_LOADING", loading: false });
}

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [state, dispatch] = useReducer(authReducer, initialState);

  const logoutRef = useRef<() => void>(() => {});

  // FIX: Listen for auth events from other tabs
  useMultiTabSync((event) => {
    if (event.type === "LOGIN") {
      dispatch({ type: "LOGIN", userId: event.userId, role: event.role as UserRole });
    } else if (event.type === "LOGOUT") {
      dispatch({ type: "LOGOUT" });
    } else if (event.type === "ONBOARDED") {
      dispatch({ type: "SET_ONBOARDED", value: true });
    } else if (event.type === "ROLE_CHANGED") {
      dispatch({ type: "SET_ROLE", role: event.role as UserRole });
    }
  });

  useEffect(() => {
    const sb = getSupabaseClient();
    seedDefaults();
    const storedAuth = getItem("auth", false);
    const storedUserId = getItem("currentUserId", "");

    if (storedAuth && storedUserId) {
      dispatch({ type: "RESTORE", state: { isAuthenticated: true, currentUserId: storedUserId, isOnboarded: getItem("isOnboarded", false) } });
      fetchUserRole(storedUserId).then((role) => {
        dispatch({ type: "SET_ROLE", role });
        setItem("currentUserRole", role);
      });
      initCloudSync(storedUserId);
      pullAllFromCloud(storedUserId);
      startSyncRetry();
      checkCloudSubscription().then((status) => {
        dispatch({ type: "SET_STATUS", status });
        dispatch({ type: "SET_LOADING", loading: false });
      });
    } else if (sb) {
      // FIX: Don't signOut — rebuild instead + fallback to cached session
      const restoreFromCache = () => {
        const cachedUserId = getItem("currentUserId", "");
        if (cachedUserId) {
          logger.info("Auth", "Restoring from cached session", cachedUserId);
          rebuildFromSession(cachedUserId, dispatch);
        } else {
          dispatch({ type: "SET_STATUS", status: "authenticated" });
          dispatch({ type: "SET_LOADING", loading: false });
        }
      };
      sb.auth.getSession().then(({ data: { session } }) => {
        if (session?.user) {
          rebuildFromSession(session.user.id, dispatch);
        } else {
          restoreFromCache();
        }
      }).catch((e) => {
        logger.error("Auth", "getSession failed, using cache", e);
        restoreFromCache();
      });
    } else {
      dispatch({ type: "SET_STATUS", status: "authenticated" });
      dispatch({ type: "SET_LOADING", loading: false });
    }

    if (sb) {
      const { data: { subscription } } = sb.auth.onAuthStateChange((event, session) => {
        if (event === "SIGNED_IN" && session?.user) {
          const uid = session.user.id;
          setItem("auth", true);
          setItem("currentUserId", uid);
          setCryptoUserId(uid);
          setCryptoSessionToken(session.access_token);
          setItem("user", {
            fullName: session.user.user_metadata?.full_name || session.user.email || "",
            email: session.user.email || "",
            phone: "",
            profileImage: session.user.user_metadata?.avatar_url || "",
          });
          ensureSubscriber(uid, session.user.email || "", session.user.user_metadata?.full_name || "");
          dispatch({ type: "LOGIN", userId: uid });
          // FIX: Broadcast with the ACTUAL role after fetch
          fetchUserRole(uid).then((role) => {
            dispatch({ type: "SET_ROLE", role });
            setItem("currentUserRole", role);
            broadcastAuthEvent({ type: "LOGIN", userId: uid, role });
          });
          initCloudSync(uid);
          pullAllFromCloud(uid);
          startSyncRetry();
          checkCloudSubscription().then((status) => dispatch({ type: "SET_STATUS", status }));
        } else if (event === "SIGNED_OUT") {
          logoutRef.current();
        }
      });
      return () => subscription.unsubscribe();
    }
  }, []);

  const login = useCallback(async (subscriberId: string) => {
    dispatch({ type: "LOGIN", userId: subscriberId });
    setItem("auth", true);
    setItem("currentUserId", subscriberId);
    setCryptoUserId(subscriberId);
    fetchUserRole(subscriberId).then((serverRole) => {
      dispatch({ type: "SET_ROLE", role: serverRole });
      setItem("currentUserRole", serverRole);
    });
    initCloudSync(subscriberId);
    pullAllFromCloud(subscriberId);
    startSyncRetry();
    const status = await checkCloudSubscription();
    dispatch({ type: "SET_STATUS", status });
  }, []);

  const logout = useCallback(async () => {
    setItem("auth", false);
    setItem("isOnboarded", false);
    setItem("currentUserId", "");
    setItem("currentUserRole", "driver");
    setCryptoUserId("");
    setCryptoSessionToken("");
    removeItem("user");
    removeItem("vehicle");
    removeItem("health");
    removeItem("shift");
    removeItem("rides");
    removeItem("shifts");
    removeItem("dailyEarnings");
    removeItem("changeRequests");
    removeItem("subscriptionRequests");
    removeItem("paymentTransactions");
    removeItem("maintenance");
    removeItem("expenses");
    removeItem("notifications");
    removeItem("push_token");
    dispatch({ type: "LOGOUT" });
    stopSyncRetry();
    setSyncUser(null);
    resetRoleCache();
    const sb = getSupabaseClient();
    if (sb) {
      try { await sb.auth.signOut(); } catch { /* ignore */ }
    }
    // FIX: Broadcast to other tabs
    broadcastAuthEvent({ type: "LOGOUT" });
  }, []);
  logoutRef.current = logout;

  const completeOnboarding = useCallback(() => {
    setItem("isOnboarded", true);
    dispatch({ type: "SET_ONBOARDED", value: true });
    broadcastAuthEvent({ type: "ONBOARDED" });
  }, []);

  const signInWithGoogle = useCallback(async () => {
    const sb = getSupabaseClient();
    if (!sb) throw new Error("Supabase not configured");
    const { data, error } = await sb.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: window.location.origin },
    });
    if (error) throw error;
    if (data?.url) window.location.href = data.url;
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    const cleanedEmail = sanitizeEmail(email);
    const limitCheck = checkRateLimit(`login:${cleanedEmail}`, { maxAttempts: 5, windowMs: 60_000 });
    if (!limitCheck.allowed) {
      const waitSec = Math.ceil(limitCheck.resetAfterMs / 1000);
      throw new Error(`محاولات كثيرة جداً. انتظر ${waitSec} ثانية.`);
    }
    const sb = getSupabaseClient();
    if (!sb) throw new Error("Supabase not configured");
    const { data, error } = await sb.auth.signInWithPassword({ email: cleanedEmail, password });
    if (error) throw error;
    if (!data.user) throw new Error("No user returned");
    resetRateLimit(`login:${cleanedEmail}`);
    logger.info("signInWithEmail", "Signed in, waiting for session...");
  }, []);

  // FIX: Accept metadata, check identities.length, provide clearer error
  const signUpWithEmail = useCallback(async (email: string, password: string, fullName: string, metadata?: Record<string, string>) => {
    const cleanedEmail = sanitizeEmail(email);
    const cleanedFullName = sanitizeName(fullName);
    const sb = getSupabaseClient();
    if (!sb) throw new Error("Supabase not configured");
    const { data, error } = await sb.auth.signUp({
      email: cleanedEmail, password,
      options: {
        data: { full_name: cleanedFullName, role: "driver", ...metadata },
      },
    });
    if (error) throw error;
    if (!data.user) throw new Error("No user returned");
    // FIX: Check if email confirmation is required
    if (!data.session) {
      throw new Error("يرجى تأكيد بريدك الإلكتروني قبل تسجيل الدخول. تحقق من صندوق الوارد (أو البريد المزعج).");
    }
    logger.info("signUpWithEmail", "Signed up, waiting for session...");
  }, []);

  // FIX: Resend confirmation email
  const resendConfirmation = useCallback(async (email: string) => {
    const sb = getSupabaseClient();
    if (!sb) throw new Error("Supabase not configured");
    const { error } = await sb.auth.resend({ type: "signup", email });
    if (error) throw error;
  }, []);

  // FIX: Reset password
  const resetPassword = useCallback(async (email: string) => {
    const sb = getSupabaseClient();
    if (!sb) throw new Error("Supabase not configured");
    const { error } = await sb.auth.resetPasswordForEmail(email, {
      redirectTo: window.location.origin + "/login",
    });
    if (error) throw error;
  }, []);

  useSessionTimeout({
    timeoutMs: 900_000,
    onTimeout: logout,
    enabled: state.isAuthenticated,
  });

  return (
    <AuthContext.Provider
      value={{
        isAuthenticated: state.isAuthenticated,
        isOnboarded: state.isOnboarded,
        currentUserId: state.currentUserId,
        currentUserRole: state.currentUserRole,
        isAuthLoading: state.isAuthLoading,
        authStatus: state.authStatus,
        login,
        logout,
        completeOnboarding,
        signInWithGoogle,
        signInWithEmail,
        signUpWithEmail,
        resendConfirmation,
        resetPassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
