import React from "react";
import { useState, useMemo } from "react";
import { useShifts, useDailyEarnings, useRides, useMaintenanceLog, useExpenses, useVehicle } from "../api/queries";
import { useUI } from "../context/UIContext";

type Period = "weekly" | "monthly" | "all";

const DONUT_COLORS = ["#0dccf2", "#004ac6", "#f59e0b", "#10b981"];

const AdminPanel: React.FC = () => {
  const { data: shifts = [] } = useShifts();
  const { data: daily } = useDailyEarnings();
  const { data: rides = [] } = useRides();
  const { data: maintenance = [] } = useMaintenanceLog();
  const { data: expenses = [] } = useExpenses();
  const { t, locale, formatCurrency, formatNumber } = useUI();
  const [exportPeriod, setExportPeriod] = useState<Period>("all");
  const [showExportMenu, setShowExportMenu] = useState(false);
  const isAr = locale === "ar";
  const dateLocale = isAr ? "ar-EG" : "en-US";

  const { data: vehicle } = useVehicle();
  const fuelRatePerKm = useMemo(() => vehicle?.type === "motorcycle" ? 0.25 : 0.65, [vehicle]);
  const totalRevenue = useMemo(() => shifts.reduce((s, sh) => s + sh.totalEarnings, 0), [shifts]);
  const totalKm = useMemo(() => shifts.reduce((s, sh) => s + sh.drivenKm, 0), [shifts]);
  const gasCost = useMemo(() => totalKm * fuelRatePerKm, [totalKm, fuelRatePerKm]);
  const netProfit = useMemo(() => totalRevenue - gasCost, [totalRevenue, gasCost]);

  const now = useMemo(() => new Date(), []);
  const weekAgo = useMemo(() => new Date(now.getTime() - 86400000 * 7).toISOString(), [now]);
  const monthAgo = useMemo(() => new Date(now.getTime() - 86400000 * 30).toISOString(), [now]);
  const filterByPeriod = <T extends { timestamp?: string; date?: string }>(items: T[]): T[] => {
    if (exportPeriod === "all") return items;
    const cutoff = exportPeriod === "weekly" ? weekAgo : monthAgo;
    return items.filter((item) => {
      const d = item.timestamp || item.date;
      return d ? d >= cutoff : true;
    });
  };

  const periodLabel = exportPeriod === "weekly" ? (isAr ? "أسبوعي" : "Weekly") : exportPeriod === "monthly" ? (isAr ? "شهري" : "Monthly") : (isAr ? "كل المدة" : "All Time");

  const filteredShifts = filterByPeriod(shifts);
  const filteredRides = filterByPeriod(rides);
  const filteredExpenses = filterByPeriod(expenses);
  const filteredMaintenance = filterByPeriod(maintenance);

  const handleExport = async (format: "pdf" | "excel") => {
    const { exportToPDF, exportToExcel } = await import("../services/export.service");
    const data = {
      shifts: filteredShifts,
      rides: filteredRides,
      maintenance: filteredMaintenance,
      expenses: filteredExpenses,
      totalRevenue,
      totalKm,
      netProfit,
    };
    if (format === "pdf") await exportToPDF(data, periodLabel);
    else await exportToExcel(data, periodLabel);
    setShowExportMenu(false);
  };

  const maxVal = useMemo(() => Math.max(totalRevenue, 1), [totalRevenue]);
  // FIX: Use fuelRatePerKm instead of hardcoded 0.65
  const totalExpenses = useMemo(() => totalKm * fuelRatePerKm, [totalKm, fuelRatePerKm]);
  const totalCollected2 = useMemo(() => totalRevenue + totalExpenses || 1, [totalRevenue, totalExpenses]);
  const dist = useMemo(() => [
    { label: t("financial.revenue"), percentage: Math.round((totalRevenue / totalCollected2) * 100), value: totalRevenue },
    { label: t("financial.expenses"), percentage: Math.round((totalExpenses / totalCollected2) * 100), value: totalExpenses },
  ], [totalRevenue, totalExpenses, totalCollected2, t]);

  const donutRadius = 56;
  const donutCirc = 2 * Math.PI * donutRadius;

  return (
    <div className="w-full p-4 lg:p-6 bg-slate-50 dark:bg-slate-900" dir="rtl">
      <div className="max-w-7xl mx-auto space-y-4 lg:space-y-6">

        {/* Title + Export */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-xl font-bold font-cairo text-slate-800 dark:text-white">{t("financial.title")}</h1>
            <p className="text-xs text-slate-400 font-cairo">{t("financial.subtitle")}</p>
          </div>
          <div className="relative">
            <button onClick={() => setShowExportMenu(!showExportMenu)} className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-white/80 dark:bg-slate-800/80 border border-slate-100 dark:border-slate-700 text-[10px] font-bold text-slate-600 dark:text-slate-300 font-cairo hover:bg-white dark:hover:bg-slate-800 transition-all duration-300 ease-out active:scale-[0.97] shadow-sm cursor-pointer">
              <span className="material-symbols-outlined text-sm">download</span>
              {isAr ? "تصدير" : "Export"}
            </button>
            {showExportMenu && (
              <>
                <div className="fixed inset-0 z-40" onClick={() => setShowExportMenu(false)} />
                <div className="absolute top-10 left-0 z-50 w-48 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl p-2 shadow-xl animate-in fade-in zoom-in-95 duration-150">
                  <div className="px-2 pb-2 mb-1 border-b border-slate-100 dark:border-slate-800">
                    <span className="text-[10px] font-bold text-slate-500 dark:text-slate-400 font-cairo">{isAr ? "المدة" : "Period"}</span>
                    <div className="flex gap-1 mt-1">
                      {(["weekly", "monthly", "all"] as Period[]).map((p) => (
                        <button key={p} onClick={() => setExportPeriod(p)} className={`px-2 py-1 rounded-lg text-[9px] font-bold font-cairo transition-all cursor-pointer ${
                          exportPeriod === p
                            ? "bg-cyan-500 text-white"
                            : "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700"
                        }`}>
                          {p === "weekly" ? (isAr ? "أسبوعي" : "Week") : p === "monthly" ? (isAr ? "شهري" : "Month") : (isAr ? "الكل" : "All")}
                        </button>
                      ))}
                    </div>
                  </div>
                  <button onClick={() => handleExport("pdf")} className="flex items-center gap-2 w-full p-2 rounded-xl text-[11px] font-bold text-slate-700 dark:text-slate-300 font-cairo hover:bg-slate-50 dark:hover:bg-slate-800 transition-all cursor-pointer">
                    <span className="material-symbols-outlined text-sm text-red-500">picture_as_pdf</span>
                    {isAr ? "تصدير PDF" : "Export PDF"}
                  </button>
                  <button onClick={() => handleExport("excel")} className="flex items-center gap-2 w-full p-2 rounded-xl text-[11px] font-bold text-slate-700 dark:text-slate-300 font-cairo hover:bg-slate-50 dark:hover:bg-slate-800 transition-all cursor-pointer">
                    <span className="material-symbols-outlined text-sm text-emerald-500">table_chart</span>
                    {isAr ? "تصدير Excel" : "Export Excel"}
                  </button>
                </div>
              </>
            )}
          </div>
        </div>

        {/* Top cards - responsive grid with gradients */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {[
            { label: t("financial.revenue"), value: totalRevenue, icon: "trending_up", gradient: "bg-gradient-to-br from-emerald-500 to-teal-600" },
            { label: t("financial.expenses"), value: gasCost, icon: "trending_down", gradient: "bg-gradient-to-br from-amber-500 to-orange-600" },
            { label: t("financial.netProfit"), value: netProfit, icon: "savings", gradient: "bg-gradient-to-br from-emerald-500 to-teal-600" },
          ].map((stat) => (
            <div key={stat.label} className={`${stat.gradient} rounded-[24px] p-4 shadow-[0_8px_30px_rgb(0,0,0,0.08)] text-center transition-all duration-300 ease-out active:scale-[0.97]`}>
              <span className="material-symbols-outlined text-lg text-white/90">{stat.icon}</span>
              <p className="text-sm font-bold font-cairo mt-1 leading-tight text-white drop-shadow-[0_0_6px_rgba(255,255,255,0.3)]">
                {formatCurrency(stat.value ?? 0)}
              </p>
              <p className="text-[10px] text-white/70 font-cairo mt-0.5">{stat.label}</p>
            </div>
          ))}
        </div>

        {/* Charts row - side by side on md+ */}
        <div className="flex flex-col md:flex-row gap-4 lg:gap-6">

          {/* Monthly Revenue Chart */}
          <div className="flex-1 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md rounded-[24px] p-4 border border-slate-100 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-300 ease-out active:scale-[0.97]">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-bold text-slate-800 dark:text-white font-cairo">{t("financial.monthly")}</h3>
              <div className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#0dccf2]" />
                <span className="text-[10px] text-slate-400 font-cairo">{t("financial.revenue")}</span>
              </div>
            </div>
            <div className="flex items-end gap-1 h-32">
              {shifts.length > 0 ? shifts.slice(0, 6).map((sh) => {
                const revH = (sh.totalEarnings / maxVal) * 100;
                return (
                  <div key={sh.id} className="flex-1 flex flex-col items-center justify-end h-full">
                    <span className="text-[8px] text-slate-400 font-cairo mb-1">{formatCurrency(sh.totalEarnings)}</span>
                    <div className="w-full rounded-t-sm transition-all duration-500 bg-[#0dccf2]" style={{ height: `${revH}%`, minHeight: revH > 0 ? "4px" : "0" }} />
                  </div>
                );
              }) : (
                <div className="flex-1 text-center text-xs text-slate-400 font-cairo py-8">{t("common.noData")}</div>
              )}
            </div>
          </div>

          {/* Distribution Donut */}
          <div className="flex-1 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md rounded-[24px] p-4 border border-slate-100 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-300 ease-out active:scale-[0.97]">
            <h3 className="text-sm font-bold text-slate-800 dark:text-white mb-3 font-cairo">{t("financial.distribution")}</h3>
            <div className="flex flex-col items-center">
              <div className="relative inline-flex items-center justify-center mb-3">
                <svg className="w-32 h-32 -rotate-90" viewBox="0 0 128 128">
                  {(() => {
                    let cumulative = 0;
                    return dist.map((d, i) => {
                      const startOffset = cumulative;
                      cumulative += d.percentage;
                      const segLen = (d.percentage / 100) * donutCirc;
                      return (
                        <circle
                          key={d.label}
                          cx="64" cy="64" r={donutRadius}
                          fill="none"
                          stroke={DONUT_COLORS[i % DONUT_COLORS.length]}
                          strokeWidth="12"
                          strokeDasharray={`${segLen} ${donutCirc - segLen}`}
                          strokeDashoffset={-startOffset / 100 * donutCirc}
                        />
                      );
                    });
                  })()}
                </svg>
                <div className="absolute inset-0 flex flex-col items-center justify-center">
                  <span className="text-2xl font-bold text-slate-700 dark:text-white font-cairo">{formatNumber(totalCollected2)}</span>
                  <span className="text-[10px] text-slate-400 font-cairo">{t("financial.revenue")}</span>
                </div>
              </div>
              <div className="flex items-center gap-4">
                {dist.map((d, i) => (
                  <div key={d.label} className="flex items-center gap-1.5">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: DONUT_COLORS[i % DONUT_COLORS.length] }} />
                    <span className="text-[10px] text-slate-500 dark:text-slate-400 font-cairo">{d.label}</span>
                    <span className="text-[10px] font-bold text-slate-700 dark:text-white font-cairo">{formatNumber(d.percentage)}%</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

        </div>

        {/* Bottom row - Compare + Transactions side by side on md+ */}
        <div className="flex flex-col md:flex-row gap-4 lg:gap-6">

          {/* Monthly Compare */}
          <div className="flex-1 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md rounded-[24px] p-4 border border-slate-100 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-300 ease-out active:scale-[0.97]">
            <h3 className="text-sm font-bold text-slate-800 dark:text-white mb-3 font-cairo">{t("financial.monthlyCompare")}</h3>
            <div className="space-y-2.5">
              {shifts.slice(0, 5).map((sh) => (
                <div key={sh.id} className="flex items-center gap-2">
                  <span className="text-[10px] text-slate-400 w-14 shrink-0 font-cairo">{new Date(sh.date).toLocaleDateString(dateLocale, { numberingSystem: "latn", year: "numeric", month: "numeric", day: "numeric" }) || sh.date}</span>
                  <div className="flex-1">
                    <div className="flex items-center gap-1">
                      <div className="flex-1 h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div className="h-full bg-[#0dccf2] rounded-full" style={{ width: `${(sh.totalEarnings / maxVal) * 100}%` }} />
                      </div>
                      <span className="text-[10px] font-bold text-[#0dccf2] font-cairo w-16 text-left">{formatCurrency(sh.totalEarnings)}</span>
                    </div>
                  </div>
                </div>
              ))}
              {shifts.length === 0 && <p className="text-center text-xs text-slate-400 font-cairo py-4">{t("common.noData")}</p>}
            </div>
          </div>

          {/* Recent Transactions */}
          <div className="flex-1 bg-white/80 dark:bg-slate-900/80 backdrop-blur-md rounded-[24px] p-4 border border-slate-100 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.04)] transition-all duration-300 ease-out active:scale-[0.97]">
            <h3 className="text-sm font-bold text-slate-800 dark:text-white mb-3 font-cairo">{t("financial.recentTransactions")}</h3>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {rides.slice(0, 10).map((r) => (
                <div key={r.id} className="flex items-center justify-between p-2.5 bg-slate-50 dark:bg-slate-800/50 rounded-xl">
                  <div className="flex items-center gap-2">
                    <span className="material-symbols-outlined text-sm text-[#0dccf2]">add_circle</span>
                    <div>
                      <p className="text-xs font-bold text-slate-700 dark:text-slate-300 font-cairo">{r.platform} - {r.timestamp}</p>
                      <p className="text-[10px] text-slate-400 font-cairo">{formatNumber(r.distanceKM)} كم</p>
                    </div>
                  </div>
                  <span className="text-xs font-bold text-[#0dccf2] font-cairo">+{formatCurrency(r.fareEGP)}</span>
                </div>
              ))}
              {rides.length === 0 && <p className="text-center text-xs text-slate-400 font-cairo py-4">{t("common.noData")}</p>}
            </div>
          </div>

        </div>

      </div>
    </div>
  );
};

export default AdminPanel;
