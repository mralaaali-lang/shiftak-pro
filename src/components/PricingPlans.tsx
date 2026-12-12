import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { App } from "@capacitor/app";
import { useAuth } from "../context/AuthContext";
import { useSubscriptionPlans, useUserSubscription } from "../api/queries";
import { useUI } from "../context/UIContext";
import PaymentModal from "./PaymentModal";

const PricingPlans: React.FC = () => {
  const navigate = useNavigate();
  const { data: plans = [] } = useSubscriptionPlans();
  const { data: currentSub } = useUserSubscription();
  const { locale } = useUI();
  const { isAuthenticated, logout } = useAuth();
  const isAr = locale === "ar";

  const [showPayment, setShowPayment] = useState<string | null>(null);
  const [paymentSuccess, setPaymentSuccess] = useState(false);

  const handleBack = () => {
    logout();
    navigate("/login", { replace: true });
  };

  useEffect(() => {
    try {
      const handler = App.addListener("backButton", () => {
        logout();
        navigate("/login", { replace: true });
      });
      return () => { handler.then(h => h.remove()); };
    } catch {
      // Capacitor not available (browser)
    }
  }, [logout, navigate]);

  const isCurrentPlan = (planId: string) => currentSub?.planId === planId && currentSub?.status === "active";
  const isPending = currentSub?.status === "pending";

  const handlePurchase = (planId: string) => {
    setShowPayment(planId);
  };

  const handlePaymentSuccess = () => {
    setShowPayment(null);
    setPaymentSuccess(true);
    setTimeout(() => setPaymentSuccess(false), 5000);
  };

  const plan = plans.find((p) => p.id === showPayment);

  return (
    <div className="relative min-h-screen bg-gradient-to-b from-[#0a0e1a] via-[#0f172a] to-[#1a1f35] overflow-hidden" dir="rtl">
      {/* Animated neon grid background */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute inset-0 bg-[url('data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNjAiIGhlaWdodD0iNjAiIHZpZXdCb3g9IjAgMCA2MCA2MCIgeG1sbnM9Imh0dHA6Ly93d3cudzMub3JnLzIwMDAvc3ZnIj48ZyBmaWxsPSJub25lIiBmaWxsLXJ1bGU9ImV2ZW5vZGQiPjxnIGZpbGw9IiMxYjI0NDAiIGZpbGwtb3BhY2l0eT0iMC40Ij48cGF0aCBkPSJNMzYgMzR2LTRoNHY0aC00em0wIDB2LTRoLTR2NGg0eiIvPjwvZz48L2c+PC9zdmc+')] opacity-30" />
        <div className="absolute top-1/4 -left-32 w-96 h-96 bg-cyan-500/10 rounded-full blur-[120px] animate-pulse" />
        <div className="absolute bottom-1/4 -right-32 w-96 h-96 bg-blue-600/10 rounded-full blur-[120px] animate-pulse delay-1000" />
      </div>

      <div className="relative z-10 w-full py-8 px-4">
        <div className="max-w-lg mx-auto">
          <button onClick={handleBack} className="flex items-center gap-1.5 text-xs text-slate-500 font-cairo hover:text-cyan-400 transition-colors mb-6 cursor-pointer">
            <span className="material-symbols-outlined text-sm">arrow_forward</span>
            العودة
          </button>

          {!isAuthenticated && (
            <div className="mb-4 p-3 rounded-2xl bg-amber-500/10 border border-amber-500/20 text-center">
              <p className="text-xs font-bold text-amber-300 font-cairo">يرجى تسجيل الدخول أولاً للاشتراك</p>
            </div>
          )}

          <div className="text-center mb-8">
            <div className="w-20 h-20 rounded-[28px] bg-gradient-to-br from-cyan-400 to-blue-600 flex items-center justify-center mx-auto mb-4 shadow-[0_0_40px_rgba(6,182,212,0.3)]">
              <span className="material-symbols-outlined text-4xl text-white" style={{ fontVariationSettings: "'FILL' 1" }}>workspace_premium</span>
            </div>
            <h1 className="text-2xl font-black text-white font-cairo">باقات شفتك برو</h1>
            <p className="text-sm text-slate-400 font-cairo mt-2">اختر الباقة المناسبة لاحتياجاتك ككابتن محترف</p>
          </div>

          {isPending && (
            <div className="mb-6 p-4 rounded-2xl bg-amber-500/10 border border-amber-500/20 backdrop-blur-md text-center">
              <span className="material-symbols-outlined text-amber-400 text-xl">hourglass_top</span>
              <p className="text-sm font-bold text-amber-300 font-cairo mt-1">تم استلام طلبك وجاري مراجعة التحويل من قبل السوبر أدمن خلال دقائق</p>
            </div>
          )}

          <div className="space-y-4">
            {plans.map((p) => {
              const active = isCurrentPlan(p.id);
              const isPopular = p.premium;
              return (
                <div
                  key={p.id}
                  className={`relative rounded-[24px] p-5 backdrop-blur-xl border transition-all duration-500 ease-out
                    ${isPopular
                      ? "bg-gradient-to-b from-white/[0.08] to-white/[0.03] border-cyan-500/40 shadow-[0_0_40px_rgba(6,182,212,0.15)] hover:shadow-[0_0_60px_rgba(6,182,212,0.25)]"
                      : "bg-white/[0.04] border-white/10 hover:border-white/20"
                    }
                    ${active ? "ring-2 ring-emerald-400 ring-offset-2 ring-offset-[#0f172a]" : ""}
                    hover:-translate-y-0.5`}
                >
                  {isPopular && (
                    <>
                      <div className="absolute inset-0 rounded-[24px] bg-gradient-to-b from-cyan-500/20 to-transparent opacity-50 pointer-events-none" />
                      <div className="absolute -inset-[1px] rounded-[24px] bg-gradient-to-b from-cyan-400/30 via-blue-500/20 to-transparent opacity-50 blur-[2px] pointer-events-none" />
                    </>
                  )}

                  {isPopular && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-gradient-to-r from-cyan-500 to-blue-600 text-white text-[10px] font-bold shadow-lg shadow-cyan-500/30 font-cairo z-10">
                      الأكثر طلباً
                    </div>
                  )}

                  {active && (
                    <div className="absolute -top-3 left-1/2 -translate-x-1/2 px-4 py-1 rounded-full bg-emerald-500 text-white text-[10px] font-bold shadow-lg shadow-emerald-500/30 font-cairo z-10">
                      مشترك حالياً
                    </div>
                  )}

                  <div className="relative z-10">
                    <div className="flex items-start justify-between mb-3">
                      <div>
                        <h3 className="text-lg font-black text-white font-cairo">{p.nameAr}</h3>
                        <div className="mt-1">
                          <span className="text-3xl font-black text-white font-cairo">
                            {p.price === 0 ? "مجاناً" : `${p.price} ج.م`}
                          </span>
                          {p.price > 0 && (
                            <span className="text-xs text-slate-400 font-cairo mr-1">/ شهرياً</span>
                          )}
                        </div>
                      </div>
                      <div className={`w-12 h-12 rounded-2xl flex items-center justify-center ${
                        p.premium
                          ? "bg-gradient-to-br from-cyan-400 to-blue-600 shadow-[0_0_20px_rgba(6,182,212,0.3)]"
                          : "bg-white/10"
                      }`}>
                        <span className="material-symbols-outlined text-xl text-white">
                          {p.premium ? "workspace_premium" : "person"}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2 mb-4">
                      {p.features.map((feature, i) => (
                        <div key={i} className="flex items-center gap-2">
                          <span className={`material-symbols-outlined text-sm ${
                            p.premium ? "text-cyan-400" : "text-slate-500"
                          }`}>check_circle</span>
                          <span className="text-xs text-slate-300 font-cairo">{feature}</span>
                        </div>
                      ))}
                    </div>

                    {!active && !isPending && (
                      <button
                        onClick={() => p.price === 0 ? null : handlePurchase(p.id)}
                        disabled={p.price === 0}
                        className={`w-full py-3 rounded-2xl text-sm font-bold font-cairo transition-all duration-300 active:scale-[0.97] cursor-pointer ${
                          p.premium
                            ? "bg-gradient-to-br from-cyan-500 to-blue-600 text-white hover:brightness-110 shadow-[0_0_20px_rgba(6,182,212,0.3)] hover:shadow-[0_0_30px_rgba(6,182,212,0.4)]"
                            : "bg-white/5 text-slate-500 cursor-not-allowed border border-white/10"
                        }`}
                      >
                        {p.price === 0 ? "الباقة الحالية" : "اشترك الآن"}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-6 bg-white/[0.04] backdrop-blur-md rounded-2xl p-4 border border-white/10 text-center">
            <p className="text-xs text-slate-400 font-cairo">
              جميع الباقات تشمل دعم فني 24/7 • ضمان استرداد خلال 7 أيام
            </p>
          </div>
        </div>
      </div>

      {showPayment && plan && (
        <PaymentModal plan={plan} onClose={() => setShowPayment(null)} onSuccess={handlePaymentSuccess} />
      )}

      {paymentSuccess && (
        <div className="fixed bottom-6 left-1/2 -translate-x-1/2 z-50 bg-gradient-to-r from-emerald-500 to-teal-600 text-white px-6 py-3 rounded-2xl shadow-xl shadow-emerald-500/30 text-sm font-bold font-cairo animate-in slide-in-from-bottom duration-300 backdrop-blur-md">
          ✅ تم إرسال طلب الاشتراك بنجاح! جاري مراجعة التحويل
        </div>
      )}
    </div>
  );
};

export default PricingPlans;
