import React, { memo } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useUI } from "../../context/UIContext";
import { useAuth } from "../../context/AuthContext";
import { useUserProfile, useShift, useUserSubscription } from "../../api/queries";
import type { UserProfile } from "../../context/types";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
  onLogout: () => void;
  placeholderAvatar: string;
}

const NAV_GROUPS = [
  {
    key: "operations",
    items: [
      { path: "/", label: "الواجهة الرئيسية", icon: "home" },
      { path: "/shift-report", label: "إدارة الوردية", icon: "pending_actions" },
      { path: "/history", label: "سجل الورديات", icon: "history" },
    ],
  },
  {
    key: "account",
    items: [
      { path: "/profile", label: "الملف التعريفي", icon: "badge" },
      { path: "/vehicle-health", label: "صحة المركبة", icon: "build" },
      { path: "/support", label: "الدعم الفني والـ Chat", icon: "chat" },
    ],
  },
  {
    key: "system",
    items: [
      { path: "/settings", label: "الإعدادات العامة", icon: "settings" },
    ],
  },
];

const Sidebar: React.FC<SidebarProps> = memo(({ isOpen, onClose, onLogout, placeholderAvatar }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const { locale, dir, toggleLang, toggleDark, darkMode } = useUI();
  const { currentUserRole } = useAuth();
  const { data: user } = useUserProfile();
  const { data: activeShift } = useShift();
  const { data: subscription } = useUserSubscription();

  const isRtl = dir === "rtl";
  const isSuperAdmin = currentUserRole === "super-admin";
  // FIX: Include manager role in admin check
  const isAdmin = currentUserRole === "admin" || currentUserRole === "manager" || isSuperAdmin;
  const isPremium = subscription && subscription.planId !== "free" && subscription.status === "active" && new Date(subscription.endDate) > new Date();
  const isPendingSub = subscription?.status === "pending";
  const hasActiveShift = !!(activeShift && activeShift.isActive);

  const closeAndNavigate = (path: string) => {
    navigate(path);
    onClose();
  };

  // FIX: Dynamic nav items based on role
  const getNavItems = (group: typeof NAV_GROUPS[number]) => {
    if (group.key === "operations" && isAdmin) {
      return [
        { path: "/", label: "الواجهة الرئيسية", icon: "home" },
        { path: "/shift-report", label: "إدارة الوردية", icon: hasActiveShift ? "pending_actions" : "play_circle" },
        { path: "/admin", label: "التحليل المالي", icon: "monitoring" },
        { path: "/history", label: "سجل الورديات", icon: "history" },
      ];
    }
    if (group.key === "operations") {
      return [
        { path: "/", label: "الواجهة الرئيسية", icon: "home" },
        { path: "/shift-report", label: "إدارة الوردية", icon: hasActiveShift ? "pending_actions" : "play_circle" },
        { path: "/history", label: "سجل الورديات", icon: "history" },
      ];
    }
    return group.items;
  };

  const sidebarContent = (
    <nav className="flex-1 flex flex-col overflow-y-auto">
      {NAV_GROUPS.map((group, gi) => {
        const items = getNavItems(group);

        return (
          <React.Fragment key={group.key}>
            {gi > 0 && <div className="mx-3 my-1.5 border-t border-slate-100 dark:border-slate-800" />}
            <div className="space-y-[2px]">
              {items.map((item) => {
                const isActive = location.pathname === item.path;
                return (
                  <button key={item.path} type="button" onClick={() => closeAndNavigate(item.path)}
                    className={`flex items-center gap-3 w-full p-2.5 rounded-xl font-bold text-right transition-all cursor-pointer ${
                      isActive
                        ? "bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-md shadow-blue-100 dark:shadow-none"
                        : "text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50"
                    }`}>
                    <span className="material-symbols-outlined text-xl">{item.icon}</span>
                    <span className="text-xs">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </React.Fragment>
        );
      })}

      <div className="mx-3 my-1.5 border-t border-slate-100 dark:border-slate-800" />
      <div className="space-y-[2px]">
        <button type="button" onClick={toggleDark}
          className="flex items-center gap-3 w-full p-2.5 rounded-xl text-right transition-all cursor-pointer text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50">
          <span className="material-symbols-outlined text-xl">{darkMode ? "light_mode" : "dark_mode"}</span>
          <span className="flex-1 text-xs font-bold">{locale === "ar" ? (darkMode ? "الوضع الفاتح" : "الوضع المظلم") : (darkMode ? "Light Mode" : "Dark Mode")}</span>
          <div className={`w-9 h-4.5 rounded-full relative transition-all shadow-xs ${darkMode ? "bg-blue-600" : "bg-slate-300 dark:bg-slate-600"}`}>
            <div className={`absolute top-0.5 w-3.5 h-3.5 bg-white rounded-full transition-all ${darkMode ? "right-0.5" : "left-0.5"}`} />
          </div>
        </button>

        <button type="button" onClick={toggleLang}
          className="flex items-center gap-3 w-full p-2.5 rounded-xl text-right transition-all cursor-pointer text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800/50">
          <span className="material-symbols-outlined text-xl">translate</span>
          <span className="flex-1 text-xs font-bold">اللغة:</span>
          <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">{locale === "ar" ? "العربية" : "English"}</span>
        </button>
      </div>

      {/* FIX: Super Admin link visible to super-admin role only */}
      {isSuperAdmin && (
        <>
          <div className="mx-3 my-1.5 border-t border-slate-100 dark:border-slate-800" />
          <button type="button" onClick={() => closeAndNavigate("/super-admin")}
            className={`flex items-center gap-3 w-full p-2.5 rounded-xl font-bold text-right transition-all cursor-pointer ${
              location.pathname === "/super-admin"
                ? "bg-gradient-to-r from-blue-600 to-cyan-500 text-white shadow-md"
                : "text-purple-600 dark:text-purple-400 hover:bg-purple-50 dark:hover:bg-purple-950/20"
            }`}>
            <span className="material-symbols-outlined text-xl">admin_panel_settings</span>
            <span className="text-xs">لوحة السوبر أدمن</span>
          </button>
        </>
      )}

      <button type="button" onClick={onLogout}
        className="flex items-center gap-3 w-full p-2.5 rounded-xl text-red-600 dark:text-red-400 font-bold text-right transition-all cursor-pointer hover:bg-red-50 dark:hover:bg-red-950/20 mt-auto">
        <span className="material-symbols-outlined text-xl">logout</span>
        <span className="text-xs">تسجيل الخروج</span>
      </button>
    </nav>
  );

  return (
    <aside dir={dir} className={`fixed right-0 top-0 h-screen w-72 bg-white dark:bg-[#111c2d] border-l border-slate-100 dark:border-slate-800 shadow-2xl flex flex-col z-50 overflow-y-auto transition-transform duration-300 ${isOpen ? "translate-x-0" : "translate-x-full"} lg:translate-x-0`}>
      <div className="p-4 pb-0">
        <div className="flex items-center justify-between mb-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full overflow-hidden border-2 border-blue-100 dark:border-slate-800 shadow-sm">
              <img src={user?.profileImage || placeholderAvatar} alt="Avatar" loading="lazy" className="w-full h-full object-cover" onError={(e) => { (e.target as HTMLImageElement).src = placeholderAvatar; }} />
            </div>
            <div>
              <h4 className="text-sm font-bold text-slate-800 dark:text-white truncate max-w-[140px]">{user?.fullName || "كابتن جديد"}</h4>
              <span className="text-[10px] bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 px-2 py-0.5 rounded-full font-bold">
                {isSuperAdmin ? "سوبر أدمن" : isPendingSub ? "قيد المراجعة" : isPremium ? "بريميوم" : "كابتن معتمد"}
              </span>
              {isPendingSub && (
                <span className="text-[8px] bg-amber-500 text-white px-2 py-0.5 rounded-full font-bold mt-0.5 inline-block">قيد المراجعة</span>
              )}
              {isPremium && (
                <span className="text-[8px] bg-gradient-to-r from-amber-400 to-orange-500 text-white px-2 py-0.5 rounded-full font-bold mt-0.5 inline-block">بريميوم</span>
              )}
            </div>
          </div>
          <button type="button" onClick={onClose} className="lg:hidden w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center hover:bg-slate-200 dark:hover:bg-slate-700 transition-all cursor-pointer">
            <span className="material-symbols-outlined text-lg text-slate-500">close</span>
          </button>
        </div>
      </div>
      {sidebarContent}
    </aside>
  );
});

export default Sidebar;
