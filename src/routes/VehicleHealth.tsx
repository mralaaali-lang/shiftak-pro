import React, { useState, useMemo } from "react";
import { useHealth, useUpdateHealth, useVehicle } from "../api/queries";
import { useMaintenanceLog, useAddMaintenanceRecord, useAddExpense } from "../api/queries";
import { useUI } from "../context/UIContext";
import { getVehicleSpec } from "../constants/vehicleSpecs";
import { getSafeUUID } from "../lib/uuid";

type ModalType = "oil_change" | "fuel" | null;

const statusColors: Record<string, string> = {
  good: "bg-green-500",
  warning: "bg-yellow-500",
  critical: "bg-red-500",
};

const statusText: Record<string, string> = {
  good: "جيد",
  warning: "تحذير",
  critical: "حرج",
};

const diagnosticTabs = ["المحرك", "الإطارات", "البطارية", "الزيت", "الفرامل"];

const VehicleHealth: React.FC = () => {
  const [activeTab, setActiveTab] = useState(0);
  const [modal, setModal] = useState<ModalType>(null);
  const [odometerInput, setOdometerInput] = useState("");
  const [costInput, setCostInput] = useState("");
  const [litersInput, setLitersInput] = useState("");

  const { data: health } = useHealth();
  const { data: vehicle } = useVehicle();
  const { data: maintenanceLog = [] } = useMaintenanceLog();
  const updateHealth = useUpdateHealth();
  const addRecord = useAddMaintenanceRecord();
  const addExpense = useAddExpense();
  const { t, formatNumber, formatCurrency } = useUI();

  const h = {
    currentOdometer: 0, lastOilChangeOdometer: 0, lastFuelOdometer: 0,
    tiresStatus: "good" as const, brakesStatus: "good" as const,
    lastFuelLiters: 0, lastFuelCost: 0, fuelPercentage: 0,
    ...(health || {}),
  };

  const specs = useMemo(() => {
    if (vehicle?.brand && vehicle?.model)
      return getVehicleSpec(vehicle.brand, vehicle.model);
    return undefined;
  }, [vehicle?.brand, vehicle?.model]);

  const oilInterval = specs?.oilChangeIntervalKm ?? 1000;
  const tankCapacity = specs?.tankCapacityLiters ?? 45;
  const oilDiff = h.currentOdometer - h.lastOilChangeOdometer;
  const oilRemainingKm = Math.max(0, oilInterval - oilDiff);
  const oilScore = Math.max(0, Math.min(100, Math.round(100 - (oilDiff / oilInterval) * 100)));
  const oilStatus = oilScore > 30 ? (oilScore > 70 ? "good" : "warning") : "critical";

  const systems = [
    { label: "المحرك", score: 95, status: "good", detail: "أداء المحرك ممتاز ومستقر على السرعات العالية والمنخفضة." },
    { label: "الإطارات", score: 88, status: h.tiresStatus, detail: "ضغط الإطارات منتظم ومستقر مع ظروف السرعة والطريق الحالية." },
    { label: "البطارية", score: 92, status: "good", detail: "جهد البطارية سليم تماماً وكفاءة الدينامو ممتازة." },
    {
      label: "الزيت",
      score: oilScore,
      status: oilStatus,
      detail: oilDiff >= oilInterval
        ? `تجاوزت موعد تغيير الزيت بـ ${formatNumber(oilDiff - oilInterval)} كم`
        : `باقي حوالي ${formatNumber(oilRemainingKm)} كم على موعد تغيير الزيت القادم`,
    },
    { label: "الفرامل", score: 85, status: h.brakesStatus, detail: "تيل الفرامل بحالة جيدة ونسبة الاستجابة سريعة وآمنة." },
  ];

  const currentSystem = systems[activeTab];
  const overallScore = Math.round((systems.reduce((acc, sys) => acc + sys.score, 0)) / 5);
  const circleCircumference = 2 * Math.PI * 56;
  const scorePercent = overallScore / 100;

  const openModal = (type: ModalType) => {
    setModal(type);
    setOdometerInput(String(h.currentOdometer || ""));
    setCostInput("");
    setLitersInput("");
  };

  const closeModal = () => setModal(null);

  const handleOilChange = async () => {
    const odometer = parseInt(odometerInput, 10);
    const cost = parseFloat(costInput);
    if (isNaN(odometer) || odometer <= 0 || isNaN(cost) || cost <= 0) return;
    if (odometer < h.lastOilChangeOdometer) {
      alert(`⚠️ قراءة العداد (${formatNumber(odometer)}) أقل من آخر تغيير زيت (${formatNumber(h.lastOilChangeOdometer)}).`);
      return;
    }

    const now = new Date().toISOString();
    const record = { id: getSafeUUID(), type: "oil_change" as const, timestamp: now, odometerReading: odometer, cost, detail: t("maintenance.timeline.oil_label") };
    const expense = { id: getSafeUUID(), timestamp: now, category: "maintenance" as const, amount: cost, description: t("maintenance.timeline.oil_label") };
    const healthUpdate = { lastOilChangeOdometer: odometer, currentOdometer: Math.max(h.currentOdometer, odometer) };

    try {
      await Promise.all([
        updateHealth.mutateAsync(healthUpdate),
        addRecord.mutateAsync(record),
        addExpense.mutateAsync(expense),
      ]);
    } catch {
      alert("❌ فشل الحفظ. حاول مرة أخرى.");
    }
    closeModal();
  };

  const handleFuelEntry = async () => {
    const liters = parseFloat(litersInput);
    const cost = parseFloat(costInput);
    if (isNaN(liters) || liters <= 0 || isNaN(cost) || cost <= 0) return;
    if (liters > tankCapacity) {
      alert(`⚠️ الكمية (${formatNumber(liters)} لتر) أكبر من سعة التنك (${formatNumber(tankCapacity)} لتر).`);
      return;
    }

    const newFuelPct = Math.min(100, Math.round((liters / tankCapacity) * 100));
    const now = new Date().toISOString();
    const record = { id: getSafeUUID(), type: "fuel" as const, timestamp: now, odometerReading: h.currentOdometer, cost, detail: t("maintenance.timeline.fuel_label", { liters }), liters };
    const expense = { id: getSafeUUID(), timestamp: now, category: "fuel" as const, amount: cost, description: t("maintenance.timeline.fuel_label", { liters }) };
    const healthUpdate = { lastFuelLiters: liters, lastFuelCost: cost, fuelPercentage: newFuelPct, lastFuelOdometer: h.currentOdometer, lastFuelTime: now };

    try {
      await Promise.all([
        updateHealth.mutateAsync(healthUpdate),
        addRecord.mutateAsync(record),
        addExpense.mutateAsync(expense),
      ]);
    } catch {
      alert("❌ فشل الحفظ. حاول مرة أخرى.");
    }
    closeModal();
  };

  return (
    <div className="flex-1 overflow-y-auto p-4 space-y-4 pb-24 bg-slate-50 dark:bg-[#0f172a]" dir="rtl">
      {/* Header with status badge */}
      <div className="max-w-sm mx-auto flex items-center justify-between">
        <div>
          <h1 className="text-xl font-bold font-cairo text-slate-800 dark:text-white">{t("vehicle.title")}</h1>
          <p className="text-xs text-slate-400 font-cairo">{t("vehicle.subtitle")}</p>
        </div>
        <div className={"flex items-center gap-1 px-3 py-1 rounded-full font-cairo transition-all duration-300 " + statusColors[oilStatus] + " text-white text-xs shadow-lg"}>
          <span className="material-symbols-outlined text-xs">check_circle</span>
          <span>{statusText[oilStatus]}</span>
        </div>
      </div>

      {/* Overall Health Score + Fuel Gauge side by side */}
      <div className="max-w-sm mx-auto grid grid-cols-2 gap-3">
        <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md rounded-[24px] p-4 border border-slate-100 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.04)] text-center">
          <div className="relative inline-flex items-center justify-center mb-2">
            <svg className="w-24 h-24 -rotate-90 drop-shadow-[0_0_6px_rgba(13,204,242,0.5)]" viewBox="0 0 128 128">
              <circle cx="64" cy="64" r="56" fill="none" stroke="#e2e8f0" strokeWidth="12" />
              <circle
                cx="64" cy="64" r="56" fill="none" stroke="#0dccf2" strokeWidth="12"
                strokeDasharray={`${circleCircumference * scorePercent} ${circleCircumference * (1 - scorePercent)}`}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xl font-bold text-[#0dccf2] drop-shadow-[0_0_6px_rgba(13,204,242,0.5)] font-cairo">{formatNumber(overallScore)}%</span>
            </div>
          </div>
          <p className="text-xs font-bold text-slate-800 dark:text-white font-cairo">{t("vehicle.overall")}</p>
          <p className="text-[10px] text-slate-400 font-cairo mt-1">{t("vehicle.odometer", { km: formatNumber(h.currentOdometer) })}</p>
        </div>

        {/* Fuel gauge card */}
        <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md rounded-[24px] p-4 border border-slate-100 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.04)] text-center flex flex-col items-center justify-center">
          <div className="relative inline-flex items-center justify-center mb-2">
            <svg className="w-24 h-24 drop-shadow-[0_0_6px_rgba(245,158,11,0.5)]" viewBox="0 0 128 128">
              <circle cx="64" cy="64" r="56" fill="none" stroke="#e2e8f0" strokeWidth="12" />
              <circle
                cx="64" cy="64" r="56" fill="none" stroke="#f59e0b" strokeWidth="12"
                strokeDasharray={`${(h.fuelPercentage / 100) * circleCircumference} ${circleCircumference - (h.fuelPercentage / 100) * circleCircumference}`}
                strokeLinecap="round"
              />
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="text-xl font-bold text-amber-500 drop-shadow-[0_0_6px_rgba(245,158,11,0.5)] font-cairo">{formatNumber(h.fuelPercentage)}%</span>
            </div>
          </div>
          <p className="text-xs font-bold text-slate-800 dark:text-white font-cairo">{t("maintenance.fuelPercent", { pct: h.fuelPercentage })}</p>
          <p className="text-[10px] text-slate-400 font-cairo mt-1">{formatNumber(tankCapacity)} لتر سعة</p>
        </div>
      </div>

      {/* Quick Action Floating Pills */}
      <div className="max-w-sm mx-auto sticky top-0 z-10">
        <div className="flex gap-2">
          <button
            onClick={() => openModal("oil_change")}
            disabled={updateHealth.isPending}
            className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-slate-900/90 dark:bg-slate-800/90 backdrop-blur-sm border border-slate-700/50 text-white shadow-xl transition-all duration-300 ease-out active:scale-95 hover:brightness-110 cursor-pointer font-cairo text-xs font-bold"
          >
            <span className="material-symbols-outlined text-[#0dccf2] text-lg drop-shadow-[0_0_4px_rgba(13,204,242,0.6)]">oil_barrel</span>
            {t("maintenance.quickOil")}
          </button>
          <button
            onClick={() => openModal("fuel")}
            disabled={updateHealth.isPending}
            className="flex-1 flex items-center justify-center gap-2 py-3 px-4 rounded-full bg-slate-900/90 dark:bg-slate-800/90 backdrop-blur-sm border border-slate-700/50 text-white shadow-xl transition-all duration-300 ease-out active:scale-95 hover:brightness-110 cursor-pointer font-cairo text-xs font-bold"
          >
            <span className="material-symbols-outlined text-amber-500 text-lg drop-shadow-[0_0_4px_rgba(245,158,11,0.6)]">local_gas_station</span>
            {t("maintenance.quickFuel")}
          </button>
        </div>
      </div>

      {/* Vehicle Specs Info */}
      {specs && (
        <div className="max-w-sm mx-auto">
          <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md rounded-[24px] p-3 border border-slate-100 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
            <div className="grid grid-cols-3 gap-2 text-center">
              <div>
                <p className="text-[10px] text-slate-400 font-cairo">سعة التنك</p>
                <p className="text-sm font-bold text-slate-700 dark:text-white font-cairo">{formatNumber(specs.tankCapacityLiters)} لتر</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-400 font-cairo">زيت كل</p>
                <p className="text-sm font-bold text-slate-700 dark:text-white font-cairo">{formatNumber(specs.oilChangeIntervalKm)} كم</p>
              </div>
              <div>
                <p className="text-[10px] text-slate-400 font-cairo">متبقي زيت</p>
                <p className="text-sm font-bold text-slate-700 dark:text-white font-cairo">
                  {oilDiff >= oilInterval
                    ? `-${formatNumber(oilDiff - oilInterval)}`
                    : formatNumber(oilRemainingKm)}
                </p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Diagnostic Tabs */}
      <div className="max-w-sm mx-auto overflow-x-auto py-1">
        <div className="flex gap-1.5 bg-slate-200/60 dark:bg-slate-800/60 backdrop-blur-sm p-1 rounded-xl">
          {diagnosticTabs.map((tab, i) => (
            <button
              key={tab}
              onClick={() => setActiveTab(i)}
              className={"flex-1 py-2 px-3 rounded-lg text-xs font-bold font-cairo whitespace-nowrap transition-all duration-300 ease-out active:scale-[0.97] " + (activeTab === i ? "bg-[#0dccf2] text-white shadow-lg drop-shadow-[0_0_4px_rgba(13,204,242,0.4)]" : "text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700")}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Selected System Detail */}
      {currentSystem && (
        <div className="max-w-sm mx-auto">
          <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md rounded-[24px] p-4 border border-slate-100 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.04)] space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="font-bold text-slate-800 dark:text-white font-cairo">{currentSystem.label}</h3>
              <span className={"px-2 py-0.5 rounded-full text-white text-[10px] font-cairo shadow-md transition-all duration-300 " + statusColors[currentSystem.status]}>
                {statusText[currentSystem.status]}
              </span>
            </div>
            <div className="flex items-center gap-4">
              <div className="relative inline-flex items-center justify-center shrink-0 w-16 h-16">
                <svg className="w-16 h-16 -rotate-90 drop-shadow-[0_0_4px_rgba(13,204,242,0.5)]" viewBox="0 0 80 80">
                  <circle cx="40" cy="40" r="34" fill="none" stroke="#e2e8f0" strokeWidth="6" />
                  <circle
                    cx="40" cy="40" r="34" fill="none" stroke="#0dccf2" strokeWidth="6"
                    strokeDasharray={`${(currentSystem.score) * 2.13} ${213 - (currentSystem.score) * 2.13}`}
                    strokeLinecap="round"
                  />
                </svg>
                <span className="absolute text-sm font-bold text-slate-700 dark:text-white">{currentSystem.score}%</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-cairo leading-relaxed">{currentSystem.detail}</p>
            </div>
          </div>
        </div>
      )}

      {/* Oil Change Modal */}
      {modal === "oil_change" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4" onClick={closeModal}>
          <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-[24px] p-5 w-full max-w-xs border border-slate-100 dark:border-slate-700 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-sm font-bold text-slate-800 dark:text-white font-cairo mb-4">{t("maintenance.quickOil")}</h3>
            <div className="space-y-3">
              <div>
                <label className="text-[10px] text-slate-400 font-cairo block mb-1">{t("maintenance.currentOdometer")}</label>
                <input
                  type="number"
                  value={odometerInput}
                  onChange={(e) => setOdometerInput(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-100/80 dark:bg-slate-800/80 backdrop-blur-sm border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-white font-semibold outline-none focus:border-[#0dccf2] focus:ring-1 focus:ring-[#0dccf2]/30 transition-all duration-300 font-cairo"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 font-cairo block mb-1">{t("maintenance.oilChangeCost")}</label>
                <input
                  type="number"
                  value={costInput}
                  onChange={(e) => setCostInput(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-100/80 dark:bg-slate-800/80 backdrop-blur-sm border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-white font-semibold outline-none focus:border-[#0dccf2] focus:ring-1 focus:ring-[#0dccf2]/30 transition-all duration-300 font-cairo"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button onClick={closeModal} className="flex-1 p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-500 dark:text-slate-400 font-cairo hover:bg-slate-200 dark:hover:bg-slate-700 transition-all duration-300 ease-out active:scale-[0.97] cursor-pointer">
                  {t("maintenance.cancel")}
                </button>
                <button onClick={handleOilChange} className="flex-1 p-2.5 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 text-xs font-bold text-white font-cairo hover:brightness-110 transition-all duration-300 ease-out active:scale-[0.97] shadow-lg cursor-pointer">
                  {t("maintenance.confirm")}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Fuel Entry Modal */}
      {modal === "fuel" && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-sm px-4" onClick={closeModal}>
          <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-[24px] p-5 w-full max-w-xs border border-slate-100 dark:border-slate-700 shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <h3 className="text-sm font-bold text-slate-800 dark:text-white font-cairo mb-4">{t("maintenance.quickFuel")}</h3>
            <div className="space-y-3">
              <div>
                <label className="text-[10px] text-slate-400 font-cairo block mb-1">{t("maintenance.fuelLiters")}</label>
                <input
                  type="number"
                  value={litersInput}
                  onChange={(e) => setLitersInput(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-100/80 dark:bg-slate-800/80 backdrop-blur-sm border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-white font-semibold outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500/30 transition-all duration-300 font-cairo"
                />
              </div>
              <div>
                <label className="text-[10px] text-slate-400 font-cairo block mb-1">{t("maintenance.fuelCost")}</label>
                <input
                  type="number"
                  value={costInput}
                  onChange={(e) => setCostInput(e.target.value)}
                  className="w-full text-xs p-2.5 bg-slate-100/80 dark:bg-slate-800/80 backdrop-blur-sm border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-white font-semibold outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500/30 transition-all duration-300 font-cairo"
                />
              </div>
              <div className="flex gap-2 pt-2">
                <button onClick={closeModal} className="flex-1 p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-500 dark:text-slate-400 font-cairo hover:bg-slate-200 dark:hover:bg-slate-700 transition-all duration-300 ease-out active:scale-[0.97] cursor-pointer">
                  {t("maintenance.cancel")}
                </button>
                <button onClick={handleFuelEntry} className="flex-1 p-2.5 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-xs font-bold text-white font-cairo hover:brightness-110 transition-all duration-300 ease-out active:scale-[0.97] shadow-lg cursor-pointer">
                  {t("maintenance.confirm")}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Maintenance Timeline */}
      <div className="max-w-sm mx-auto">
        <div className="bg-white/80 dark:bg-slate-900/80 backdrop-blur-md rounded-[24px] p-4 border border-slate-100 dark:border-slate-800 shadow-[0_8px_30px_rgb(0,0,0,0.04)]">
          <h3 className="text-sm font-bold text-slate-800 dark:text-white font-cairo mb-4">{t("maintenance.log")}</h3>
          {maintenanceLog.length === 0 ? (
            <p className="text-center text-xs text-slate-400 font-cairo py-6">{t("maintenance.noLogs")}</p>
          ) : (
            <div className="relative max-h-64 overflow-y-auto">
              {/* Vertical timeline line */}
              <div className="absolute right-[15px] top-2 bottom-2 w-px bg-slate-200 dark:bg-slate-700" />
              <div className="space-y-3">
                {maintenanceLog.slice(0, 20).map((rec) => (
                  <div key={rec.id} className="flex items-start gap-3 relative">
                    {/* Glowing dot */}
                    <div className={"w-2 h-2 rounded-full mt-1.5 shrink-0 ring-4 z-10 " + (rec.type === "oil_change" ? "bg-green-500 ring-green-500/20 drop-shadow-[0_0_6px_rgba(34,197,94,0.5)]" : "bg-blue-500 ring-blue-500/20 drop-shadow-[0_0_6px_rgba(59,130,246,0.5)]")} />
                    <div className="flex-1 min-w-0 bg-slate-50/80 dark:bg-slate-800/40 backdrop-blur-sm rounded-xl p-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-bold text-slate-700 dark:text-slate-300 font-cairo truncate">{rec.detail}</p>
                        <span className="text-xs font-bold text-slate-700 dark:text-white font-cairo shrink-0">{formatCurrency(rec.cost)}</span>
                      </div>
                      <p className="text-[10px] text-slate-400 font-cairo mt-0.5">
                        {new Date(rec.timestamp).toLocaleDateString("ar-EG", { numberingSystem: "latn", year: "numeric", month: "numeric", day: "numeric" })} · {formatNumber(rec.odometerReading)} كم
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

    </div>
  );
};

export default VehicleHealth;
