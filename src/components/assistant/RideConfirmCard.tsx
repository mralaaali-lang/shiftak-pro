import React from "react";
import type { ParsedRide } from "../../services/rideParser";

interface Props {
  pendingAction: { parsed: ParsedRide; originalText: string } | null;
  editingFare: string;
  onFareChange: (v: string) => void;
  onEditFare: () => void;
  onConfirm: () => void;
  onCancel: () => void;
  isPending: boolean;
  formatCurrency: (n: number) => string;
  formatNumber: (n: number) => string;
}

const appNameMap: Record<string, string> = { uber: "أوبر", didi: "دي دي", indrive: "إندرايف" };

const RideConfirmCard: React.FC<Props> = ({
  pendingAction, editingFare, onFareChange, onEditFare,
  onConfirm, onCancel, isPending, formatCurrency, formatNumber,
}) => {
  if (!pendingAction?.parsed || pendingAction.parsed.type !== "ride") return null;
  const p = pendingAction.parsed;

  return (
    <div className="bg-white/80 dark:bg-slate-800/80 backdrop-blur-md rounded-[24px] p-4 border border-slate-100 dark:border-slate-700 shadow-[0_8px_30px_rgb(0,0,0,0.04)] space-y-3">
      <p className="text-[10px] text-slate-400 font-cairo text-center">ملخص الرحلة المكتشفة</p>
      <div className="grid grid-cols-2 gap-2 text-center">
        <div className="bg-slate-50 dark:bg-slate-900/50 rounded-xl p-2">
          <p className="text-[9px] text-slate-400 font-cairo">التطبيق</p>
          <p className="text-xs font-bold text-slate-700 dark:text-white font-cairo mt-0.5">{appNameMap[p.appName] || p.appName}</p>
        </div>
        <div className="bg-slate-50 dark:bg-slate-900/50 rounded-xl p-2">
          <p className="text-[9px] text-slate-400 font-cairo">المبلغ</p>
          <p className="text-xs font-bold text-emerald-600 dark:text-emerald-400 font-cairo mt-0.5">{formatCurrency(p.fare)}</p>
        </div>
        <div className="bg-slate-50 dark:bg-slate-900/50 rounded-xl p-2">
          <p className="text-[9px] text-slate-400 font-cairo">الدفع</p>
          <p className="text-xs font-bold text-slate-700 dark:text-white font-cairo mt-0.5">{p.paymentMethod === "cash" ? "نقداً" : "بطاقة"}</p>
        </div>
        <div className="bg-slate-50 dark:bg-slate-900/50 rounded-xl p-2">
          <p className="text-[9px] text-slate-400 font-cairo">المسافة</p>
          <p className="text-xs font-bold text-slate-700 dark:text-white font-cairo mt-0.5">{p.distanceKm !== null ? `${formatNumber(p.distanceKm)} كم` : "—"}</p>
        </div>
      </div>
      <div className="flex items-center gap-2">
        <input type="number" value={editingFare} onChange={(e) => onFareChange(e.target.value)}
          placeholder="تعديل المبلغ..."
          className="flex-1 text-xs p-2 bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-slate-700 dark:text-slate-300 outline-none focus:border-cyan-500 transition-colors font-cairo" />
        <button onClick={onEditFare} disabled={!editingFare || isNaN(parseFloat(editingFare))}
          className="px-3 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all duration-300 ease-out active:scale-[0.97] cursor-pointer disabled:opacity-50 font-cairo">
          تعديل
        </button>
      </div>
      <div className="flex gap-2">
        <button onClick={onCancel}
          className="flex-1 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-[10px] font-bold text-slate-500 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700 transition-all duration-300 ease-out active:scale-[0.97] cursor-pointer font-cairo">
          إلغاء
        </button>
        <button onClick={onConfirm} disabled={isPending}
          className="flex-[2] py-2.5 rounded-xl bg-gradient-to-br from-emerald-500 to-teal-600 text-[10px] font-bold text-white hover:brightness-110 transition-all duration-300 ease-out active:scale-[0.97] shadow-lg cursor-pointer disabled:opacity-50 font-cairo">
          {isPending ? "جاري الحفظ..." : "تأكيد وتسجيل فوري"}
        </button>
      </div>
    </div>
  );
};

export default RideConfirmCard;
