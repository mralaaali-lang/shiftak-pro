import React, { useState, useEffect, useRef, useCallback } from "react";
import { useAuth } from "../context/AuthContext";
import { useUI } from "../context/UIContext";
import { useUpdateSubscriber } from "../api/queries";
import { getItem, setItem } from "../services/storage.service";
import { getBrands, getModels } from "../data/vehicles";
import { syncToCloud } from "../api/supabase-storage";

const DRAFT_KEY = "onboarding_draft";

const OnboardingWizard: React.FC = () => {
  const { login, currentUserId, completeOnboarding } = useAuth();
  const { t, locale: currentLocale } = useUI();
  const updateSubscriber = useUpdateSubscriber();

  const [phone, setPhone] = useState("");
  const [vehicleType, setVehicleType] = useState<"car" | "motorcycle">("motorcycle");
  const [brandId, setBrandId] = useState("");
  const [modelName, setModelName] = useState("");
  const [error, setError] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const draftTimerRef = useRef<ReturnType<typeof setTimeout>>();
  useEffect(() => {
    return () => { if (draftTimerRef.current) clearTimeout(draftTimerRef.current); };
  }, []);

  const debouncedSaveDraft = useCallback(() => {
    if (draftTimerRef.current) clearTimeout(draftTimerRef.current);
    draftTimerRef.current = setTimeout(() => {
      setItem(DRAFT_KEY, { phone, vehicleType, brandId, modelName, savedAt: new Date().toISOString() });
    }, 500);
  }, [phone, vehicleType, brandId, modelName]);

  const clearDraft = () => {
    setItem(DRAFT_KEY, null);
  };

  useEffect(() => {
    const draft = getItem<{ phone: string; vehicleType: "car" | "motorcycle"; brandId: string; modelName: string } | null>(DRAFT_KEY, null);
    if (draft) {
      setPhone(draft.phone || "");
      setVehicleType(draft.vehicleType || "motorcycle");
      setBrandId(draft.brandId || "");
      setModelName(draft.modelName || "");
    }
  }, []);

  const currentBrands = getBrands(vehicleType);
  const currentModels = getModels(vehicleType, brandId);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setIsLoading(true);

    try {
      const rawPhone = phone.trim();
      if (!rawPhone || rawPhone.length < 10) {
        setError(currentLocale === "ar" ? "يرجى إدخال رقم هاتف صحيح (10 أرقام على الأقل)" : "Please enter a valid phone number (at least 10 digits)");
        setIsLoading(false);
        return;
      }
      if (!brandId || !modelName) {
        setError(currentLocale === "ar" ? "يرجى اختيار نوع المركبة والموديل" : "Please select vehicle type and model");
        setIsLoading(false);
        return;
      }

      const existingUser = getItem("user", { fullName: "", email: "", phone: "", profileImage: "" });
      existingUser.phone = rawPhone;
      setItem("user", existingUser);

      const vehicleLabel = vehicleType === "car"
        ? (currentLocale === "ar" ? `سيارة - ${currentBrands.find(b => b.id === brandId)?.nameAr || ""} ${modelName}` : `Car - ${currentBrands.find(b => b.id === brandId)?.name || ""} ${modelName}`)
        : (currentLocale === "ar" ? `موتوسيكل - ${currentBrands.find(b => b.id === brandId)?.nameAr || ""} ${modelName}` : `Motorcycle - ${currentBrands.find(b => b.id === brandId)?.name || ""} ${modelName}`);
      setItem("vehicle", { type: vehicleType, brand: brandId, model: modelName, year: "2026", plateNumber: "" });

      // P1: Route all writes through storage mapper for consistent sync + encryption
      await updateSubscriber.mutateAsync({
        id: currentUserId,
        changes: { phone: rawPhone, vehicleType: vehicleLabel },
      });

      const updatedUser = getItem("user", { fullName: "", email: "", phone: "", profileImage: "" });
      updatedUser.phone = rawPhone;
      setItem("user", updatedUser);
      await syncToCloud("user", updatedUser);

      const updatedVehicle = { type: vehicleType, brand: brandId, model: modelName, year: "2026", plateNumber: "" };
      setItem("vehicle", updatedVehicle);
      await syncToCloud("vehicle", updatedVehicle);

      clearDraft();
      completeOnboarding();
    } catch (err) {
      setError(err instanceof Error ? err.message : (currentLocale === "ar" ? "حدث خطأ أثناء الحفظ" : "An error occurred while saving"));
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="relative min-h-screen bg-gradient-to-b from-[#0b1120] via-[#0f172a] to-[#1a1f35] overflow-hidden flex items-center justify-center px-4 py-8" dir="rtl">
      <div className="absolute -top-32 -right-32 w-96 h-96 bg-cyan-500/10 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute -bottom-32 -left-32 w-[30rem] h-[30rem] bg-blue-600/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="relative z-10 w-full max-w-md">
        <div className="bg-white/5 backdrop-blur-2xl rounded-3xl p-7 md:p-9 border border-white/10 shadow-[0_8px_32px_rgba(0,0,0,0.4)]">
          <div className="text-center mb-7">
            <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center mx-auto mb-4 shadow-[0_0_30px_rgba(6,182,212,0.3)]">
              <span className="material-symbols-outlined text-3xl text-white" style={{ fontVariationSettings: "'FILL' 1" }}>celebration</span>
            </div>
            <h1 className="text-xl font-black text-white font-cairo leading-relaxed">
              {currentLocale === "ar" ? "أكمل بياناتك للانطلاق!" : "Complete Your Profile!"}
            </h1>
            <p className="text-[11px] text-white/50 font-cairo leading-relaxed mt-1">
              {currentLocale === "ar"
                ? "أدخل رقم هاتفك ونوع مركبتك لبدء الفترة التجريبية المجانية لمدة شهرين"
                : "Enter your phone and vehicle details to start your 2-month free trial"}
            </p>
          </div>

          <form onSubmit={handleSave} className="space-y-4">
            <div>
              <label className="block text-right text-[11px] font-bold text-white/60 mb-1.5 font-cairo">
                {currentLocale === "ar" ? "رقم الهاتف" : "Phone Number"}
              </label>
              <input
                type="tel"
                placeholder="01000000000"
                value={phone}
                onChange={(e) => { setPhone(e.target.value); setError(""); debouncedSaveDraft(); }}
                className="w-full p-3.5 bg-white/5 border border-white/10 rounded-xl text-center font-bold text-white text-sm outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all placeholder:text-white/20 font-cairo"
                required
              />
            </div>

            <div>
              <label className="block text-right text-[11px] font-bold text-white/60 mb-1.5 font-cairo">
                {currentLocale === "ar" ? "نوع المركبة" : "Vehicle Type"}
              </label>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => { setVehicleType("motorcycle"); setBrandId(""); setModelName(""); debouncedSaveDraft(); }}
                  className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                    vehicleType === "motorcycle"
                      ? "border-cyan-500 bg-cyan-500/10 text-cyan-400"
                      : "border-white/10 bg-white/5 text-white/50 hover:bg-white/10"
                  }`}
                >
                  <span className="material-symbols-outlined text-xl">motorcycle</span>
                  <span className="text-[10px] font-bold font-cairo">{currentLocale === "ar" ? "موتوسيكل" : "Motorcycle"}</span>
                </button>
                <button
                  type="button"
                  onClick={() => { setVehicleType("car"); setBrandId(""); setModelName(""); debouncedSaveDraft(); }}
                  className={`p-3 rounded-xl border flex flex-col items-center gap-1.5 transition-all cursor-pointer ${
                    vehicleType === "car"
                      ? "border-cyan-500 bg-cyan-500/10 text-cyan-400"
                      : "border-white/10 bg-white/5 text-white/50 hover:bg-white/10"
                  }`}
                >
                  <span className="material-symbols-outlined text-xl">directions_car</span>
                  <span className="text-[10px] font-bold font-cairo">{currentLocale === "ar" ? "سيارة" : "Car"}</span>
                </button>
              </div>
            </div>

            <div>
              <label className="block text-right text-[11px] font-bold text-white/60 mb-1.5 font-cairo">
                {currentLocale === "ar" ? "الشركة المصنعة" : "Brand"}
              </label>
              <select
                value={brandId}
                onChange={(e) => { setBrandId(e.target.value); setModelName(""); debouncedSaveDraft(); }}
                className="w-full p-3.5 bg-white/5 border border-white/10 rounded-xl text-center font-bold text-white text-sm outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all appearance-none font-cairo"
              >
                <option value="" disabled className="bg-[#1a2332]">{currentLocale === "ar" ? "-- اختر الشركة --" : "-- Select Brand --"}</option>
                {currentBrands.map((b) => (
                  <option key={b.id} value={b.id} className="bg-[#1a2332]">{currentLocale === "ar" ? b.nameAr : b.name}</option>
                ))}
              </select>
            </div>

            {brandId && (
              <div>
                <label className="block text-right text-[11px] font-bold text-white/60 mb-1.5 font-cairo">
                  {currentLocale === "ar" ? "الموديل" : "Model"}
                </label>
                <select
                  value={modelName}
                  onChange={(e) => { setModelName(e.target.value); debouncedSaveDraft(); }}
                  className="w-full p-3.5 bg-white/5 border border-white/10 rounded-xl text-center font-bold text-white text-sm outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 transition-all appearance-none font-cairo"
                >
                  <option value="" disabled className="bg-[#1a2332]">{currentLocale === "ar" ? "-- اختر الموديل --" : "-- Select Model --"}</option>
                  {currentModels.map((m) => (
                    <option key={m.name} value={m.name} className="bg-[#1a2332]">{currentLocale === "ar" ? m.nameAr : m.name}</option>
                  ))}
                </select>
              </div>
            )}

            {error && (
              <div className="bg-red-500/10 border-r-4 border-red-500 p-3 rounded-xl">
                <p className="text-xs text-red-400 font-cairo font-semibold">{error}</p>
              </div>
            )}

            <button
              type="submit"
              disabled={isLoading}
              className="w-full h-12 bg-gradient-to-l from-cyan-500 to-blue-600 hover:from-cyan-400 hover:to-blue-500 disabled:from-white/10 disabled:to-white/5 disabled:text-white/30 disabled:cursor-not-allowed text-white font-bold rounded-xl flex items-center justify-center gap-2 active:scale-[0.98] transition-all duration-200 shadow-lg shadow-cyan-500/20 text-sm font-cairo cursor-pointer"
            >
              {isLoading ? (
                <span className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <span className="material-symbols-outlined text-lg">rocket_launch</span>
              )}
              {isLoading
                ? (currentLocale === "ar" ? "جاري الحفظ..." : "Saving...")
                : (currentLocale === "ar" ? "حفظ وبدء الفترة التجريبية" : "Save & Start Free Trial")}
            </button>
          </form>

          <div className="text-center mt-4">
            <button type="button" onClick={() => { clearDraft(); completeOnboarding(); }}
              className="text-[11px] text-white/30 hover:text-white/50 font-bold transition-all cursor-pointer py-2">
              {currentLocale === "ar" ? "تخطي هذه الخطوة" : "Skip this step"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default OnboardingWizard;
