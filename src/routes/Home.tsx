import React, { useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useUserProfile, useShift, useRides, useUserSubscription } from "../api/queries";
import { useUI } from "../context/UIContext";
import { getAppName } from "../data/rideApps";
import { DailyGoalWidget, ActiveShiftWidget, RecentRidesWidget, StreetStatusWidget } from "../components/DashboardWidgets";
import { safeJsonParse, safeJsonStringify } from "../lib/safe-json";

type WidgetKey = "dailyGoal" | "activeBreakdown" | "recentRides" | "streetStatus";

const WIDGET_KEY = "dh_widgets";
const defaultWidgets: Record<WidgetKey, boolean> = {
  dailyGoal: true,
  activeBreakdown: true,
  recentRides: true,
  streetStatus: true,
};

const WIDGET_LABELS: Record<WidgetKey, string> = {
  dailyGoal: "مؤشر الأهداف اليومية",
  activeBreakdown: "ملخص الوردية الحالية",
  recentRides: "آخر الرحلات المسجلة",
  streetStatus: "حالة الشارع والطقس",
};

const SkeletonBlock: React.FC<{ h?: string; w?: string; className?: string }> = ({ h = "h-4", w = "w-full", className = "" }) => (
  <div className={`animate-pulse rounded-xl bg-slate-200 dark:bg-slate-700 ${h} ${w} ${className}`} />
);

const HomeSkeleton: React.FC = () => (
  <div className="w-full p-4 lg:p-6" dir="rtl">
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6 max-w-7xl mx-auto">
      <div className="lg:col-span-2 space-y-4">
        <SkeletonBlock h="h-8" w="w-48" />
        <SkeletonBlock h="h-24" />
        <div className="grid grid-cols-2 gap-3">
          <SkeletonBlock h="h-28" />
          <SkeletonBlock h="h-28" />
        </div>
        <SkeletonBlock h="h-32" />
      </div>
      <div className="space-y-4">
        <SkeletonBlock h="h-48" />
        <SkeletonBlock h="h-32" />
      </div>
    </div>
  </div>
);

