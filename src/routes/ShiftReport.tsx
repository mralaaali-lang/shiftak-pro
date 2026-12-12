import React, { useState, useRef, useEffect } from "react";
import { useShift, useShifts, useStartShift, useEndShift, useAddRide, useRemainingShiftsToday } from "../api/queries";
import { useUI } from "../context/UIContext";
import { RIDE_APPS, getAppName, findAppId } from "../data/rideApps";
import { getSafeUUID } from "../lib/uuid";

interface RideOrderLocal {
  platform: string;
  appFare: number;
  customerFare: number;
  paymentType: string;
}

interface ChatMessage {
  id: string;
  sender: "user" | "ai";
  text: string;
  timestamp: string;
}

interface ReportData {
  date: string;
  drivenKM: number;
  appType: string;
  appTotal: number;
  customerTotal: number;
  tipTotal: number;
  cashCollected: number;
  digitalCollected: number;
  gasCostEstimate: number;
}

const ShiftReport: React.FC = () => {
  const { locale, formatCurrency, formatNumber } = useUI();
  const { data: shift } = useShift();
  const { data: pastShifts = [] } = useShifts();
  const startShift = useStartShift();
  const endShift = useEndShift();
  const addRide = useAddRide();

  const isActive = shift?.isActive ?? false;
  const remainingShifts = useRemainingShiftsToday();

  const [hasSeenGuide] = useState(() => localStorage.getItem("hasSeenShiftGuide") === "true");
  const [showGuide, setShowGuide] = useState(!hasSeenGuide);

  const [selectedApp, setSelectedApp] = useState(RIDE_APPS[0].id);
  const [startKM, setStartKM] = useState("");
  const [startCash, setStartCash] = useState("");
  const [endKM, setEndKM] = useState("");
  const [cashCollected, setCashCollected] = useState("");
  const [digitalCollected, setDigitalCollected] = useState("");

  const [chatInput, setChatInput] = useState("");
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [rideOrders, setRideOrders] = useState<RideOrderLocal[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const [showEndModal, setShowEndModal] = useState(false);
  const [showReport, setShowReport] = useState(false);
  const [reportData, setReportData] = useState<ReportData | null>(null);

  const totalAppEarnings = rideOrders.reduce((acc, cur) => acc + cur.appFare, 0);
  const totalCustomerCollected = rideOrders.reduce((acc, cur) => acc + cur.customerFare, 0);
  const totalTipEarnings = Math.max(0, totalCustomerCollected - totalAppEarnings);
  const calcDrivenKM = endKM ? Math.max(0, Number(endKM) - Number(startKM)) : 0;

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (isActive && messages.length === 0) {
      const t = new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });
      setMessages([{
        id: "welcome-msg",
        sender: "ai",
        text: `مرحباً! سجل التوصيلات عبر المحادثة.\nمثال: "${getAppName(shift?.appId || selectedApp, locale)} 50 والعميل 60"`,
        timestamp: t,
      }]);
    }
  }, [isActive, shift?.appId, selectedApp]);

  const dismissGuide = () => {
    localStorage.setItem("hasSeenShiftGuide", "true");
    setShowGuide(false);
  };

  const handleStartShift = (e: React.FormEvent) => {
    e.preventDefault();
    if (!startKM || isNaN(Number(startKM))) return alert(locale === "ar" ? "يرجى إدخال قراءة عداد صحيحة" : "Please enter a valid odometer reading");
    if (isActive) return;
    if (remainingShifts !== Infinity && remainingShifts <= 0) return alert(locale === "ar" ? "لقد استنفدت رصيد الشفتات لهذا الشهر. قم بترقية باقتك." : "You've exhausted your shift quota for this month. Upgrade your plan.");
    startShift.mutate({ odometer: Number(startKM), cash: Number(startCash) || 0, appId: selectedApp, startedAt: Date.now() });
    setRideOrders([]);
    setMessages([]);
    setShowReport(false);
  };

  const handleSendChatMessage = (e: React.FormEvent) => {
    e.preventDefault();
    if (!chatInput.trim()) return;

    const userText = chatInput.trim();
    const timeNow = new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" });

    setMessages((prev) => [
      ...prev,
      { id: "u-" + getSafeUUID(), sender: "user" as const, text: userText, timestamp: timeNow },
    ]);
    setChatInput("");

    setTimeout(() => {
      const platformId = findAppId(userText) || shift?.appId || "careem";

      let paymentType = "نقدي";
      if (/نقدي.*محفظة|نقدي.*كاش|cash.*نقدي/i.test(userText)) paymentType = "نقدي + محفظة";
      else if (/محفظة|wallet/i.test(userText)) paymentType = "محفظة إلكترونية";
      else if (/إنستا|insta|instapay/i.test(userText)) paymentType = "إنستا باي";
      else if (/تحويل/i.test(userText)) paymentType = "تحويل بنكي";

      const numbers = userText.match(/\d+/g)?.map(Number) || [];
      let appFare = 0;
      let customerFare = 0;

      if (numbers.length === 1) {
        appFare = numbers[0];
        customerFare = numbers[0];
      } else if (numbers.length >= 2) {
        appFare = numbers[0];
        customerFare = numbers[1];
      }

      if (numbers.length === 0) {
        setMessages((prev) => [
          ...prev,
          { id: "a-err-" + getSafeUUID(), sender: "ai" as const, text: "يرجى إرسال المبلغ مع رقم التوصيلة. مثال: كريم 50 والعميل 60", timestamp: timeNow },
        ]);
        return;
      }

      setRideOrders((prev) => [...prev, { platform: platformId, appFare, customerFare, paymentType }]);
      addRide.mutate({
        platform: platformId,
        distanceKM: 0,
        fareEGP: appFare,
        paymentMethod: paymentType.includes("نقدي") ? "cash" as const : "wallet" as const,
      });

      const tip = customerFare - appFare;
      const tipText = tip > 0 ? ` (بقشيش: العميل زاد ${formatCurrency(tip)})` : "";
      const text = `✅ تم تسجيل الرحلة على ${getAppName(platformId, locale)}
مبلغ التطبيق: ${formatCurrency(appFare)}
العميل دفع: ${formatCurrency(customerFare)}
الدفع: [${paymentType}]${tipText}.`;

      setMessages((prev) => [
        ...prev,
        { id: "a-" + getSafeUUID(), sender: "ai" as const, text, timestamp: timeNow },
      ]);
    }, 300);
  };

  const handleOpenEndModal = () => {
    if (!endKM || rideOrders.length === 0) {
      if (rideOrders.length === 0) return alert(locale === "ar" ? "لم يتم تسجيل أي رحلات بعد" : "No rides have been recorded yet");
    }
    setShowEndModal(true);
  };

  const handleEndShift = (e: React.FormEvent) => {
    e.preventDefault();
    if (!endKM || isNaN(Number(endKM))) return alert(locale === "ar" ? "يرجى إدخال قراءة عداد النهاية" : "Please enter the end odometer reading");
    const start = Number(startKM);
    const end = Number(endKM);
    if (end <= start) return alert(locale === "ar" ? `قراءة النهاية (${end}) يجب أن تكون أكبر من البداية (${start})` : `End reading (${end}) must be greater than start (${start})`);

    const cash = Number(cashCollected) || 0;
    const digital = Number(digitalCollected) || 0;
    const driven = end - start;
    const customerTotal = cash + digital;
    const tip = customerTotal > totalAppEarnings ? customerTotal - totalAppEarnings : 0;
    const gasCost = driven * 0.65;

    const mappedRides = rideOrders.map((r) => ({
      id: getSafeUUID(),
      platform: r.platform,
      timestamp: new Date().toLocaleTimeString("ar-EG", { hour: "2-digit", minute: "2-digit" }),
      distanceKM: 0,
      fareEGP: r.appFare,
      paymentMethod: (r.paymentType.includes("نقدي") ? "cash" : "wallet") as "cash" | "wallet",
    }));

    if (shift && shift.isActive) {
      endShift.mutate({ endOdometer: end, shift, rides: mappedRides });
    }

    setReportData({
      date: new Date().toLocaleDateString("ar-EG", { numberingSystem: "latn", year: "numeric", month: "long", day: "numeric" }),
      drivenKM: driven,
      appType: selectedApp,
      appTotal: totalAppEarnings,
      customerTotal,
      tipTotal: tip,
      cashCollected: cash,
      digitalCollected: digital,
      gasCostEstimate: gasCost,
    });

    setShowEndModal(false);
    setShowReport(true);
  };

  const resetAll = () => {
    setStartKM("");
    setStartCash("");
    setEndKM("");
    setCashCollected("");
    setDigitalCollected("");
    setRideOrders([]);
    setMessages([]);
    setShowReport(false);
  };

  return (
    <div className="w-full bg-[#f9f9ff] dark:bg-slate-900 text-[#111c2d] dark:text-white min-h-full px-4 py-6" dir="rtl">

      {/* GUIDE - one-time banner */}
      {showGuide && !isActive && !showReport && (
        <div className="bg-blue-50 dark:bg-blue-950/30 rounded-2xl p-4 mb-4 border border-blue-100 dark:border-blue-900/50 flex items-start gap-3">
          <span className="material-symbols-outlined text-blue-500 text-lg mt-0.5">info</span>
          <div className="flex-1">
            <p className="text-xs font-bold text-blue-700 dark:text-blue-300">مرحباً بك في إدارة الوردية</p>
            <p className="text-[10px] text-blue-600 dark:text-blue-400 mt-1">
              اختر التطبيق وأدخل قراءة العداد، ثم سجل التوصيلات عبر المحادثة الذكية. عند الإنتهاء اضغط إنهاء الوردية للتقرير النهائي.
            </p>
          </div>
          <button onClick={dismissGuide} className="text-blue-400 hover:text-blue-600 cursor-pointer">
            <span className="material-symbols-outlined text-sm">close</span>
          </button>
        </div>
      )}

      {/* PHASE 1: START FORM */}
      {!isActive && !showReport && (
        <div className="bg-white dark:bg-[#1e293b] rounded-2xl p-5 border border-slate-100 dark:border-slate-800 shadow-sm mb-6">
          <div className="flex items-center gap-3 mb-4 border-b border-slate-100 dark:border-slate-800 pb-3">
            <div className="w-9 h-9 bg-blue-50 dark:bg-blue-950/40 text-blue-600 dark:text-blue-400 rounded-xl flex items-center justify-center">
              <span className="material-symbols-outlined text-xl">play_circle</span>
            </div>
            <div>
              <h2 className="text-sm font-black">بدء وردية (شفت) جديد</h2>
              <p className="text-[11px] text-slate-400">اختر التطبيق وسجل قراءة العداد</p>
            </div>
          </div>

          <form onSubmit={handleStartShift} className="space-y-4">
            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">تطبيق العمل النشط *</label>
              <select
                value={selectedApp}
                onChange={(e) => setSelectedApp(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 px-3 text-xs focus:outline-none focus:border-blue-500 font-bold dark:text-white"
              >
                {RIDE_APPS.map((app) => (
                  <option key={app.id} value={app.id}>{app.nameAr} ({app.name})</option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">قراءة العداد الافتتاحية (كم) *</label>
              <input
                type="number"
                required
                placeholder="مثال: 68045"
                value={startKM}
                onChange={(e) => setStartKM(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 px-3 text-xs font-mono focus:outline-none focus:border-blue-500 dark:text-white text-right"
              />
            </div>

            <div>
              <label className="block text-[11px] font-bold text-slate-600 dark:text-slate-300 mb-1">المبلغ النقدي في الصندوق (ج.م)</label>
              <input
                type="number"
                placeholder="0"
                value={startCash}
                onChange={(e) => setStartCash(e.target.value)}
                className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 px-3 text-xs font-mono focus:outline-none focus:border-blue-500 dark:text-white text-right"
              />
            </div>

            {remainingShifts !== Infinity && remainingShifts <= 0 && (
              <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800/30 text-xs text-amber-700 dark:text-amber-400 font-bold text-center font-cairo">
                <span className="material-symbols-outlined text-sm align-middle">info</span>
                {" "}لقد استنفدت رصيد الشفتات لهذا الشهر. قم بترقية باقتك للاستمرار.
              </div>
            )}
            <button
              type="submit"
              disabled={remainingShifts !== Infinity && remainingShifts <= 0}
              className="w-full py-3 bg-[#2563eb] text-white font-bold rounded-xl text-xs shadow-lg shadow-blue-500/20 active:scale-[0.98] transition-transform flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <span className="material-symbols-outlined text-sm">bolt</span>
              ابدأ الوردية {remainingShifts !== Infinity && ` (متبقي ${remainingShifts})`}
            </button>
          </form>
        </div>
      )}

      {/* PHASE 2: ACTIVE SHIFT */}
      {isActive && !showReport && (
        <>
          {/* Shift header */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <div className="w-9 h-9 bg-emerald-50 dark:bg-emerald-950/30 text-emerald-600 dark:text-emerald-400 rounded-xl flex items-center justify-center">
                <span className="material-symbols-outlined text-xl">pending_actions</span>
              </div>
              <div>
                <h2 className="text-sm font-black">شفت نشط على {getAppName(shift?.appId || selectedApp, locale)}</h2>
                <p className="text-[10px] text-slate-400">عداد البداية: {formatNumber(shift?.startOdometer ?? 0)} كم</p>
              </div>
            </div>
            <span className="flex items-center gap-1.5 text-[9px] bg-emerald-500 text-white font-bold px-2.5 py-1 rounded-full">
              <span className="w-1.5 h-1.5 bg-white rounded-full animate-pulse" />
              نشط
            </span>
          </div>

          {/* Chat */}
          <div className="w-full bg-white dark:bg-[#1e293b] rounded-2xl p-3 shadow-sm border border-slate-100 dark:border-slate-800 mb-3 flex flex-col h-[300px]">
            <div className="flex-1 overflow-y-auto space-y-3 p-1 mb-3 text-xs text-right">
              {messages.map((msg) => (
                <div key={msg.id} className={"flex flex-col " + (msg.sender === "user" ? "items-start" : "items-end")}>
                  <div className={`p-2.5 rounded-xl max-w-[85%] whitespace-pre-line leading-relaxed
                    ${msg.sender === "user"
                      ? "bg-[#2563eb] text-white rounded-br-none"
                      : "bg-[#f0f3ff] dark:bg-slate-800 text-[#111c2d] dark:text-white rounded-bl-none border border-slate-100 dark:border-slate-700"}`}
                  >
                    {msg.text}
                  </div>
                  <span className="text-[9px] text-[#737686] font-mono mt-1 px-1">{msg.timestamp}</span>
                </div>
              ))}
              <div ref={messagesEndRef} />
            </div>

            <form onSubmit={handleSendChatMessage} className="flex gap-2 bg-white dark:bg-slate-800 p-1 border border-slate-200 dark:border-slate-700 rounded-xl">
              <input
                type="text"
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                placeholder="مثال: 50 والعميل 60..."
                className="flex-1 bg-transparent border-0 px-3 py-2 text-xs text-[#111c2d] dark:text-white focus:outline-none focus:ring-0"
                required
              />
              <button type="submit" className="bg-[#2563eb] text-white px-4 rounded-lg text-xs font-bold active:scale-95 transition-transform flex items-center justify-center cursor-pointer">
                <span className="material-symbols-outlined text-sm">send</span>
              </button>
            </form>
          </div>

          {/* Earnings card */}
          <div className="w-full bg-white dark:bg-[#1e293b] rounded-xl p-4 shadow-sm border border-slate-100 dark:border-slate-800 mb-3">
            <div className="grid grid-cols-2 gap-3">
              <div className="flex flex-col items-center">
                <span className="text-[#434655] dark:text-slate-400 text-xs font-semibold mb-1">أرباح اليوم</span>
                <span className="text-[#004ac6] dark:text-blue-400 text-xl font-bold font-mono">
                  {formatCurrency(totalCustomerCollected)}
                </span>
              </div>
              <div className="flex flex-col items-center">
                <span className="text-[#434655] dark:text-slate-400 text-xs font-semibold mb-1">التوصيلات</span>
                <span className="text-[#111c2d] dark:text-white text-xl font-bold font-mono">
                  {formatNumber(rideOrders.length)}
                </span>
                <span className="text-[#434655] dark:text-slate-400 text-[10px]">رحلة</span>
              </div>
            </div>
          </div>

          {/* End shift button */}
          <button
            type="button"
            onClick={handleOpenEndModal}
            className="w-full py-3 bg-red-600 text-white rounded-xl font-bold text-xs shadow-lg shadow-red-500/20 active:scale-[0.98] transition-transform flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <span className="material-symbols-outlined text-sm">power_settings_new</span>
            إنهاء الوردية
          </button>
        </>
      )}

      {/* PHASE 3: END MODAL */}
      {showEndModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/40 backdrop-blur-sm" onClick={() => setShowEndModal(false)} />
          <div className="relative bg-white dark:bg-[#1e293b] w-full max-w-sm rounded-2xl shadow-2xl p-6 border border-slate-100 dark:border-slate-800">
            <div className="text-center mb-4">
              <h3 className="text-base font-bold">إنهاء الوردية - {getAppName(shift?.appId || selectedApp, locale)}</h3>
              <p className="text-xs text-[#434655] dark:text-slate-400 mt-1">تسوية الحسابات وإغلاق الوردية</p>
            </div>

            <div className="bg-[#f0f3ff] dark:bg-slate-800 p-4 rounded-xl border border-slate-200/50 dark:border-slate-700 text-xs space-y-2.5 mb-4">
              <div className="flex justify-between items-center text-[#434655] dark:text-slate-300">
                <span>إجمالي أجور التطبيق:</span>
                <span className="font-bold text-[#111c2d] dark:text-white font-mono">{formatCurrency(totalAppEarnings)}</span>
              </div>
              <div className="flex justify-between items-center text-[#434655] dark:text-slate-300">
                <span>المحصل من العملاء:</span>
                <span className="font-bold text-emerald-600 dark:text-emerald-400 font-mono">{formatCurrency(totalCustomerCollected)}</span>
              </div>
              <div className="flex justify-between items-center text-[#434655] dark:text-slate-300">
                <span>البقشيش:</span>
                <span className="font-bold text-[#2563eb] dark:text-blue-400 font-mono">+{formatCurrency(totalTipEarnings)}</span>
              </div>
              <hr className="border-slate-200 dark:border-slate-700" />
              <div className="flex justify-between items-center text-[#434655] dark:text-slate-300">
                <span>عدد الرحلات:</span>
                <span className="font-bold text-[#111c2d] dark:text-white font-mono">{formatNumber(rideOrders.length)} رحلات</span>
              </div>
            </div>

            <form onSubmit={handleEndShift} className="space-y-4">
              <div>
                <label className="block text-right text-xs font-bold text-[#434655] dark:text-slate-300 mb-1">قراءة عداد المسافة النهائية (كم) *</label>
                <input
                  type="number"
                  required
                  placeholder="قراءة العداد النهائية"
                  value={endKM}
                  onChange={(e) => setEndKM(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 px-3 text-xs font-mono focus:outline-none focus:border-red-500 text-center text-lg font-bold dark:text-white"
                />
                <div className="flex justify-between text-[10px] text-[#737686] mt-1.5 px-1">
                  <span>قراءة البداية: {formatNumber(Number(startKM))} كم</span>
                  <span>المسافة = {formatNumber(calcDrivenKM)} كم</span>
                </div>
              </div>

              <div>
                <label className="block text-right text-xs font-bold text-[#434655] dark:text-slate-300 mb-1">الكاش الفعلي في جيبك (ج.م) *</label>
                <input
                  type="number"
                  required
                  placeholder="0.00"
                  value={cashCollected}
                  onChange={(e) => setCashCollected(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 px-3 text-xs font-mono focus:outline-none focus:border-blue-500 dark:text-white text-right"
                />
              </div>

              <div>
                <label className="block text-right text-xs font-bold text-[#434655] dark:text-slate-300 mb-1">إجمالي فودافون كاش / محفظة (ج.م) *</label>
                <input
                  type="number"
                  required
                  placeholder="0.00"
                  value={digitalCollected}
                  onChange={(e) => setDigitalCollected(e.target.value)}
                  className="w-full bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl py-2.5 px-3 text-xs font-mono focus:outline-none focus:border-blue-500 dark:text-white text-right"
                />
              </div>

              <div className="flex flex-col gap-2 pt-2">
                <button type="submit" className="w-full py-3 bg-red-600 text-white rounded-xl font-bold text-sm shadow-lg shadow-red-500/20 active:scale-[0.98] transition-transform cursor-pointer">
                  تأكيد إغلاق الوردية
                </button>
                <button type="button" onClick={() => setShowEndModal(false)} className="w-full py-2 text-center text-xs text-[#737686] dark:text-slate-400 cursor-pointer">
                  إلغاء
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* PHASE 4: REPORT */}
      {showReport && reportData && (
        <>
          <div className="flex justify-between items-center border-b border-slate-100 dark:border-slate-800 pb-2 mb-4">
            <div>
              <h1 className="text-sm font-black">تقرير أرباح الوردية ({getAppName(reportData.appType, locale)})</h1>
              <p className="text-[10px] text-[#434655] dark:text-slate-400 font-mono mt-0.5">{reportData.date}</p>
            </div>
            <button
              onClick={resetAll}
              className="px-3 py-1.5 bg-[#2563eb] text-white text-[11px] font-bold rounded-xl shadow-xs transition-transform flex items-center gap-1 cursor-pointer"
            >
              وردية جديدة
            </button>
          </div>

          <div className="grid grid-cols-2 gap-3 mb-4">
            <div className="bg-white dark:bg-[#1e293b] p-3 rounded-xl border border-slate-100 dark:border-slate-800 shadow-xs flex flex-col justify-between">
              <span className="text-[#434655] dark:text-slate-400 text-[10px] font-semibold">مجموع العملاء الكلي</span>
              <span className="text-[#004ac6] dark:text-blue-400 text-base font-bold font-mono mt-1">
                {formatCurrency(reportData.customerTotal)}
              </span>
            </div>
            <div className="bg-white dark:bg-[#1e293b] p-3 rounded-xl border border-slate-100 dark:border-slate-800 shadow-xs flex flex-col justify-between">
              <span className="text-[#434655] dark:text-slate-400 text-[10px] font-semibold">أرباح الزيادة (البقشيش)</span>
              <span className="text-emerald-600 dark:text-emerald-400 text-base font-bold font-mono mt-1">
                +{formatCurrency(reportData.tipTotal)}
              </span>
            </div>
            <div className="bg-white dark:bg-[#1e293b] p-3 rounded-xl border border-slate-100 dark:border-slate-800 shadow-xs flex flex-col justify-between">
              <span className="text-[#434655] dark:text-slate-400 text-[10px] font-semibold">إجمالي الكاش الفعلي</span>
              <span className="text-amber-600 dark:text-amber-400 text-base font-bold font-mono mt-1">
                {formatCurrency(reportData.cashCollected)}
              </span>
            </div>
            <div className="bg-white dark:bg-[#1e293b] p-3 rounded-xl border border-slate-100 dark:border-slate-800 shadow-xs flex flex-col justify-between">
              <span className="text-[#434655] dark:text-slate-400 text-[10px] font-semibold">إجمالي الرقمي / المحفظة</span>
              <span className="text-purple-600 dark:text-purple-400 text-base font-bold font-mono mt-1">
                {formatCurrency(reportData.digitalCollected)}
              </span>
            </div>
          </div>

          <div className="bg-white dark:bg-[#1e293b] rounded-xl p-4 border border-slate-100 dark:border-slate-800 shadow-xs grid grid-cols-3 gap-2 mb-6">
            <div className="text-center">
              <span className="text-[#737686] text-[9px] block">المسافة</span>
              <span className="text-xs font-bold font-mono text-[#111c2d] dark:text-white">
                {formatNumber(reportData.drivenKM)} كم
              </span>
            </div>
            <div className="text-center border-x border-slate-100 dark:border-slate-800">
              <span className="text-[#737686] text-[9px] block">وقود تقريبي</span>
              <span className="text-xs font-bold font-mono text-[#111c2d] dark:text-white">
                ~ {formatNumber(+(reportData.drivenKM * 0.06).toFixed(1))} لتر
              </span>
            </div>
            <div className="text-center">
              <span className="text-[#737686] text-[9px] block">تكلفة البنزين</span>
              <span className="text-xs font-bold font-mono text-red-600">
                -{formatCurrency(reportData.gasCostEstimate)}
              </span>
            </div>
          </div>
        </>
      )}

      {/* PAST SHIFTS TABLE - show when not in active shift */}
      {!isActive && (
        <div className="bg-white dark:bg-[#1e293b] rounded-xl p-4 border border-slate-100 dark:border-slate-800 shadow-xs">
          <h3 className="text-xs font-bold flex items-center gap-1 mb-3">
            سجل الورديات السابقة
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-right text-[11px] border-collapse">
              <thead>
                <tr className="border-b border-slate-100 dark:border-slate-800 text-[#737686] font-semibold">
                  <th className="py-2">التاريخ</th>
                  <th className="py-2">المسافة</th>
                  <th className="py-2">الإجمالي</th>
                  <th className="py-2 text-left">عدد الرحلات</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50 dark:divide-slate-800/50 font-medium">
                {pastShifts.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-slate-900/50">
                    <td className="py-2">
                      <span className="bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded text-slate-700 dark:text-slate-300 font-bold text-[10px]">{s.date}</span>
                    </td>
                    <td className="py-2 font-mono text-[#434655] dark:text-slate-400">{formatNumber(s.drivenKm)} كم</td>
                    <td className="py-2 font-mono text-emerald-600 dark:text-emerald-400">{formatCurrency(s.totalEarnings)}</td>
                    <td className="py-2 font-mono text-left text-[#2563eb] dark:text-blue-400 font-bold">{formatNumber(s.ordersCount)} رحلات</td>
                  </tr>
                ))}
                {pastShifts.length === 0 && (
                  <tr><td colSpan={4} className="py-8 text-center text-[10px] text-slate-400">لا توجد ورديات سابقة</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

    </div>
  );
};

export default ShiftReport;
