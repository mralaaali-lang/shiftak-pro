import React from "react";

interface Props {
  id: string;
  text: string;
  alertType: "fuel" | "oil" | "goal";
  onDismiss: (id: string) => void;
  actionLabel: string;
  actionIcon: string;
  onAction: () => void;
}

const AlertCard: React.FC<Props> = ({ id, text, alertType, onDismiss, actionLabel, actionIcon, onAction }) => {
  const borderClass = alertType === "fuel" ? "bg-amber-50/90 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800"
    : alertType === "oil" ? "bg-blue-50/90 dark:bg-blue-950/30 border-blue-200 dark:border-blue-800"
    : "bg-emerald-50/90 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800";
  const iconClass = alertType === "fuel" ? "text-amber-500" : alertType === "oil" ? "text-cyan-500" : "text-emerald-500";
  const iconName = alertType === "fuel" ? "local_gas_station" : alertType === "oil" ? "oil_barrel" : "celebration";

  return (
    <div className={`rounded-[24px] p-4 border shadow-[0_8px_30px_rgb(0,0,0,0.04)] space-y-3 ${borderClass}`}>
      <div className="flex items-start gap-2">
        <span className={`material-symbols-outlined text-lg mt-0.5 ${iconClass}`}>{iconName}</span>
        <p className="text-xs font-bold text-slate-700 dark:text-slate-300 font-cairo leading-relaxed">{text}</p>
      </div>
      <div className="flex gap-2">
        <button onClick={() => onDismiss(id)}
          className="flex-1 py-2.5 rounded-xl bg-white/80 dark:bg-slate-800/80 text-[10px] font-bold text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-700 transition-all duration-300 ease-out active:scale-[0.97] cursor-pointer font-cairo border border-slate-200 dark:border-slate-700">
          {alertType === "goal" ? "شكراً!" : "تجاهل / تذكيري لاحقاً"}
        </button>
        <button onClick={() => { onDismiss(id); onAction(); }}
          className="flex-[2] py-2.5 rounded-xl text-[10px] font-bold text-white hover:brightness-110 transition-all duration-300 ease-out active:scale-[0.97] shadow-lg cursor-pointer font-cairo bg-gradient-to-br from-cyan-500 to-blue-600">
          <span className="flex items-center justify-center gap-1">
            <span className="material-symbols-outlined text-sm">{actionIcon}</span>
            {actionLabel}
          </span>
        </button>
      </div>
    </div>
  );
};

export default AlertCard;
