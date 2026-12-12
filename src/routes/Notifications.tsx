import React from "react";
import { useNavigate } from "react-router-dom";
import { useNotifications } from "../api/queries";
import { useUI } from "../context/UIContext";
import { usePushNotifications } from "../hooks/useNotifications";

const Notifications: React.FC = () => {
  const navigate = useNavigate();
  const { locale, formatNumber } = useUI();
  const { data: notifications = [] } = useNotifications();
  const { requestPermission, sendNotification } = usePushNotifications();

  React.useEffect(() => { requestPermission(); }, [requestPermission]);

  const handleDismiss = (entry: { id: string; type: string; message: string }) => {
    sendNotification("تذكير", { body: entry.message });
  };

  const isAr = locale === "ar";
  const typeStyles: Record<string, string> = {
    fuel: "border-r-amber-500",
    oil: "border-r-blue-500",
    goal: "border-r-emerald-500",
  };
  const typeIcons: Record<string, string> = {
    fuel: "local_gas_station",
    oil: "oil_barrel",
    goal: "celebration",
  };

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-900 p-4" dir="rtl">
      <div className="flex items-center gap-3 mb-6 pt-4">
        <button type="button" onClick={() => navigate(-1)} className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center active:scale-95 shadow-sm">
          <span className="material-symbols-outlined text-xl text-slate-600 dark:text-slate-300">arrow_forward</span>
        </button>
        <h1 className="text-lg font-bold text-slate-800 dark:text-white">{isAr ? "الإشعارات" : "Notifications"}</h1>
        <span className="text-[10px] text-slate-400 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded-full">{formatNumber(notifications.length)}</span>
      </div>

      {notifications.length === 0 && (
        <div className="text-center py-20">
          <span className="material-symbols-outlined text-4xl text-slate-300 dark:text-slate-600">notifications_off</span>
          <p className="text-sm text-slate-400 mt-2">{isAr ? "لا توجد إشعارات" : "No notifications"}</p>
        </div>
      )}

      <div className="space-y-3">
        {notifications.filter((n) => !n.dismissed).map((n) => (
          <div key={n.id} className={`bg-white dark:bg-slate-800 rounded-2xl p-4 shadow-sm border-r-4 ${typeStyles[n.type] || "border-r-blue-500"} border border-slate-100 dark:border-slate-700`}>
            <div className="flex items-start justify-between mb-1">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-sm text-slate-500 dark:text-slate-400">{typeIcons[n.type] || "notifications"}</span>
                <h3 className="text-sm font-bold text-slate-800 dark:text-white">{n.type === "fuel" ? "تنبيه وقود" : n.type === "oil" ? "تنبيه زيت" : n.type === "goal" ? "إنجاز" : "إشعار"}</h3>
              </div>
              <span className="text-[10px] text-slate-400 shrink-0">{new Date(n.timestamp).toLocaleTimeString(isAr ? "ar-EG" : "en-US", { hour: "2-digit", minute: "2-digit" })}</span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">{n.message}</p>
            <button
              onClick={() => handleDismiss(n)}
              className="mt-2 text-[9px] text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 font-bold cursor-pointer"
            >
              {isAr ? "تذكير لاحقاً" : "Remind Later"}
            </button>
          </div>
        ))}
        {notifications.filter((n) => !n.dismissed).length === 0 && notifications.length > 0 && (
          <p className="text-center text-xs text-slate-400 py-4">{isAr ? "كل الإشعارات مقروءة" : "All notifications read"}</p>
        )}
        {notifications.filter((n) => n.dismissed).length > 0 && (
          <details className="mt-6">
            <summary className="text-xs text-slate-400 cursor-pointer font-bold">{isAr ? "الإشعارات السابقة" : "Past notifications"} ({formatNumber(notifications.filter((n) => n.dismissed).length)})</summary>
            <div className="space-y-2 mt-3">
              {notifications.filter((n) => n.dismissed).map((n) => (
                <div key={n.id} className="bg-slate-50 dark:bg-slate-900 rounded-xl p-3 opacity-60">
                  <p className="text-xs text-slate-500 dark:text-slate-400">{n.message}</p>
                </div>
              ))}
            </div>
          </details>
        )}
      </div>
    </div>
  );
};

export default Notifications;
