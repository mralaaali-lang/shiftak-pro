import React, { useState, useEffect, useRef } from "react";
import { useNavigate, useLocation } from "react-router-dom";
import { useUI } from "../context/UIContext";
import { useAuth } from "../context/AuthContext";
import { useUserProfile, useUpdateProfile, useVehicle, useUpdateVehicle, useAddChangeRequest, useChangeRequests } from "../api/queries";
import { getBrands, getModels } from "../data/vehicles";

const placeholderAvatar = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='96' height='96' viewBox='0 0 96 96'%3E%3Crect width='96' height='96' rx='48' fill='%23dee8ff'/%3E%3Ctext x='48' y='54' text-anchor='middle' fill='%23004ac6' font-size='36' font-family='system-ui' font-weight='700'%3E%D9%83%3C/text%3E%3C/svg%3E";

const Profile: React.FC = () => {
  const navigate = useNavigate();
  const { t, locale } = useUI();
  const { currentUserId, currentUserRole } = useAuth();
  const { data: user, isLoading: userLoading } = useUserProfile();
  const { data: vehicle, isLoading: vehicleLoading } = useVehicle();
  const { data: changeRequests = [], isLoading: requestsLoading } = useChangeRequests();
  const updateProfile = useUpdateProfile();
  const updateVehicle = useUpdateVehicle();
  const addChangeRequest = useAddChangeRequest();
  const modalRef = useRef<HTMLDivElement>(null);

  const [hasChanges, setHasChanges] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);

  const [fullNameInput, setFullNameInput] = useState(user?.fullName || "");
  const [phoneInput, setPhoneInput] = useState(user?.phone || "");
  const [emailInput, setEmailInput] = useState(user?.email || "");
  const [vehicleType, setVehicleType] = useState<'car' | 'motorcycle'>(vehicle?.type || 'motorcycle');
  const [vehicleBrand, setVehicleBrand] = useState(vehicle?.brand || "");
  const [vehicleModel, setVehicleModel] = useState(vehicle?.model || "");
  const [plateNumber, setPlateNumber] = useState(vehicle?.plateNumber || "");
  const [yearInput, setYearInput] = useState(vehicle?.year || "");
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  const currentBrands = getBrands(vehicleType);
  const currentModels = getModels(vehicleType, vehicleBrand);

  const pendingRequest = changeRequests.find(
    (r) => r.subscriberId === currentUserId && r.status === "pending"
  );

  const location = useLocation();

  useEffect(() => {
    const hash = location.hash.slice(1);
    if (hash) {
      setTimeout(() => {
        const element = document.getElementById("field-" + hash);
        if (element) {
          element.scrollIntoView({ behavior: "smooth", block: "center" });
          element.focus();
          element.classList.add("ring-2", "ring-blue-500", "ring-opacity-50");
          setTimeout(() => {
            element.classList.remove("ring-2", "ring-blue-500", "ring-opacity-50");
          }, 2000);
        }
      }, 300);
    }
  }, [location.hash]);

  useEffect(() => {
    const isChanged = 
      fullNameInput !== (user?.fullName || "") || 
      phoneInput !== (user?.phone || "") ||
      emailInput !== (user?.email || "") ||
      vehicleType !== (vehicle?.type || 'motorcycle') ||
      vehicleBrand !== (vehicle?.brand || "") ||
      vehicleModel !== (vehicle?.model || "") ||
      plateNumber !== (vehicle?.plateNumber || "") ||
      yearInput !== (vehicle?.year || "");
    setHasChanges(isChanged);
  }, [fullNameInput, phoneInput, emailInput, vehicleType, vehicleBrand, vehicleModel, plateNumber, yearInput, user, vehicle]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && showCancelModal) {
        setShowCancelModal(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [showCancelModal]);

  const handleSaveChanges = async () => {
    const errors: Record<string, string> = {};
    if (!fullNameInput.trim()) errors.fullName = t("profile.validation.required");
    if (!phoneInput.trim()) errors.phone = t("profile.validation.required");
    if (!emailInput.trim()) errors.email = t("profile.validation.required");
    if (!vehicleBrand) errors.vehicleBrand = t("profile.validation.required");
    if (!vehicleModel) errors.vehicleModel = t("profile.validation.required");
    if (!plateNumber.trim()) errors.plateNumber = t("profile.validation.required");
    setValidationErrors(errors);
    if (Object.keys(errors).length > 0) return;

    try {
      if (currentUserRole === "super-admin" || currentUserRole === "admin") {
        await updateProfile.mutateAsync(
          { fullName: fullNameInput, phone: phoneInput, email: emailInput }
        );
        await updateVehicle.mutateAsync(
          { type: vehicleType, brand: vehicleBrand, model: vehicleModel, plateNumber: plateNumber, year: yearInput }
        );
      } else {
        const hasVehicleChanges =
          vehicleType !== (vehicle?.type || 'motorcycle') ||
          vehicleBrand !== (vehicle?.brand || "") ||
          vehicleModel !== (vehicle?.model || "") ||
          plateNumber !== (vehicle?.plateNumber || "") ||
          yearInput !== (vehicle?.year || "");

        await addChangeRequest.mutateAsync({
          subscriberId: currentUserId,
          oldData: {
            fullName: user?.fullName || "",
            phone: user?.phone || "",
            email: user?.email || "",
            ...(hasVehicleChanges ? {
              vehicleType: vehicle?.type,
              vehicleBrand: vehicle?.brand,
              vehicleModel: vehicle?.model,
              vehiclePlateNumber: vehicle?.plateNumber,
              vehicleYear: vehicle?.year,
            } : {}),
          },
          newData: {
            fullName: fullNameInput,
            phone: phoneInput,
            email: emailInput,
            ...(hasVehicleChanges ? {
              vehicleType,
              vehicleBrand,
              vehicleModel,
              vehiclePlateNumber: plateNumber,
              vehicleYear: yearInput,
            } : {}),
          },
        });
      }
      setHasChanges(false);
      setShowSuccess(true);
      setTimeout(() => setShowSuccess(false), 2500);
    } catch {
      // Error toast is shown reactively via isError state
    }
  };

  const handleCancel = () => {
    if (hasChanges) {
      setShowCancelModal(true);
    } else {
      navigate(-1);
    }
  };

  const confirmReset = () => {
    setFullNameInput(user?.fullName || "");
    setPhoneInput(user?.phone || "");
    setEmailInput(user?.email || "");
    setVehicleType(vehicle?.type || 'motorcycle');
    setVehicleBrand(vehicle?.brand || "");
    setVehicleModel(vehicle?.model || "");
    setPlateNumber(vehicle?.plateNumber || "");
    setYearInput(vehicle?.year || "");
    setValidationErrors({});
    setShowCancelModal(false);
  };

  const isSaving = updateProfile.isPending || updateVehicle.isPending || addChangeRequest.isPending;
  const clearError = (field: string) => setValidationErrors((prev) => ({ ...prev, [field]: "" }));

  if (userLoading || vehicleLoading || requestsLoading) {
    return (
      <div className="w-full max-w-4xl mx-auto px-4 pb-32 pt-6" dir={locale === "ar" ? "rtl" : "ltr"}>
        <div className="flex items-center gap-3 mb-8">
          <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-slate-700 animate-pulse" />
          <div className="h-6 w-24 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
        </div>
        <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-xs border border-slate-100 dark:border-slate-700 flex flex-col items-center text-center mb-6">
          <div className="w-24 h-24 rounded-full bg-slate-200 dark:bg-slate-700 animate-pulse mb-3" />
          <div className="h-4 w-32 bg-slate-200 dark:bg-slate-700 rounded animate-pulse mb-2" />
          <div className="h-3 w-24 bg-slate-200 dark:bg-slate-700 rounded animate-pulse" />
        </div>
        <div className="bg-white dark:bg-slate-800 p-6 rounded-3xl shadow-xs border border-slate-100 dark:border-slate-700 space-y-4 mb-6">
          <div className="h-4 w-20 bg-slate-200 dark:bg-slate-700 rounded animate-pulse mb-2" />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="h-12 bg-slate-200 dark:bg-slate-700 rounded-xl animate-pulse" />
            <div className="h-12 bg-slate-200 dark:bg-slate-700 rounded-xl animate-pulse" />
          </div>
          <div className="h-12 bg-slate-200 dark:bg-slate-700 rounded-xl animate-pulse" />
        </div>
        <div className="bg-white dark:bg-slate-800 p-6 rounded-3xl shadow-xs border border-slate-100 dark:border-slate-700 space-y-4">
          <div className="h-4 w-24 bg-slate-200 dark:bg-slate-700 rounded animate-pulse mb-2" />
          <div className="h-12 bg-slate-200 dark:bg-slate-700 rounded-xl animate-pulse" />
          <div className="h-12 bg-slate-200 dark:bg-slate-700 rounded-xl animate-pulse" />
          <div className="h-12 bg-slate-200 dark:bg-slate-700 rounded-xl animate-pulse" />
          <div className="h-12 bg-slate-200 dark:bg-slate-700 rounded-xl animate-pulse" />
        </div>
      </div>
    );
  }

  return (
    <div className="w-full max-w-4xl mx-auto px-4 pb-32 pt-6" dir={locale === "ar" ? "rtl" : "ltr"}>
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <button 
            onClick={handleCancel}
            className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 shadow-xs flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-50 transition-colors"
            title={t("common.back")}
          >
            <span className="material-symbols-outlined">{locale === "ar" ? "arrow_forward" : "arrow_back"}</span>
          </button>
          <h2 className="text-xl md:text-2xl font-bold text-slate-900 dark:text-white">{t("profile.title")}</h2>
        </div>
      </div>

      {/* Avatar card */}
      <div className="bg-white dark:bg-slate-800 rounded-3xl p-6 shadow-xs border border-slate-100 dark:border-slate-700 flex flex-col items-center text-center mb-6">
        <div className="w-24 h-24 rounded-full overflow-hidden mb-3 border-4 border-blue-50 dark:border-slate-700">
          <img src={user?.profileImage || placeholderAvatar} alt="Profile" loading="lazy" className="w-full h-full object-cover" />
        </div>
        <h1 className="text-base font-bold text-slate-900 dark:text-white">{fullNameInput || t("common.driver")}</h1>
        <p className="text-xs text-slate-400 mt-1">{phoneInput}</p>
        {pendingRequest && (
          <span className="mt-2 text-[10px] font-bold text-amber-600 bg-amber-50 dark:bg-amber-950/40 px-2 py-1 rounded-lg flex items-center gap-1">
            <span className="material-symbols-outlined text-[12px]">hourglass_top</span>
            {t("profile.pendingReview")}
          </span>
        )}
      </div>

      {/* Personal info */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-3xl shadow-xs border border-slate-100 dark:border-slate-700 space-y-4 mb-6">
        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 border-b border-slate-50 dark:border-slate-700 pb-2">{t("profile.personalInfo")}</h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <InputField fieldId="fullName" label={t("profile.fields.name")} value={fullNameInput} onChange={(v: string) => { setFullNameInput(v); clearError("fullName"); }} disabled={!!pendingRequest} error={validationErrors.fullName} />
          <InputField fieldId="phone" label={t("profile.fields.phone")} value={phoneInput} onChange={(v: string) => { setPhoneInput(v); clearError("phone"); }} disabled={!!pendingRequest} error={validationErrors.phone} />
        </div>
        <InputField fieldId="email" label={t("profile.fields.email")} value={emailInput} onChange={(v: string) => { setEmailInput(v); clearError("email"); }} disabled={!!pendingRequest} error={validationErrors.email} />
        {pendingRequest && (
          <p className="text-[10px] text-amber-600 text-center mt-2">{t("profile.pendingDesc")}</p>
        )}
      </div>

      {/* Vehicle info */}
      <div className="bg-white dark:bg-slate-800 p-6 rounded-3xl shadow-xs border border-slate-100 dark:border-slate-700 space-y-4 mb-6">
        <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 border-b border-slate-50 dark:border-slate-700 pb-2">{t("profile.vehicleInfo")}</h3>

        {/* Vehicle type */}
        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">{t("profile.fields.vehicleType")}</label>
          <select
            id="field-vehicleType"
            value={vehicleType}
            onChange={(e) => { setVehicleType(e.target.value as "car" | "motorcycle"); setVehicleBrand(""); setVehicleModel(""); }}
            disabled={!!pendingRequest}
            className="w-full text-xs p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-white font-semibold outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20 disabled:bg-slate-100 dark:disabled:bg-slate-800 disabled:cursor-not-allowed"
          >
            <option value="car">{t("profile.vehicleOptions.car")}</option>
            <option value="motorcycle">{t("profile.vehicleOptions.motorcycle")}</option>
          </select>
        </div>

        {/* Brand dropdown */}
        <div>
          <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">{locale === "ar" ? "الشركة المصنعة" : "Brand"}</label>
          <select
            id="field-vehicleBrand"
            value={vehicleBrand}
            onChange={(e) => { setVehicleBrand(e.target.value); setVehicleModel(""); setValidationErrors((prev) => ({ ...prev, vehicleBrand: "" })); }}
            disabled={!!pendingRequest}
            className={`w-full text-xs p-3 rounded-xl text-slate-800 dark:text-white font-semibold outline-none transition-colors ${!!pendingRequest ? "bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-not-allowed" : validationErrors.vehicleBrand ? "bg-red-50 dark:bg-red-950/20 border border-red-400 dark:border-red-600 focus:border-red-500 focus:ring-2 focus:ring-red-500/20" : "bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"}`}
          >
            <option value="">{locale === "ar" ? "-- اختر الشركة --" : "-- Select Brand --"}</option>
            {currentBrands.map((b) => (
              <option key={b.id} value={b.id}>{locale === "ar" ? b.nameAr : b.name}</option>
            ))}
          </select>
          {validationErrors.vehicleBrand && <p className="text-[10px] text-red-500 mt-1 font-medium">{validationErrors.vehicleBrand}</p>}
        </div>

        {/* Model dropdown */}
        {vehicleBrand && (
          <div>
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">{locale === "ar" ? "الموديل" : "Model"}</label>
            <select
              id="field-vehicleModel"
              value={vehicleModel}
              onChange={(e) => { setVehicleModel(e.target.value); setValidationErrors((prev) => ({ ...prev, vehicleModel: "" })); }}
              disabled={!!pendingRequest}
              className={`w-full text-xs p-3 rounded-xl text-slate-800 dark:text-white font-semibold outline-none transition-colors ${!!pendingRequest ? "bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 cursor-not-allowed" : validationErrors.vehicleModel ? "bg-red-50 dark:bg-red-950/20 border border-red-400 dark:border-red-600 focus:border-red-500 focus:ring-2 focus:ring-red-500/20" : "bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"}`}
            >
              <option value="">{locale === "ar" ? "-- اختر الموديل --" : "-- Select Model --"}</option>
              {currentModels.map((m) => (
                <option key={m.name} value={m.name}>{locale === "ar" ? m.nameAr : m.name}</option>
              ))}
            </select>
            {validationErrors.vehicleModel && <p className="text-[10px] text-red-500 mt-1 font-medium">{validationErrors.vehicleModel}</p>}
          </div>
        )}

        {/* Plate number */}
        <InputField fieldId="vehiclePlateNumber" label={t("profile.fields.plateNumber")} value={plateNumber} onChange={(v: string) => { setPlateNumber(v); clearError("plateNumber"); }} center disabled={!!pendingRequest} error={validationErrors.plateNumber} />

        {/* Year */}
        <InputField fieldId="vehicleYear" label={locale === "ar" ? "سنة الصنع" : "Year"} value={yearInput} onChange={setYearInput} center disabled={!!pendingRequest} />
      </div>

      {/* Success toast */}
      {showSuccess && (
        <div className="fixed top-6 left-4 right-4 max-w-xl mx-auto bg-emerald-600 text-white p-4 rounded-2xl shadow-2xl flex items-center gap-3 z-50 animate-in slide-in-from-top-4">
          <span className="material-symbols-outlined text-lg">check_circle</span>
          <span className="text-xs font-bold">{t("profile.saveSuccess")}</span>
        </div>
      )}

      {/* Error toast */}
      {(updateProfile.isError || updateVehicle.isError || addChangeRequest.isError) && (
        <div className="fixed top-6 left-4 right-4 max-w-xl mx-auto bg-red-600 text-white p-4 rounded-2xl shadow-2xl flex items-center gap-3 z-50 animate-in slide-in-from-top-4">
          <span className="material-symbols-outlined text-lg">error</span>
          <span className="text-xs font-bold">{t("profile.saveError")}</span>
        </div>
      )}

      {/* Save bar */}
      {hasChanges && !pendingRequest && (
        <div className="fixed bottom-6 left-4 right-4 max-w-xl mx-auto bg-slate-900 dark:bg-white text-white dark:text-slate-900 p-4 rounded-2xl shadow-2xl flex items-center justify-between z-50 border border-slate-800 dark:border-slate-200 animate-in slide-in-from-bottom-4">
          <div className="flex flex-col">
            <p className="text-xs font-bold">{t("settings.unsaved.title")}</p>
            <p className="text-[10px] opacity-70">{t("settings.unsaved.desc")}</p>
          </div>
          <div className="flex gap-2">
            <button type="button" onClick={handleCancel} className="px-4 py-2 rounded-xl text-xs font-semibold border border-slate-700 dark:border-slate-300 hover:bg-slate-800 dark:hover:bg-slate-100">{t("common.cancel")}</button>
            <button type="button" onClick={handleSaveChanges} disabled={isSaving} className={`px-5 py-2.5 rounded-xl text-xs font-bold transition-colors flex items-center gap-2 ${isSaving ? "bg-blue-400 cursor-not-allowed" : "bg-blue-600 hover:bg-blue-700"} text-white`}>
              {isSaving && <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />}
              {currentUserRole === "super-admin" || currentUserRole === "admin" ? t("profile.saveDirect") : t("profile.saveRequest")}
            </button>
          </div>
        </div>
      )}

      {/* Cancel modal */}
      {showCancelModal && (
        <div className="fixed inset-0 bg-black/50 z-[999] flex items-center justify-center p-4 backdrop-blur-xs animate-in fade-in duration-200">
          <div 
            ref={modalRef}
            role="dialog"
            aria-modal="true"
            className="bg-white dark:bg-slate-800 rounded-3xl p-6 max-w-sm w-full text-center shadow-2xl border border-slate-100 dark:border-slate-700 animate-in scale-in duration-200"
          >
            <div className="w-12 h-12 rounded-2xl bg-amber-50 dark:bg-amber-950/40 text-amber-500 flex items-center justify-center mx-auto mb-4">
              <span className="material-symbols-outlined text-2xl">warning</span>
            </div>
            <h4 className="text-sm font-bold text-slate-900 dark:text-white mb-1">{t("settings.modal.cancelTitle")}</h4>
            <p className="text-xs text-slate-400 dark:text-slate-400 mb-6 leading-relaxed">{t("settings.modal.cancelDesc")}</p>
            <div className="flex gap-3">
              <button 
                type="button" 
                onClick={() => setShowCancelModal(false)} 
                className="flex-1 p-3 bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300 text-xs font-bold rounded-xl hover:bg-slate-200 transition-colors"
              >
                {t("settings.modal.continueEditing")}
              </button>
              <button 
                type="button" 
                onClick={confirmReset} 
                className="flex-1 p-3 bg-red-600 text-white text-xs font-bold rounded-xl hover:bg-red-700 transition-colors"
              >
                {t("settings.modal.discardChanges")}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

interface InputFieldProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  center?: boolean;
  disabled?: boolean;
  fieldId?: string;
  error?: string;
}
const InputField = ({ label, value, onChange, center, disabled, fieldId, error }: InputFieldProps) => (
  <div className="w-full">
    <label className="block text-[10px] font-bold text-slate-400 uppercase mb-1">{label}</label>
    <input 
      id={"field-" + fieldId}
      type="text"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      className={`w-full text-xs p-3 rounded-xl text-slate-800 dark:text-white font-semibold outline-none transition-colors ${disabled ? "bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-400 cursor-not-allowed" : error ? "bg-red-50 dark:bg-red-950/20 border border-red-400 dark:border-red-600 focus:border-red-500 focus:ring-2 focus:ring-red-500/20" : "bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 focus:border-blue-500 focus:ring-2 focus:ring-blue-500/20"} ${center ? "text-center" : ""}`} 
    />
    {error && <p className="text-[10px] text-red-500 mt-1 font-medium">{error}</p>}
  </div>
);

export default Profile;