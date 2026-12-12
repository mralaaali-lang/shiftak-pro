import React, { useState, useRef, useEffect } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { useAddRide, useAddExpense, useAddMaintenanceRecord, useUpdateHealth, useVehicle, useHealth, useRides, useNotifications, useAddNotification, useDismissNotification } from "../api/queries";
import { KEYS } from "../api/queries/keys";
import { parseRideText, formatParsePreview, type ParsedRide } from "../services/rideParser";
import { useUI } from "../context/UIContext";
import { getVehicleSpec } from "../constants/vehicleSpecs";
import { defaultHealth as defHealth } from "../constants/defaults";
import { getSafeUUID } from "../lib/uuid";
import AlertCard from "./assistant/AlertCard";
import RideConfirmCard from "./assistant/RideConfirmCard";
import OilModal from "./assistant/OilModal";
import FuelModal from "./assistant/FuelModal";

interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  text: string;
  alertType?: "fuel" | "oil" | "goal";
  alertId?: string;
}

interface PendingAction {
  parsed: ParsedRide;
  originalText: string;
}

const GOAL_AMOUNT = 1000;

const SmartAssistant: React.FC = () => {
  const { locale } = useUI();
  const isAr = locale === "ar";
  const WELCOME_MSG = isAr
    ? "مرحباً 👋 أنا مساعدك الذكي! أرسل لي رسالة توصيلة (مثل: 'أوبر ٥٠ كاش') أو صيانة (مثل: 'غيرت زيت ٣٠٠ ج') وسأسجلها فوراً."
    : "Hi 👋 I'm your smart assistant! Send me a ride message (e.g. 'Uber 50 cash') or maintenance (e.g. 'Oil change 300 EGP') and I'll log it instantly.";
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatMessage[]>([
    { id: "welcome", role: "assistant", text: WELCOME_MSG },
  ]);
  const [input, setInput] = useState("");
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [editingFare, setEditingFare] = useState("");
  const [showOilModal, setShowOilModal] = useState(false);
  const [showFuelModal, setShowFuelModal] = useState(false);
  const [oilOdometer, setOilOdometer] = useState("");
  const [oilCost, setOilCost] = useState("");
  const [fuelLiters, setFuelLiters] = useState("");
  const [fuelCost, setFuelCost] = useState("");
  const listRef = useRef<HTMLDivElement>(null);

  const dismissedAlerts = useRef<Set<string>>(new Set());
  const goalNotified = useRef(false);

  const { data: persistedNotifications = [] } = useNotifications();
  const addNotification = useAddNotification();
  const dismissNotification = useDismissNotification();
  const addRide = useAddRide();
  const addExpense = useAddExpense();
  const addRecord = useAddMaintenanceRecord();
  const updateHealth = useUpdateHealth();
  const { data: vehicle } = useVehicle();
  const { data: health } = useHealth();
  const { data: rides = [] } = useRides();
  const { t, formatCurrency, formatNumber } = useUI();
  const queryClient = useQueryClient();

  const h = { ...defHealth, ...(health || {}) };

  const specs = vehicle?.brand && vehicle?.model ? getVehicleSpec(vehicle.brand, vehicle.model) : undefined;
  const oilInterval = specs?.oilChangeIntervalKm ?? 1000;
  const tankCapacity = specs?.tankCapacityLiters ?? 45;
  const oilDiff = h.currentOdometer - h.lastOilChangeOdometer;
  const oilRemainingPct = Math.max(0, 1 - oilDiff / oilInterval);
  const totalEarnings = rides.reduce((s, r) => s + r.fareEGP, 0);

  useEffect(() => {
    if (listRef.current) listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages]);

  const persistedNotifRef = useRef(persistedNotifications);
  persistedNotifRef.current = persistedNotifications;

  useEffect(() => {
    if (!open) return;

    const checkAndInject = () => {
      if (!open) return;
      const qc = queryClient;
      const undismissed = persistedNotifRef.current.filter((n) => !n.dismissed);
      const has = (type: string) => undismissed.some((n) => n.type === type);

      const freshRides: Array<{ fareEGP: number }> = qc.getQueryData([KEYS.rides]) || [];
      const freshHealth = qc.getQueryData([KEYS.health]) as Record<string, unknown> | undefined;
      const freshVehicle = qc.getQueryData([KEYS.vehicle]) as Record<string, unknown> | undefined;

      const fh: Record<string, unknown> = {
        ...defHealth as unknown as Record<string, unknown>,
        ...(freshHealth || {}),
      };
      const fs = freshVehicle?.brand && freshVehicle?.model
        ? getVehicleSpec(freshVehicle.brand as string, freshVehicle.model as string)
        : undefined;
      const foi = fs?.oilChangeIntervalKm ?? 1000;
      const ftc = fs?.tankCapacityLiters ?? 45;
      const fod = (fh.currentOdometer as number) - (fh.lastOilChangeOdometer as number);
      const forp = Math.max(0, 1 - fod / foi);
      const fte = freshRides.reduce((s, r) => s + r.fareEGP, 0);

      const fuelLow = (fh.fuelPercentage as number) > 0 && (fh.fuelPercentage as number) < 20 && !dismissedAlerts.current.has("fuel") && !has("fuel");
      const oilDue = forp > 0 && forp < 0.2 && !dismissedAlerts.current.has("oil") && !has("oil");
      const goalHit = fte >= GOAL_AMOUNT && !goalNotified.current && !has("goal");

      if (fuelLow) {
        dismissedAlerts.current.add("fuel");
        const id = getSafeUUID();
        addNotification.mutateAsync({
          id, type: "fuel",
          message: `⛽ تنبيه: متبقي ${formatNumber(fh.fuelPercentage as number)}% فقط من سعة التنك (${formatNumber(ftc)} لتر).`,
          timestamp: new Date().toISOString(), dismissed: false,
        }).then(() => qc.invalidateQueries({ queryKey: [KEYS.notifications] }));
        setMessages((prev) => [...prev, { id, role: "assistant", text: `⛽ تنبيه: متبقي ${formatNumber(fh.fuelPercentage as number)}% فقط من سعة التنك (${formatNumber(ftc)} لتر).`, alertType: "fuel", alertId: id }]);
      }

      if (oilDue) {
        dismissedAlerts.current.add("oil");
        const id = getSafeUUID();
        addNotification.mutateAsync({
          id, type: "oil",
          message: `🛢️ تنبيه: باقي ${formatNumber(Math.round(forp * 100))}% على موعد التغيير (${formatNumber(foi)} كم).`,
          timestamp: new Date().toISOString(), dismissed: false,
        }).then(() => qc.invalidateQueries({ queryKey: [KEYS.notifications] }));
        setMessages((prev) => [...prev, { id, role: "assistant", text: `🛢️ تنبيه: باقي ${formatNumber(Math.round(forp * 100))}% على موعد التغيير (${formatNumber(foi)} كم).`, alertType: "oil", alertId: id }]);
      }

      if (goalHit) {
        goalNotified.current = true;
        const id = getSafeUUID();
        addNotification.mutateAsync({
          id, type: "goal",
          message: `🎉 تهانينا! حققت هدف اليوم (${formatCurrency(GOAL_AMOUNT)}) 👏`,
          timestamp: new Date().toISOString(), dismissed: false,
        }).then(() => qc.invalidateQueries({ queryKey: [KEYS.notifications] }));
        setMessages((prev) => [...prev, { id, role: "assistant", text: `🎉 تهانينا! حققت هدف اليوم (${formatCurrency(GOAL_AMOUNT)}) 👏`, alertType: "goal", alertId: id }]);
      }
    };

    checkAndInject();
    const interval = open ? setInterval(checkAndInject, 30000) : null;
    return () => { if (interval) clearInterval(interval); };
  }, [open, formatCurrency, formatNumber, addNotification, queryClient]);

  const dismissAlert = (id: string) => {
    dismissNotification.mutate(id);
    setMessages((prev) => prev.filter((m) => m.id !== id));
  };

  const pushUserMessage = (text: string) => {
    setMessages((prev) => [...prev, { id: `u-${getSafeUUID()}`, role: "user", text }]);
  };

  const pushAssistantMessage = (text: string) => {
    setMessages((prev) => [...prev, { id: `a-${getSafeUUID()}`, role: "assistant", text }]);
  };

  const handleQuickOilChange = async () => {
    const odometer = parseInt(oilOdometer, 10);
    const cost = parseFloat(oilCost);
    if (isNaN(odometer) || odometer <= 0 || isNaN(cost) || cost <= 0) return;
    if (odometer < h.lastOilChangeOdometer) {
      pushAssistantMessage(`⚠️ قراءة العداد (${formatNumber(odometer)}) أقل من آخر تغيير زيت مسجل (${formatNumber(h.lastOilChangeOdometer)}). يرجى التحقق.`);
      return;
    }

    const now = new Date().toISOString();
    const record = { id: getSafeUUID(), type: "oil_change" as const, timestamp: now, odometerReading: odometer, cost, detail: t("maintenance.timeline.oil_label") };
    const expense = { id: getSafeUUID(), timestamp: now, category: "maintenance" as const, amount: cost, description: t("maintenance.timeline.oil_label") };
    const healthUpdate = { lastOilChangeOdometer: odometer, currentOdometer: Math.max(h.currentOdometer, odometer) };

    try {
      await Promise.all([
        addRecord.mutateAsync(record),
        addExpense.mutateAsync(expense),
        updateHealth.mutateAsync(healthUpdate),
      ]);
      pushAssistantMessage(`✅ تم تسجيل غيار الزيت عند ${formatNumber(odometer)} كم بتكلفة ${formatCurrency(cost)}`);
    } catch {
      pushAssistantMessage("❌ فشل تسجيل غيار الزيت. حاول مرة أخرى.");
    }
    setShowOilModal(false);
    setOilOdometer("");
    setOilCost("");
  };

  const handleQuickFuel = async () => {
    const liters = parseFloat(fuelLiters);
    const cost = parseFloat(fuelCost);
    if (isNaN(liters) || liters <= 0 || isNaN(cost) || cost <= 0) return;
    if (liters > tankCapacity) {
      pushAssistantMessage(`⚠️ الكمية المدخلة (${formatNumber(liters)} لتر) أكبر من سعة التنك (${formatNumber(tankCapacity)} لتر). يرجى التحقق.`);
      return;
    }

    const newPct = Math.min(100, Math.round((liters / tankCapacity) * 100));
    const now = new Date().toISOString();
    const record = { id: getSafeUUID(), type: "fuel" as const, timestamp: now, odometerReading: h.currentOdometer, cost, detail: t("maintenance.timeline.fuel_label", { liters }), liters };
    const expense = { id: getSafeUUID(), timestamp: now, category: "fuel" as const, amount: cost, description: t("maintenance.timeline.fuel_label", { liters }) };
    const healthUpdate = { lastFuelLiters: liters, lastFuelCost: cost, fuelPercentage: newPct, lastFuelOdometer: h.currentOdometer, lastFuelTime: now };

    try {
      await Promise.all([
        addRecord.mutateAsync(record),
        addExpense.mutateAsync(expense),
        updateHealth.mutateAsync(healthUpdate),
      ]);
      pushAssistantMessage(`✅ تم تسجيل ${formatNumber(liters)} لتر وقود بتكلفة ${formatCurrency(cost)}`);
    } catch {
      pushAssistantMessage("❌ فشل تسجيل الوقود. حاول مرة أخرى.");
    }
    setShowFuelModal(false);
    setFuelLiters("");
    setFuelCost("");
  };

  const handleSend = () => {
    const trimmed = input.trim();
    if (!trimmed) return;
    pushUserMessage(trimmed);
    setInput("");
    setPendingAction(null);

    const parsed = parseRideText(trimmed);
    if (!parsed) {
      pushAssistantMessage("لم أتمكن من التعرف على بيانات الرحلة أو الصيانة. حاول كتابة شيء مثل: 'أوبر ٥٠ كاش' أو 'غيرت زيت ٣٠٠ ج'.");
      return;
    }

    if (parsed.type === "maintenance_suggestion") {
      const tankInfo = specs ? `سعة التنك: ${formatNumber(specs.tankCapacityLiters)} لتر` : "";
      if (parsed.category === "oil_change") {
        pushAssistantMessage(`🔧 تم الكشف عن طلب تغيير زيت.\n${tankInfo}\nلتسجيل الصيانة، استخدم شاشة صحة المركبة وأدخل التكلفة وقراءة العداد.`);
      } else {
        pushAssistantMessage(`⛽ تم الكشف عن طلب تموين وقود.\n${tankInfo}\nلتسجيل التفويلة، استخدم شاشة صحة المركبة وأدخل اللترات والتكلفة.`);
      }
    } else {
      setPendingAction({ parsed, originalText: trimmed });
      const preview = formatParsePreview(parsed);
      pushAssistantMessage(`تم الكشف عن رحلة: ${preview}\nهل تريد تأكيد التسجيل؟`);
    }
  };

  const handleConfirmRide = () => {
    if (!pendingAction || pendingAction.parsed.type !== "ride") return;
    const p = pendingAction.parsed;
    const fare = editingFare ? parseFloat(editingFare) : p.fare;
    addRide.mutate({
      platform: p.appName,
      distanceKM: p.distanceKm ?? 0,
      fareEGP: fare,
      paymentMethod: p.paymentMethod === "card" ? "wallet" : "cash",
    });
    pushAssistantMessage(`✅ تم تسجيل الرحلة: ${formatParsePreview({ ...p, fare })}`);
    setPendingAction(null);
    setEditingFare("");
  };

  const handleEditFare = () => {
    if (!pendingAction) return;
    const fare = parseFloat(editingFare);
    if (isNaN(fare) || fare <= 0) return;
    setPendingAction({ ...pendingAction, parsed: { ...pendingAction.parsed, fare } });
    pushAssistantMessage(`تم تعديل المبلغ إلى ${formatCurrency(fare)}. قم بالتأكيد الآن.`);
  };

  const alertActions: Record<string, { label: string; icon: string; action: () => void }> = {
    fuel: { label: "تسجيل وقود", icon: "local_gas_station", action: () => { setShowFuelModal(true); setFuelLiters(""); setFuelCost(""); } },
    oil: { label: "تسجيل غيار زيت", icon: "oil_barrel", action: () => { setShowOilModal(true); setOilOdometer(String(h.currentOdometer)); setOilCost(""); } },
    goal: { label: "عرض الإنجاز", icon: "celebration", action: () => {} },
  };

  return (
    <>
      <button onClick={() => setOpen(true)}
        className="fixed bottom-6 left-6 z-40 w-14 h-14 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 text-white shadow-xl hover:brightness-110 active:scale-95 transition-all duration-300 ease-out flex items-center justify-center cursor-pointer">
        <span className="material-symbols-outlined text-2xl">smart_toy</span>
      </button>

      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setOpen(false)} />
          <div className="relative bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl w-full sm:max-w-sm h-[80vh] sm:h-[70vh] rounded-t-[24px] sm:rounded-[24px] border border-slate-100 dark:border-slate-700 shadow-2xl flex flex-col animate-in slide-in-from-bottom duration-200" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between p-4 border-b border-slate-100 dark:border-slate-800 shrink-0">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-gradient-to-br from-cyan-500 to-blue-600 flex items-center justify-center">
                  <span className="material-symbols-outlined text-white text-sm">smart_toy</span>
                </div>
                <div>
                  <span className="text-sm font-bold text-slate-800 dark:text-white font-cairo">المساعد الذكي</span>
                  <span className="text-[10px] text-emerald-500 block">متصل</span>
                </div>
              </div>
              <button onClick={() => setOpen(false)}
                className="w-8 h-8 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors cursor-pointer">
                <span className="material-symbols-outlined text-sm text-slate-400">close</span>
              </button>
            </div>

            <div ref={listRef} className="flex-1 overflow-y-auto p-4 space-y-3">
              {messages.map((msg) => {
                if (msg.alertType && msg.alertId) {
                  const action = alertActions[msg.alertType];
                  return (
                    <div key={msg.id} className="flex justify-start">
                      <div className="max-w-[92%] w-full">
                        <AlertCard
                          id={msg.alertId}
                          text={msg.text}
                          alertType={msg.alertType}
                          onDismiss={dismissAlert}
                          actionLabel={action.label}
                          actionIcon={action.icon}
                          onAction={action.action}
                        />
                      </div>
                    </div>
                  );
                }

                return (
                  <div key={msg.id} className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[85%] p-3 rounded-[20px] text-xs leading-relaxed font-cairo ${
                      msg.role === "user"
                        ? "bg-gradient-to-br from-cyan-500 to-blue-600 text-white rounded-bl-md shadow-md"
                        : "bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-br-md"
                    }`}>
                      {msg.text}
                    </div>
                  </div>
                );
              })}

              <RideConfirmCard
                pendingAction={pendingAction}
                editingFare={editingFare}
                onFareChange={setEditingFare}
                onEditFare={handleEditFare}
                onConfirm={handleConfirmRide}
                onCancel={() => { setPendingAction(null); setEditingFare(""); }}
                isPending={addRide.isPending}
                formatCurrency={formatCurrency}
                formatNumber={formatNumber}
              />
            </div>

            <div className="p-4 border-t border-slate-100 dark:border-slate-800 shrink-0">
              <div className="flex items-center gap-2">
                <input type="text" value={input} onChange={(e) => setInput(e.target.value)}
                  onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                  placeholder="اكتب رسالة توصيلة أو صيانة..."
                  className="flex-1 text-xs p-3 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-300 outline-none focus:border-cyan-500 transition-colors font-cairo" dir="rtl" />
                <button onClick={handleSend} disabled={!input.trim()}
                  className="w-10 h-10 rounded-xl bg-gradient-to-br from-cyan-500 to-blue-600 text-white flex items-center justify-center hover:brightness-110 active:scale-95 transition-all duration-300 ease-out shadow-lg cursor-pointer disabled:opacity-50 shrink-0">
                  <span className="material-symbols-outlined text-sm">send</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <OilModal
        open={showOilModal}
        odometer={oilOdometer}
        cost={oilCost}
        currentOdometer={h.currentOdometer}
        onOdometerChange={setOilOdometer}
        onCostChange={setOilCost}
        onConfirm={handleQuickOilChange}
        onClose={() => setShowOilModal(false)}
      />

      <FuelModal
        open={showFuelModal}
        liters={fuelLiters}
        cost={fuelCost}
        onLitersChange={setFuelLiters}
        onCostChange={setFuelCost}
        onConfirm={handleQuickFuel}
        onClose={() => setShowFuelModal(false)}
      />
    </>
  );
};

export default SmartAssistant;
