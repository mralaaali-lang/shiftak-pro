import { useState, useEffect, memo } from "react";
import type { ShiftData, RideOrder } from "../context/types";
import { useUI } from "../context/UIContext";
import { getAppName } from "../data/rideApps";

const DAILY_GOAL = 1000;

/* ---------- Daily Goal ---------- */
export const DailyGoalWidget: React.FC<{ totalEarnings: number }> = memo(({ totalEarnings }) => {
  const { formatCurrency, formatNumber } = useUI();
  const goal = DAILY_GOAL;
  const pct = Math.min(100, Math.round((totalEarnings / goal) * 100));
  const remaining = Math.max(0, goal - totalEarnings);

  return (
    <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md rounded-[24px] p-4 border border-slate-100 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-300 ease-out active:scale-[0.97]">
      <div className="flex items-center justify-between mb-3">
        <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">🎯 هدف اليوم</span>
        <span className="text-[10px] font-bold font-mono text-slate-400">
          {formatCurrency(totalEarnings)} / {formatCurrency(goal)}
        </span>
      </div>
      <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden mb-2">
        <div
          className="h-full rounded-full bg-gradient-to-l from-blue-500 to-cyan-400 transition-all duration-700"
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="text-[10px] text-slate-500 dark:text-slate-400">
        {pct >= 100
          ? "🎉 حققت هدفك اليومي! أحسنت!"
          : `حققت ${formatNumber(pct)}% من هدفك، متبقي ${formatCurrency(remaining)}`}
      </p>
    </div>
  );
});

/* ---------- Active Shift Breakdown ---------- */
export const ActiveShiftWidget: React.FC<{ shift: ShiftData | null; totalEarnings: number }> = memo(({ shift, totalEarnings }) => {
  const { formatCurrency, formatNumber } = useUI();
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 60000);
    return () => clearInterval(id);
  }, []);

  if (!shift || !shift.isActive) return null;

  const elapsed = now - shift.startedAt;
  const hours = Math.floor(elapsed / 3600000);
  const minutes = Math.floor((elapsed % 3600000) / 60000);
  const hoursDecimal = hours + minutes / 60;
  const hourlyRate = hoursDecimal > 0 ? totalEarnings / hoursDecimal : totalEarnings;

  const startTime = new Date(shift.startedAt).toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });

  return (
    <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md rounded-[24px] p-4 border border-slate-100 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-300 ease-out active:scale-[0.97]">
      <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-3 block">⏱ ملخص الوردية</span>
      <div className="grid grid-cols-3 gap-2 text-center">
        <div>
          <p className="text-[9px] text-slate-400">البداية</p>
          <p className="text-xs font-bold font-mono text-slate-800 dark:text-white mt-0.5">{startTime}</p>
        </div>
        <div>
          <p className="text-[9px] text-slate-400">المدة</p>
          <p className="text-xs font-bold font-mono text-slate-800 dark:text-white mt-0.5">{formatNumber(hours)} س {formatNumber(minutes)} د</p>
        </div>
        <div>
          <p className="text-[9px] text-slate-400">معدل الساعة</p>
          <p className="text-xs font-bold font-mono text-blue-600 dark:text-blue-400 mt-0.5">{formatCurrency(Math.round(hourlyRate))}/س</p>
        </div>
      </div>
    </div>
  );
});

/* ---------- Recent Rides Stream ---------- */
export const RecentRidesWidget: React.FC<{ rides: RideOrder[] }> = memo(({ rides }) => {
  const { formatCurrency } = useUI();
  if (!rides) return null;
  const recent = rides.slice(0, 3);

  if (recent.length === 0) return null;

  return (
    <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md rounded-[24px] p-4 border border-slate-100 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-300 ease-out active:scale-[0.97]">
      <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-3 block">🚗 آخر الرحلات</span>
      <div className="space-y-2">
        {recent.map((r) => (
          <div key={r.id} className="flex items-center justify-between py-1.5 border-b border-slate-50 dark:border-slate-800 last:border-0">
            <div className="flex items-center gap-2">
              <span className="text-[10px] font-mono text-slate-400 w-12">{r.timestamp}</span>
              <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300">{getAppName(r.platform, "ar")}</span>
            </div>
            <div className="flex items-center gap-2">
              <span className="text-[11px] font-bold font-mono text-emerald-600 dark:text-emerald-400">{formatCurrency(r.fareEGP)}</span>
              <span className={`text-[9px] px-1.5 py-0.5 rounded-full font-bold ${r.paymentMethod === "cash" ? "bg-amber-50 text-amber-600" : "bg-purple-50 text-purple-600"}`}>
                {r.paymentMethod === "cash" ? "نقدي" : "محفظة"}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
});

/* ---------- Live Street Status ---------- */
export const StreetStatusWidget: React.FC = memo(() => {
  const { formatNumber } = useUI();
  const hour = new Date().getHours();

  const getTraffic = () => {
    if (hour >= 7 && hour <= 9) return { level: "ازدحام شديد", color: "text-red-500", dot: "bg-red-500", tip: `تجنب طريق صلاح سالم و كورنيش النيل ${formatNumber(7)}-${formatNumber(9)} ص` };
    if (hour >= 14 && hour <= 16) return { level: "ازدحام متوسط", color: "text-amber-500", dot: "bg-amber-500", tip: `يفضل سلوك الطرق الداخلية ${formatNumber(2)}-${formatNumber(4)} م` };
    if (hour >= 17 && hour <= 20) return { level: "ازدحام شديد", color: "text-red-500", dot: "bg-red-500", tip: `ذروة مسائية – تجنب المحاور الرئيسية ${formatNumber(5)}-${formatNumber(8)} م` };
    if (hour >= 22 || hour <= 5) return { level: "مرور هادئ", color: "text-green-500", dot: "bg-green-500", tip: "الطرق شبه فارغة – وقت مثالي للتوصيل" };
    return { level: "مرور طبيعي", color: "text-blue-500", dot: "bg-blue-500", tip: "الحركة منتظمة – يمكن العمل بكفاءة" };
  };

  const getTemp = () => {
    if (hour >= 11 && hour <= 15) return `${formatNumber(35)}°`;
    if (hour >= 16 && hour <= 19) return `${formatNumber(32)}°`;
    if (hour >= 20 && hour <= 23) return `${formatNumber(28)}°`;
    return `${formatNumber(25)}°`;
  };

  const traffic = getTraffic();

  return (
    <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md rounded-[24px] p-4 border border-slate-100 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-300 ease-out active:scale-[0.97]">
      <span className="text-[11px] font-bold text-slate-700 dark:text-slate-300 mb-3 block">🌡 حالة الشارع</span>
      <div className="grid grid-cols-2 gap-3">
        <div className="bg-slate-50 dark:bg-slate-900/50 rounded-xl p-3 text-center">
          <span className="text-[18px]">{getTemp()}</span>
          <p className="text-[9px] text-slate-400 mt-0.5">الحرارة الآن</p>
        </div>
        <div className="bg-slate-50 dark:bg-slate-900/50 rounded-xl p-3 text-center">
          <div className="flex items-center justify-center gap-1.5">
            <span className={`w-2 h-2 rounded-full ${traffic.dot} animate-pulse`} />
            <span className={`text-[10px] font-bold ${traffic.color}`}>{traffic.level}</span>
          </div>
          <p className="text-[9px] text-slate-400 mt-0.5">حركة المرور</p>
        </div>
      </div>
      <p className="text-[9px] text-slate-400 mt-2 text-center">{traffic.tip}</p>
    </div>
  );
});
