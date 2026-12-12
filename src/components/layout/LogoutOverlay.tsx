import React, { memo } from "react";
import { useUI } from "../../context/UIContext";

interface LogoutOverlayProps {
  visible: boolean;
}

const LogoutOverlay: React.FC<LogoutOverlayProps> = memo(({ visible }) => {
  const { locale } = useUI();
  const isAr = locale === "ar";
  return (
    <div
      className={`fixed inset-0 bg-white dark:bg-[#111c2d] z-[70] flex flex-col items-center justify-center transition-opacity duration-700 ${
        visible ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
      }`}
    >
      <div className="w-24 h-24 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center mb-4">
        <span className="material-symbols-outlined text-6xl text-blue-600">waving_hand</span>
      </div>
      <h2 className="text-xl font-black text-slate-800 dark:text-white mb-2">{isAr ? "نراك لاحقاً!" : "See you later!"}</h2>
      <p className="text-xs text-slate-400">{isAr ? "جاري تسجيل الخروج بأمان..." : "Signing out securely..."}</p>
    </div>
  );
});

export default LogoutOverlay;
