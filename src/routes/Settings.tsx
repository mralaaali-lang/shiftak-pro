import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useUI } from "../context/UIContext";

const Settings: React.FC = () => {
  const navigate = useNavigate();
  const { t, locale, darkMode, toggleDark, currency, setCurrency, useArabicNumerals, toggleNumerals } = useUI();
  const [soundEnabled, setSoundEnabled] = useState(true);

  return (
    <div className="w-full max-w-4xl mx-auto px-4 pb-32 pt-6" dir={locale === "ar" ? "rtl" : "ltr"}>
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <button 
            onClick={() => navigate(-1)}
            className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 shadow-xs flex items-center justify-center text-slate-600 dark:text-slate-300 hover:bg-slate-50 transition-colors"
            title={t("common.back")}
          >
            <span className="material-symbols-outlined">{locale === "ar" ? "arrow_forward" : "arrow_back"}</span>
          </button>
          <h2 className="text-xl md:text-2xl font-bold text-slate-900 dark:text-white">{t("settings.title")}</h2>
        </div>
      </div>

      <div className="max-w-2xl mx-auto space-y-6">
        {/* Profile shortcut */}
        <button
          onClick={() => navigate("/profile")}
          className="w-full bg-white dark:bg-slate-800 p-5 rounded-3xl shadow-xs border border-slate-100 dark:border-slate-700 flex items-center justify-between hover:bg-slate-50 dark:hover:bg-slate-700/50 transition-colors cursor-pointer"
        >
          <div className="flex items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-blue-50 dark:bg-blue-950/40 flex items-center justify-center">
              <span className="material-symbols-outlined text-blue-600 dark:text-blue-400 text-2xl">badge</span>
            </div>
            <div className="text-right">
              <p className="text-sm font-bold text-slate-800 dark:text-white">{t("profile.title")}</p>
              <p className="text-[11px] text-slate-400">{locale === "ar" ? "البيانات الشخصية والمركبة" : "Personal info & vehicle data"}</p>
            </div>
          </div>
          <span className="material-symbols-outlined text-slate-300">{locale === "ar" ? "arrow_back" : "arrow_forward"}</span>
        </button>

        {/* App options */}
        <div className="bg-white dark:bg-slate-800 p-6 rounded-3xl shadow-xs border border-slate-100 dark:border-slate-700 space-y-6">
          <h3 className="text-sm font-bold text-slate-800 dark:text-slate-200 border-b border-slate-50 dark:border-slate-700 pb-2">{t("settings.sections.appOptions")}</h3>

          <ToggleSetting label={t("settings.options.sounds")} description={t("settings.options.soundsDesc")} checked={soundEnabled} onToggle={() => setSoundEnabled((p) => !p)} />
          <ToggleSetting label={t("settings.options.darkMode")} description={t("settings.options.darkModeDesc")} checked={darkMode} onToggle={toggleDark} />

          <div className="pt-4 border-t border-slate-100 dark:border-slate-700">
            <label className="block text-[10px] font-bold text-slate-400 uppercase mb-2">{t("currency.label")}</label>
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value as "EGP" | "SAR" | "USD" | "AED")}
              className="w-full text-xs p-3 bg-slate-50 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-white font-semibold outline-none focus:border-blue-500"
            >
              <option value="EGP">{t("currency.EGP")}</option>
              <option value="SAR">{t("currency.SAR")}</option>
              <option value="USD">{t("currency.USD")}</option>
              <option value="AED">{t("currency.AED")}</option>
            </select>
          </div>

          <ToggleSetting
            label={t("currency.arabicNumerals")}
            description={t("currency.arabicNumeralsDesc")}
            checked={useArabicNumerals}
            onToggle={toggleNumerals}
          />

          <div className="border-t border-slate-100 dark:border-slate-700 pt-4 space-y-1">
            <button type="button" onClick={() => navigate("/privacy")} className="flex items-center justify-between w-full p-3 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-colors cursor-pointer">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-lg">lock</span>
                <span className="text-xs font-bold">{t("settings.privacy")}</span>
              </div>
              <span className="material-symbols-outlined text-sm text-slate-300">{locale === "ar" ? "arrow_back" : "arrow_forward"}</span>
            </button>
            <button type="button" onClick={() => navigate("/terms")} className="flex items-center justify-between w-full p-3 rounded-xl text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-900/50 transition-colors cursor-pointer">
              <div className="flex items-center gap-3">
                <span className="material-symbols-outlined text-lg">description</span>
                <span className="text-xs font-bold">{t("settings.terms")}</span>
              </div>
              <span className="material-symbols-outlined text-sm text-slate-300">{locale === "ar" ? "arrow_back" : "arrow_forward"}</span>
            </button>
          </div>
        </div>

        {/* Version info */}
        <div className="text-center p-6">
          <p className="text-[10px] text-slate-400">{t("common.version")}</p>
        </div>
      </div>
    </div>
  );
};

interface ToggleSettingProps {
  label: string;
  description?: string;
  checked?: boolean;
  onToggle?: () => void;
}
const ToggleSetting = ({ label, description, checked, onToggle }: ToggleSettingProps) => (
  <div className="flex items-center justify-between py-2">
    <div>
      <h4 className="text-xs font-bold text-slate-800 dark:text-white">{label}</h4>
      {description && <p className="text-[10px] text-slate-400 mt-0.5">{description}</p>}
    </div>
    <div className="w-12 h-6 rounded-full relative transition-all cursor-pointer" onClick={onToggle || (() => {})}>
      <div className={"absolute inset-0 rounded-full transition-colors " + (checked ? "bg-blue-600" : "bg-slate-300 dark:bg-slate-600")} />
      <div className={"absolute top-0.5 w-5 h-5 bg-white rounded-full shadow-sm transition-transform " + (checked ? "translate-x-6" : "translate-x-0.5")} />
    </div>
  </div>
);

export default Settings;