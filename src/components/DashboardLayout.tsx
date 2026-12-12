import React, { useState, useEffect, useCallback, memo } from "react";
import { useNavigate, Outlet } from "react-router-dom";
import { useUI } from "../context/UIContext";
import { useAuth } from "../context/AuthContext";
import { useUserProfile, useShift } from "../api/queries";
import Sidebar from "./layout/Sidebar";
import LogoutOverlay from "./layout/LogoutOverlay";
import NotificationBell from "./layout/NotificationBell";
import SmartAssistant from "./SmartAssistant";
import { usePushNotifications } from "../hooks/useNotifications";

const placeholderAvatar = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='96' height='96' viewBox='0 0 96 96'%3E%3Crect width='96' height='96' rx='48' fill='%23dee8ff'/%3E%3Ctext x='48' y='54' text-anchor='middle' fill='%23004ac6' font-size='36' font-family='system-ui' font-weight='700'%3E%D8%B4%3C/text%3E%3C/svg%3E";

const DashboardLayout: React.FC = memo(() => {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [logoutOverlay, setLogoutOverlay] = useState(false);
  const [isOnline, setIsOnline] = useState(typeof navigator !== "undefined" ? navigator.onLine : true);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  const navigate = useNavigate();
  const { locale } = useUI();
  const { logout } = useAuth();
  const { data: user } = useUserProfile();
  const { data: activeShift } = useShift();
  const { requestPermission } = usePushNotifications();

  useEffect(() => { requestPermission(); }, [requestPermission]);

  const logoutTimerRef = React.useRef<ReturnType<typeof setTimeout> | null>(null);

  const handleLogout = useCallback(() => {
    setDrawerOpen(false);
    setLogoutOverlay(true);
    logoutTimerRef.current = setTimeout(() => {
      logout();
      setLogoutOverlay(false);
      navigate("/login");
    }, 2000);
  }, [logout, navigate]);

  const handleDrawerClose = useCallback(() => setDrawerOpen(false), []);

  useEffect(() => {
    return () => {
      if (logoutTimerRef.current) clearTimeout(logoutTimerRef.current);
    };
  }, []);

  const hasActiveShift = !!(activeShift && activeShift.isActive);

  return (
    <div className="w-full h-full flex bg-slate-50 dark:bg-slate-900 transition-colors duration-300 relative overflow-hidden">
      {/* FIX: Single Sidebar with CSS-only responsive behavior */}
      <Sidebar
        isOpen={drawerOpen}
        onClose={handleDrawerClose}
        onLogout={handleLogout}
        placeholderAvatar={placeholderAvatar}
      />

      {/* Mobile overlay when drawer is open */}
      {drawerOpen && (
        <div className="lg:hidden fixed inset-0 bg-black/40 z-40 animate-fade-in" onClick={() => setDrawerOpen(false)} />
      )}

      <div className="flex-1 flex flex-col min-w-0 relative">
        <div className="lg:hidden absolute top-4 left-4 right-4 flex items-center justify-between z-30 pointer-events-none">
          <div className="flex items-center pointer-events-auto bg-white/80 dark:bg-[#111c2d]/80 backdrop-blur-md p-1.5 rounded-full border border-slate-100/50 dark:border-slate-800/50 shadow-sm">
            <button type="button" onClick={() => setDrawerOpen(true)}
              className="w-9 h-9 rounded-full overflow-hidden border border-blue-100 dark:border-slate-700 active:scale-95 transition-transform cursor-pointer flex-shrink-0">
              <img src={user?.profileImage || placeholderAvatar} alt="Avatar" loading="lazy" className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).src = placeholderAvatar; }} />
            </button>
          </div>
          {hasActiveShift && (
            <div className="flex items-center gap-1.5 bg-emerald-500 text-white border border-emerald-400/20 px-3 py-1.5 rounded-full shadow-sm pointer-events-auto">
              <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
              <span className="text-[10px] font-black tracking-wide">شفت نشط</span>
            </div>
          )}
        </div>

        <div className="hidden lg:flex items-center justify-between px-6 py-3 border-b border-slate-100 dark:border-slate-800 bg-white dark:bg-[#111c2d]">
          <div className="flex items-center gap-3">
            <span className="text-sm font-bold text-slate-700 dark:text-slate-300">{user?.fullName || "كابتن جديد"}</span>
            {hasActiveShift && (
              <div className="flex items-center gap-1.5 bg-emerald-500 text-white px-2.5 py-1 rounded-full">
                <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
                <span className="text-[9px] font-bold">شفت نشط</span>
              </div>
            )}
          </div>
          <div className="flex items-center gap-2">
            <NotificationBell />
          </div>
        </div>

        {!isOnline && (
          <div className="bg-amber-500 text-white text-[10px] font-bold text-center py-1 flex items-center justify-center gap-1.5" role="alert">
            <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
            <span>{locale === "ar" ? "لا يوجد اتصال بالإنترنت" : "Offline"}</span>
          </div>
        )}

        <main className="flex-1 overflow-y-auto">
          <Outlet />
        </main>
      </div>

      <LogoutOverlay visible={logoutOverlay} />
      <SmartAssistant />
    </div>
  );
});

export default DashboardLayout;
