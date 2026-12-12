import React, { useState, useRef, useEffect, memo } from "react";
import { useNavigate } from "react-router-dom";
import { useNotifications } from "../../api/queries";
import { useUI } from "../../context/UIContext";
import { useMissingProfileFields } from "../../hooks/useMissingProfileFields";

const NotificationBell: React.FC = memo(() => {
  const navigate = useNavigate();
  const { locale, formatNumber } = useUI();
  const { data: notifications = [] } = useNotifications();
  const missingFields = useMissingProfileFields(locale);
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  const isAr = locale === "ar";
  const unread = notifications.filter((n) => !n.dismissed).length;
  const dynamicCount = missingFields.length;
  const totalBadge = unread + dynamicCount;

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen(!open)}
        className="relative w-9 h-9 rounded-full bg-slate-50 dark:bg-slate-800 border border-slate-100 dark:border-slate-700 flex items-center justify-center hover:bg-slate-100 dark:hover:bg-slate-700 transition-all cursor-pointer">
        <span className="material-symbols-outlined text-xl text-slate-600 dark:text-slate-300">notifications</span>
        {totalBadge > 0 && (
          <span className="absolute -top-1 -right-1 min-w-[18px] h-[18px] flex items-center justify-center bg-red-500 text-white text-[9px] font-bold rounded-full px-1 shadow-lg">
            {formatNumber(totalBadge)}
          </span>
        )}
      </button>

      {open && (
        <div className="absolute top-12 left-1/2 -translate-x-1/2 w-72 bg-white dark:bg-[#111c2d] rounded-2xl shadow-2xl border border-slate-100 dark:border-slate-800 overflow-hidden z-50">
          <div className="p-3 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-800 dark:text-white">
              {isAr ? "الإشعارات" : "Notifications"}
            </h3>
            <button type="button" onClick={() => { setOpen(false); navigate("/notifications"); }}
              className="text-[10px] text-blue-600 dark:text-blue-400 font-bold hover:underline cursor-pointer">
              {isAr ? "عرض الكل" : "View All"}
            </button>
          </div>

          <div className="max-h-72 overflow-y-auto">
            {missingFields.length > 0 && (
              <div className="p-2 space-y-1">
                <p className="px-2 text-[10px] font-bold text-amber-600 dark:text-amber-400">
                  {isAr ? "بيانات ناقصة" : "Missing Data"}
                </p>
                {missingFields.map((f) => (
                  <button key={f.field} type="button" onClick={() => { setOpen(false); navigate("/profile#" + f.field); }}
                    className="w-full flex items-center gap-2 p-2 rounded-xl hover:bg-amber-50 dark:hover:bg-amber-950/20 text-right transition-all cursor-pointer">
                    <span className="material-symbols-outlined text-sm text-amber-500">{f.icon}</span>
                    <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                      {isAr ? f.labelAr : f.label}
                    </span>
                  </button>
                ))}
              </div>
            )}

            {unread > 0 && (
              <div className="p-2 space-y-1">
                {missingFields.length > 0 && (
                  <div className="border-t border-slate-100 dark:border-slate-800 pt-1" />
                )}
                <p className="px-2 text-[10px] font-bold text-blue-600 dark:text-blue-400">
                  {isAr ? "إشعارات حديثة" : "Recent"}
                </p>
                {notifications.filter((n) => !n.dismissed).slice(0, 3).map((n) => (
                  <button key={n.id} type="button" onClick={() => { setOpen(false); navigate("/notifications"); }}
                    className="w-full flex items-center gap-2 p-2 rounded-xl hover:bg-slate-50 dark:hover:bg-slate-800/50 text-right transition-all cursor-pointer">
                    <span className="material-symbols-outlined text-sm text-slate-400">
                      {n.type === "fuel" ? "local_gas_station" : n.type === "oil" ? "oil_barrel" : "notifications"}
                    </span>
                    <div className="flex-1 min-w-0">
                      <p className="text-[11px] font-bold text-slate-700 dark:text-slate-300 truncate">{n.message}</p>
                      <p className="text-[9px] text-slate-400">{new Date(n.timestamp).toLocaleDateString(locale === "ar" ? "ar-EG" : "en-US")}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {totalBadge === 0 && (
              <div className="p-8 text-center">
                <span className="material-symbols-outlined text-2xl text-slate-300 dark:text-slate-600">notifications_off</span>
                <p className="text-xs text-slate-400 mt-1">{isAr ? "لا توجد إشعارات" : "No notifications"}</p>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
});

export default NotificationBell;
