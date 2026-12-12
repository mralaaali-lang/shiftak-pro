import React, { useState } from "react";
import { useAddSubscriptionRequest } from "../api/queries";
import type { SubscriptionPlan } from "../context/types";
import { processPayment, type PaymentGateway } from "../services/payment.service";
import { usePurchasePlan } from "../api/queries";
import { logger } from "../lib/logger";

const ADMIN_VODAFONE_CASH = import.meta.env.VITE_ADMIN_VODAFONE_CASH || "";
const ADMIN_INSTAPAY = import.meta.env.VITE_ADMIN_INSTAPAY || "";

interface Props {
  plan: SubscriptionPlan;
  onClose: () => void;
  onSuccess: () => void;
}

const PaymentModal: React.FC<Props> = ({ plan, onClose, onSuccess }) => {
  const [walletNumber, setWalletNumber] = useState("");
  const [screenshotDataUrl, setScreenshotDataUrl] = useState<string | undefined>();
  const [step, setStep] = useState<"info" | "confirm">("info");
  const [autoPayError, setAutoPayError] = useState<string | null>(null);
  const addRequest = useAddSubscriptionRequest();
  const purchasePlan = usePurchasePlan();

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setScreenshotDataUrl(reader.result as string);
    reader.readAsDataURL(file);
  };

  const handleSubmit = async () => {
    if (!walletNumber.trim()) return;
    setAutoPayError(null);
    try {
      const payResult = await processPayment(
        { amount: plan.price, currency: plan.currency, userId: "", planId: plan.id, description: plan.nameAr, customerPhone: walletNumber.trim(), customerEmail: "" },
        "instapay"
      );
      if (payResult.success) {
        await purchasePlan.mutateAsync({ plan, gateway: "instapay", phone: walletNumber.trim(), email: "" });
        onSuccess();
        return;
      }
    } catch (e) { logger.error("PaymentModal", "autoPay failed", e); setAutoPayError("فشلت المحاولة التلقائية، سيتم إرسال كطلب عادي"); }
    try {
      await addRequest.mutateAsync({ plan, walletNumber: walletNumber.trim(), screenshotDataUrl });
      onSuccess();
    } catch (e) { logger.error("PaymentModal", "addRequest failed", e); }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm px-4" onClick={onClose}>
      <div className="relative w-full max-w-md bg-gradient-to-b from-[#0f172a] to-[#1e293b] rounded-[28px] border border-white/10 shadow-[0_0_60px_rgba(56,189,248,0.15)] backdrop-blur-xl p-6" onClick={(e) => e.stopPropagation()}>

        <button onClick={onClose} className="absolute top-4 left-4 w-8 h-8 rounded-full bg-white/5 border border-white/10 flex items-center justify-center text-slate-400 hover:text-white hover:bg-white/10 transition-all cursor-pointer">
          <span className="material-symbols-outlined text-sm">close</span>
        </button>

        <div className="text-center mb-6">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center mx-auto mb-3 shadow-[0_0_30px_rgba(6,182,212,0.3)]">
            <span className="material-symbols-outlined text-3xl text-white">workspace_premium</span>
          </div>
          <h3 className="text-lg font-black text-white font-cairo">اشتراك {plan.nameAr}</h3>
          <p className="text-sm text-slate-300 font-cairo mt-1">
            {plan.price} ج.م / شهرياً
          </p>
        </div>

        <div className="space-y-4 mb-6">
          <div className="bg-white/5 border border-white/10 rounded-2xl p-4">
            <p className="text-xs font-bold text-cyan-400 font-cairo mb-2">📱 بيانات التحويل</p>
            <div className="space-y-2 text-sm text-slate-300 font-cairo">
              <div className="flex justify-between items-center">
                <span>اتصالات كاش:</span>
                <span className="font-bold text-white tracking-wide font-mono" dir="ltr">{ADMIN_VODAFONE_CASH}</span>
              </div>
              <div className="flex justify-between items-center">
                <span>انستا باي:</span>
                <span className="font-bold text-white font-mono" dir="ltr">{ADMIN_INSTAPAY}</span>
              </div>
              <div className="flex justify-between items-center">
                <span>المبلغ:</span>
                <span className="font-bold text-emerald-400">{plan.price} ج.م</span>
              </div>
            </div>
          </div>

          <div>
            <label className="text-xs font-bold text-slate-300 font-cairo block mb-1.5">
              رقم المحفظة المحول منه
            </label>
            <input
              type="tel"
              value={walletNumber}
              onChange={(e) => setWalletNumber(e.target.value)}
              placeholder="01000000000"
              className="w-full text-sm p-3 bg-white/5 border border-white/10 rounded-xl text-white font-semibold outline-none focus:border-cyan-500 focus:shadow-[0_0_20px_rgba(6,182,212,0.15)] transition-all duration-300 font-cairo placeholder:text-slate-500"
            />
          </div>

          <div>
            <label className="text-xs font-bold text-slate-300 font-cairo block mb-1.5">
              رفع صورة الإيصال (اختياري)
            </label>
            <label className="flex items-center gap-2 p-3 bg-white/5 border border-dashed border-white/20 rounded-xl cursor-pointer hover:border-cyan-500/50 hover:bg-white/10 transition-all">
              <span className="material-symbols-outlined text-slate-400">upload</span>
              <span className="text-sm text-slate-400 font-cairo">
                {screenshotDataUrl ? "✅ تم رفع الصورة" : "اضغط لرفع صورة الإيصال"}
              </span>
              <input type="file" accept="image/*" onChange={handleFileChange} className="hidden" />
            </label>
            {screenshotDataUrl && (
              <div className="mt-2 relative inline-block">
                <img src={screenshotDataUrl} alt="Receipt" className="w-24 h-24 object-cover rounded-xl border border-white/10" />
                <button onClick={() => setScreenshotDataUrl(undefined)} className="absolute -top-2 -right-2 w-5 h-5 bg-red-500 text-white rounded-full flex items-center justify-center text-[10px] cursor-pointer">×</button>
              </div>
            )}
          </div>
        </div>

        <div className="flex gap-3">
          <button onClick={onClose} className="flex-1 py-3 rounded-2xl bg-white/5 border border-white/10 text-sm font-bold text-slate-400 font-cairo hover:bg-white/10 transition-all active:scale-[0.97] cursor-pointer">
            إلغاء
          </button>
          <button
            onClick={handleSubmit}
            disabled={addRequest.isPending || !walletNumber.trim()}
            className="flex-1 py-3 rounded-2xl bg-gradient-to-br from-cyan-500 to-blue-600 text-sm font-bold text-white font-cairo hover:brightness-110 transition-all active:scale-[0.97] shadow-[0_0_20px_rgba(6,182,212,0.3)] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
          >
            {addRequest.isPending ? "جاري الإرسال..." : "تأكيد وإرسال طلب الاشتراك"}
          </button>
        </div>

        <p className="text-[10px] text-slate-500 mt-3 text-center font-cairo">
          سيتم مراجعة طلبك من قبل الإدارة خلال دقائق
        </p>
      </div>
    </div>
  );
};

export default PaymentModal;
