import React from "react";
import { motion, AnimatePresence } from "framer-motion";
import type { Toast } from "../hooks/useToast";

const ICONS: Record<Toast["type"], string> = {
  success: "check_circle",
  error: "error",
  info: "info",
  warning: "warning",
};

const COLORS: Record<Toast["type"], string> = {
  success: "bg-emerald-50 border-emerald-200 text-emerald-700",
  error: "bg-red-50 border-red-200 text-red-700",
  info: "bg-blue-50 border-blue-200 text-blue-700",
  warning: "bg-amber-50 border-amber-200 text-amber-700",
};

interface Props {
  toasts: Toast[];
  onRemove: (id: string) => void;
  dir?: "rtl" | "ltr";
}

const ToastContainer: React.FC<Props> = ({ toasts, onRemove, dir = "rtl" }) => {
  return (
    <div
      className="fixed top-4 z-[9999] flex flex-col gap-2 pointer-events-none"
      style={{ [dir === "rtl" ? "right" : "left"]: "50%", transform: "translateX(-50%)" }}
    >
      <AnimatePresence>
        {toasts.map((t) => (
          <motion.div
            key={t.id}
            initial={{ opacity: 0, y: -20, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -20, scale: 0.95 }}
            className={`pointer-events-auto flex items-center gap-2 px-4 py-3 rounded-2xl border shadow-lg text-sm font-bold min-w-[280px] max-w-[400px] ${COLORS[t.type]}`}
            style={{ direction: dir }}
          >
            <span className="material-symbols-outlined text-lg">{ICONS[t.type]}</span>
            <span className="flex-1">{t.message}</span>
            <button
              onClick={() => onRemove(t.id)}
              className="opacity-60 hover:opacity-100 cursor-pointer text-lg leading-none"
            >
              ×
            </button>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
};

export default ToastContainer;
