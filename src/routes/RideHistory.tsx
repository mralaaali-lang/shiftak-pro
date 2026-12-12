import { useRef, useState, useMemo } from "react";
import { useNavigate } from "react-router-dom";
import { useVirtualizer } from "@tanstack/react-virtual";
import { useShifts } from "../api/queries";
import { useUI } from "../context/UIContext";
import EmptyState from "../components/EmptyState";

const SkeletonRow: React.FC = () => (
  <div className="animate-pulse bg-white dark:bg-slate-800 rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-slate-700 mb-2">
    <div className="flex justify-between items-center mb-3">
      <div className="h-3 w-24 rounded bg-slate-200 dark:bg-slate-700" />
      <div className="h-5 w-16 rounded-full bg-slate-200 dark:bg-slate-700" />
    </div>
    <div className="flex justify-between">
      <div className="h-3 w-32 rounded bg-slate-200 dark:bg-slate-700" />
      <div className="h-4 w-16 rounded bg-slate-200 dark:bg-slate-700" />
    </div>
    <div className="h-3 w-20 rounded bg-slate-200 dark:bg-slate-700 mt-2" />
  </div>
);

const RideHistory: React.FC = () => {
  const navigate = useNavigate();
  const { locale, formatCurrency, formatNumber } = useUI();
  const { data: shifts = [], isLoading } = useShifts();
  const scrollRef = useRef<HTMLDivElement>(null);
  const [dateFilter, setDateFilter] = useState("");

  const filtered = useMemo(() => {
    if (!dateFilter) return shifts;
    return shifts.filter((s) => s.date.includes(dateFilter));
  }, [shifts, dateFilter]);

  const totals = filtered.reduce(
    (acc: { income: number; trips: number }, s) => ({
      income: acc.income + s.totalEarnings,
      trips: acc.trips + s.ordersCount,
    }),
    { income: 0, trips: 0 }
  );

  const virtualizer = useVirtualizer({
    count: filtered.length,
    getScrollElement: () => scrollRef.current,
    estimateSize: () => 96,
    overscan: 10,
  });

  return (
    <div className="bg-[#f9f9ff] dark:bg-slate-900 text-[#111c2d] dark:text-white min-h-screen font-sans p-4" dir="rtl">
      <div className="flex items-center gap-3 mb-6 pt-4">
        <button type="button" onClick={() => navigate("/")}
          className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center active:scale-95 cursor-pointer">
          <span className="material-symbols-outlined text-xl">arrow_forward</span>
        </button>
        <h1 className="text-lg font-bold">{locale === "ar" ? "سجل الورديات" : "Shift History"}</h1>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 text-center">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">{locale === "ar" ? "إجمالي الأرباح" : "Total Earnings"}</p>
          <p className="text-xl font-black text-blue-600">{formatCurrency(totals.income)}</p>
        </div>
        <div className="bg-white dark:bg-slate-800 p-4 rounded-2xl shadow-sm border border-slate-100 dark:border-slate-700 text-center">
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-1">{locale === "ar" ? "إجمالي الرحلات" : "Total Trips"}</p>
          <p className="text-xl font-black text-slate-800 dark:text-white">{formatNumber(totals.trips)}</p>
        </div>
      </div>

      <div className="mb-4">
        <input
          type="text"
          value={dateFilter}
          onChange={(e) => setDateFilter(e.target.value)}
          placeholder={locale === "ar" ? "ابحث عن تاريخ (YYYY-MM-DD)..." : "Search by date (YYYY-MM-DD)..."}
          className="w-full px-4 py-3 rounded-2xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 outline-none text-sm font-bold"
          dir="ltr"
        />
      </div>

      {isLoading ? (
        <div className="space-y-2">
          {Array.from({ length: 5 }).map((_, i) => <SkeletonRow key={i} />)}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon="calendar_month"
          title={dateFilter ? (locale === "ar" ? "لا توجد نتائج" : "No results") : (locale === "ar" ? "لا توجد ورديات بعد" : "No shifts yet")}
          description={dateFilter ? (locale === "ar" ? `لا توجد ورديات في التاريخ "${dateFilter}"` : `No shifts found for "${dateFilter}"`) : undefined}
        />
      ) : (
        <div ref={scrollRef} className="overflow-y-auto" style={{ height: "calc(100vh - 240px)" }}>
          <div style={{ height: `${virtualizer.getTotalSize()}px`, width: "100%", position: "relative" }}>
            {virtualizer.getVirtualItems().map((virtualItem) => {
              const shift = filtered[virtualItem.index];
              return (
                <div
                  key={shift.id}
                  style={{
                    position: "absolute",
                    top: 0,
                    left: 0,
                    width: "100%",
                    height: `${virtualItem.size}px`,
                    transform: `translateY(${virtualItem.start}px)`,
                  }}
                  className="px-1"
                >
                  <div className="bg-white dark:bg-slate-800 rounded-2xl p-4 shadow-sm border border-slate-100 dark:border-slate-700">
                    <div className="flex justify-between items-center mb-3">
                      <span className="text-xs font-bold text-slate-800 dark:text-white">{shift.date}</span>
                      <span className="bg-green-50 dark:bg-green-950/20 text-green-600 dark:text-green-400 text-[10px] px-2 py-1 rounded-full font-bold">
                        {locale === "ar" ? "مكتمل" : "Completed"}
                      </span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span>{locale === "ar" ? `عدد التوصيلات: ${formatNumber(shift.ordersCount)}` : `Orders: ${formatNumber(shift.ordersCount)}`}</span>
                      <span className="font-bold text-emerald-600">{formatCurrency(shift.totalEarnings)}</span>
                    </div>
                    <div className="mt-2 text-[10px] text-slate-400">
                      {locale === "ar" ? `المسافة: ${formatNumber(shift.drivenKm)} كم` : `Distance: ${formatNumber(shift.drivenKm)} km`}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};

export default RideHistory;
