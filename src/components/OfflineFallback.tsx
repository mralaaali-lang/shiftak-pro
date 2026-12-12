import React, { useState } from "react";
import { useUI } from "../context/UIContext";

const OfflineFallback: React.FC = () => {
  const { locale } = useUI();
  const [isOnline, setIsOnline] = useState(typeof navigator !== "undefined" ? navigator.onLine : true);

  React.useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);
    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center bg-white/95 dark:bg-[#111c2d]/95 backdrop-blur-sm">
      <div className="text-center px-8 max-w-sm">
        <div className="w-20 h-20 rounded-full bg-amber-50 dark:bg-amber-950/30 flex items-center justify-center mx-auto mb-6">
          <span className="material-symbols-outlined text-5xl text-amber-500">wifi_off</span>
        </div>
        <h2 className="text-lg font-bold text-slate-800 dark:text-white mb-2">
          {locale === "ar" ? "لا يوجد اتصال بالإنترنت" : "No Internet Connection"}
        </h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-6 leading-relaxed">
          {locale === "ar"
            ? "التطبيق يعمل حالياً بدون اتصال. بعض الميزات قد لا تكون متاحة حتى تعود الشبكة."
            : "The app is currently running offline. Some features may not be available until the connection is restored."}
        </p>
        <div className="flex items-center justify-center gap-2 text-xs text-slate-400 dark:text-slate-500 mb-8">
          <span className="w-2 h-2 bg-amber-500 rounded-full animate-pulse" />
          <span>{locale === "ar" ? "في انتظار استعادة الاتصال..." : "Waiting for connection..."}</span>
        </div>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="px-8 py-3 bg-amber-500 hover:bg-amber-600 text-white rounded-xl font-bold text-xs shadow-lg shadow-amber-500/20 active:scale-95 transition-all cursor-pointer"
        >
          <span className="flex items-center gap-2 justify-center">
            <span className="material-symbols-outlined text-sm">refresh</span>
            {locale === "ar" ? "إعادة المحاولة" : "Retry"}
          </span>
        </button>
      </div>
    </div>
  );
};

export default OfflineFallback;