const Home: React.FC = () => {
  const navigate = useNavigate();
  const { data: user, isLoading: userLoading } = useUserProfile();
  const { data: shift, isLoading: shiftLoading } = useShift();
  const { data: rides = [], isLoading: ridesLoading } = useRides();
  const { formatCurrency, formatNumber } = useUI();

  const { data: subscription } = useUserSubscription();
  const isPendingSub = subscription?.status === "pending";
  const isActive = shift?.isActive ?? false;
  const totalEarnings = useMemo(() => rides.reduce((s, r) => s + r.fareEGP, 0), [rides]);

  const [widgets, setWidgets] = useState<Record<WidgetKey, boolean>>(() => {
    try {
      const saved = localStorage.getItem(WIDGET_KEY);
      const parsed = saved ? safeJsonParse<Partial<Record<WidgetKey, boolean>>>(saved, {}) : {};
      return { ...defaultWidgets, ...parsed };
    } catch {
      return { ...defaultWidgets };
    }
  });

  const [showWidgetModal, setShowWidgetModal] = useState(false);

  const toggleWidget = (key: WidgetKey) => {
    setWidgets((prev) => {
      const next = { ...prev, [key]: !prev[key] };
      try { localStorage.setItem(WIDGET_KEY, JSON.stringify(next)); } catch { /* ignore */ }
      return next;
    });
  };

  if (userLoading || shiftLoading) return <HomeSkeleton />;

  return (
    <div className="w-full p-4 lg:p-6" dir="rtl">

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 lg:gap-6 max-w-7xl mx-auto">

        <div className="lg:col-span-2 space-y-4">

          {isPendingSub && (
            <div className="mb-4 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 backdrop-blur-md text-center">
              <span className="material-symbols-outlined text-amber-400 text-xl align-middle">hourglass_top</span>
              <span className="text-sm font-bold text-amber-600 dark:text-amber-300 font-cairo mr-2">تم استلام طلبك وجاري مراجعة التحويل من قبل السوبر أدمن خلال دقائق</span>
            </div>
          )}

          <div className="text-center lg:text-right mb-2">
            <h1 className="text-xl font-bold text-[#111c2d] dark:text-white mb-1">أهلاً، {user?.fullName || ""}</h1>
            <p className="text-xs text-[#434655] dark:text-slate-400">
              {isActive ? "الوردية نشطة حالياً" : "لا توجد وردية نشطة"}
            </p>
          </div>

          <div className={`w-full rounded-[24px] p-5 border transition-all duration-300 ease-out ${
            isActive
              ? "bg-gradient-to-br from-emerald-500/10 to-teal-600/10 dark:from-emerald-500/5 dark:to-teal-600/5 border-emerald-200 dark:border-emerald-900/50 shadow-[0_8px_30px_rgb(0,0,0,0.04)]"
              : "bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border-slate-100 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.04)]"
          }`}>
            {isActive ? (
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-emerald-500 rounded-2xl flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-white text-2xl">pending_actions</span>
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse shrink-0" />
                    <span className="text-sm font-bold text-emerald-700 dark:text-emerald-300 truncate">شفت نشط {shift?.appId ? `على ${getAppName(shift.appId, "ar")}` : ""}</span>
                  </div>
                  <p className="text-[11px] text-emerald-600 dark:text-emerald-400 mt-1">
                    عداد البداية: {formatNumber(shift?.startOdometer ?? 0)} كم
                  </p>
                  <p className="text-[11px] text-emerald-600 dark:text-emerald-400">
                    {formatNumber(rides.length)} رحلات | {formatCurrency(totalEarnings)}
                  </p>
                </div>
                <button
                  onClick={() => navigate("/shift-report")}
                  className="px-3 py-1.5 bg-emerald-600 text-white text-[10px] font-bold rounded-lg cursor-pointer shrink-0"
                >
                  افتح
                </button>
              </div>
            ) : (
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 bg-slate-100 dark:bg-slate-800 rounded-2xl flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-slate-400 text-2xl">sleep</span>
                </div>
                <div className="flex-1 min-w-0">
                  <span className="text-sm font-bold text-slate-600 dark:text-slate-400">الوردية غير نشطة</span>
                  <p className="text-[11px] text-slate-400 mt-1">اضغط لبدء وردية جديدة</p>
                </div>
                <button
                  onClick={() => navigate("/shift-report")}
                  className="px-3 py-1.5 bg-[#2563eb] text-white text-[10px] font-bold rounded-lg cursor-pointer shrink-0"
                >
                  ابدأ
                </button>
              </div>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="bg-gradient-to-br from-emerald-500 to-teal-600 rounded-[24px] p-4 shadow-[0_8px_30px_rgb(0,0,0,0.08)] flex flex-col items-center transition-all duration-300 ease-out active:scale-[0.97]">
              <span className="text-white/80 text-[10px] font-semibold mb-1">أرباح اليوم</span>
              <span className="text-white text-lg font-bold font-mono drop-shadow-[0_0_6px_rgba(255,255,255,0.3)]">{formatCurrency(totalEarnings)}</span>
            </div>
            <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md rounded-[24px] p-4 border border-slate-100 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.04)] flex flex-col items-center transition-all duration-300 ease-out active:scale-[0.97]">
              <span className="text-slate-400 text-[10px] font-semibold mb-1">الرحلات</span>
              <span className="text-slate-800 dark:text-white text-lg font-bold font-mono">{formatNumber(rides.length)}</span>
            </div>
          </div>

          <div className="space-y-3">
            {widgets.dailyGoal && <DailyGoalWidget totalEarnings={totalEarnings} />}
            {widgets.activeBreakdown && <ActiveShiftWidget shift={shift ?? null} totalEarnings={totalEarnings} />}
          </div>

          <button
            onClick={() => setShowWidgetModal(true)}
            className="w-full lg:hidden py-2.5 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md border border-slate-200 dark:border-slate-700 rounded-[24px] text-[10px] font-bold text-slate-500 dark:text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-all duration-300 ease-out active:scale-[0.97] cursor-pointer shadow-[0_8px_30px_rgb(0,0,0,0.04)] flex items-center justify-center gap-1.5"
          >
            <span className="material-symbols-outlined text-sm">tune</span>
            إضافة المزيد من البطاقات
          </button>

        </div>

        <div className="space-y-3 lg:space-y-4">
          <div className="block lg:hidden">
            {widgets.recentRides && <RecentRidesWidget rides={rides} />}
            {widgets.streetStatus && <StreetStatusWidget />}
          </div>
          <div className="hidden lg:block space-y-4">
            <RecentRidesWidget rides={rides} />
            <StreetStatusWidget />
          </div>
        </div>

      </div>

      {showWidgetModal && (
        <div className="fixed inset-0 z-[100] flex items-end justify-center">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setShowWidgetModal(false)} />
          <div className="relative bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl w-full max-w-sm rounded-t-[24px] shadow-2xl p-5 border-t border-slate-100 dark:border-slate-700 animate-in slide-in-from-bottom duration-200">
            <div className="flex items-center justify-between mb-4 pb-3 border-b border-slate-100 dark:border-slate-800">
              <span className="text-sm font-bold text-slate-800 dark:text-white">تخصيص البطاقات</span>
              <button onClick={() => setShowWidgetModal(false)} className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center cursor-pointer">
                <span className="material-symbols-outlined text-sm text-slate-400">close</span>
              </button>
            </div>
            <div className="space-y-3">
              {(Object.keys(WIDGET_LABELS) as WidgetKey[]).map((key) => (
                <div key={key} className="flex items-center justify-between py-2">
                  <span className="text-xs font-bold text-slate-700 dark:text-slate-300">{WIDGET_LABELS[key]}</span>
                  <button
                    onClick={() => toggleWidget(key)}
                    className={`w-9 h-4.5 rounded-full relative transition-all shadow-xs ${widgets[key] ? "bg-blue-600" : "bg-slate-300 dark:bg-slate-600"}`}
                  >
                    <div className={`absolute top-0.5 w-3.5 h-3.5 bg-white rounded-full transition-all ${widgets[key] ? "right-0.5" : "left-0.5"}`} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Home;
