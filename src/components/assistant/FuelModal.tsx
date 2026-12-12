import React from "react";

interface Props {
  open: boolean;
  liters: string;
  cost: string;
  onLitersChange: (v: string) => void;
  onCostChange: (v: string) => void;
  onConfirm: () => void;
  onClose: () => void;
}

const FuelModal: React.FC<Props> = ({ open, liters, cost, onLitersChange, onCostChange, onConfirm, onClose }) => {
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/50 backdrop-blur-sm px-4" onClick={onClose}>
      <div className="bg-white/95 dark:bg-slate-900/95 backdrop-blur-xl rounded-[24px] p-5 w-full max-w-xs border border-slate-100 dark:border-slate-700 shadow-2xl" onClick={(e) => e.stopPropagation()}>
        <h3 className="text-sm font-bold text-slate-800 dark:text-white font-cairo mb-4">⛽ تسجيل تموين وقود</h3>
        <div className="space-y-3">
          <div>
            <label className="text-[10px] text-slate-400 font-cairo block mb-1">عدد اللترات</label>
            <input type="number" value={liters} onChange={(e) => onLitersChange(e.target.value)}
              className="w-full text-xs p-2.5 bg-slate-100/80 dark:bg-slate-800/80 backdrop-blur-sm border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-white font-semibold outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500/30 transition-all duration-300 font-cairo" />
          </div>
          <div>
            <label className="text-[10px] text-slate-400 font-cairo block mb-1">التكلفة الإجمالية (ج.م)</label>
            <input type="number" value={cost} onChange={(e) => onCostChange(e.target.value)}
              className="w-full text-xs p-2.5 bg-slate-100/80 dark:bg-slate-800/80 backdrop-blur-sm border border-slate-200 dark:border-slate-700 rounded-xl text-slate-800 dark:text-white font-semibold outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500/30 transition-all duration-300 font-cairo" />
          </div>
          <div className="flex gap-2 pt-2">
            <button onClick={onClose}
              className="flex-1 p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 text-xs font-bold text-slate-500 dark:text-slate-400 font-cairo hover:bg-slate-200 dark:hover:bg-slate-700 transition-all duration-300 ease-out active:scale-[0.97] cursor-pointer">إلغاء</button>
            <button onClick={onConfirm}
              className="flex-1 p-2.5 rounded-xl bg-gradient-to-br from-amber-500 to-orange-600 text-xs font-bold text-white font-cairo hover:brightness-110 transition-all duration-300 ease-out active:scale-[0.97] shadow-lg cursor-pointer">تأكيد</button>
          </div>
        </div>
      </div>
    </div>
  );
};

export default FuelModal;
