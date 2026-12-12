import React from "react";
import { useNavigate } from "react-router-dom";
import { useUserSubscription } from "../api/queries";
import { useUI } from "../context/UIContext";

interface WithPremiumProps {
  fallback?: React.ReactNode;
  showRedirect?: boolean;
}

export function withPremium<P extends object>(
  Component: React.ComponentType<P>,
  options: WithPremiumProps = {}
): React.FC<P> {
  const WithPremiumWrapper = React.forwardRef<unknown, P>((props, ref) => {
    const { data: subscription } = useUserSubscription();
    const navigate = useNavigate();
    const { locale } = useUI();
    const isAr = locale === "ar";

    const isPending = subscription?.status === "pending";

    if (isPending) {
      return (
        <div className="flex flex-col items-center justify-center min-h-[50vh] p-6 text-center" dir={isAr ? "rtl" : "ltr"}>
          <div className="w-20 h-20 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center mb-5 shadow-lg shadow-amber-200/50">
            <span className="material-symbols-outlined text-4xl text-white">hourglass_top</span>
          </div>
          <h2 className="text-xl font-black text-slate-800 dark:text-white font-cairo mb-2">
            {isAr ? "طلبك قيد المراجعة" : "Request Pending"}
          </h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 font-cairo mb-6 max-w-xs">
            {isAr
              ? "تم استلام طلبك وجاري مراجعة التحويل من قبل السوبر أدمن خلال دقائق"
              : "Your request has been received and is being reviewed by the admin"}
          </p>
        </div>
      );
    }

    const isPremium = subscription && subscription.planId !== "free" && subscription.status === "active";
    const notExpired = subscription && new Date(subscription.endDate) > new Date();
    const isActivePremium = isPremium && notExpired;

    if (isActivePremium) {
      return <Component {...(props as P)} ref={ref} />;
    }

    if (options.fallback) {
      return <>{options.fallback}</>;
    }

    return (
      <div className="flex flex-col items-center justify-center min-h-[50vh] p-6 text-center" dir={isAr ? "rtl" : "ltr"}>
        <div className="w-20 h-20 rounded-full bg-gradient-to-br from-amber-400 to-orange-500 flex items-center justify-center mb-5 shadow-lg shadow-amber-200/50">
          <span className="material-symbols-outlined text-4xl text-white">lock</span>
        </div>
        <h2 className="text-xl font-black text-slate-800 dark:text-white font-cairo mb-2">
          {isAr ? "هذه الميزة تتطلب اشتراك بريميوم" : "Premium Feature"}
        </h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 font-cairo mb-6 max-w-xs">
          {isAr
            ? "اشترك في باقة بريميوم للوصول إلى شات المساعد الذكي، شاشة صحة المرككة المتقدمة، وتصدير التقارير."
            : "Subscribe to Premium to access AI Smart Assistant, Vehicle Health, and report export."}
        </p>
        <button
          onClick={() => navigate("/pricing")}
          className="px-8 py-3 rounded-2xl bg-gradient-to-br from-amber-500 to-orange-600 text-white text-sm font-bold font-cairo hover:brightness-110 transition-all duration-300 ease-out active:scale-[0.97] shadow-lg cursor-pointer"
        >
          {isAr ? "عرض الباقات" : "View Plans"}
        </button>
        {options.showRedirect !== false && (
          <button
            onClick={() => navigate(-1)}
            className="mt-3 text-xs text-slate-400 font-cairo hover:text-slate-600 dark:hover:text-slate-300 transition-colors cursor-pointer"
          >
            {isAr ? "العودة للصفحة السابقة" : "Go Back"}
          </button>
        )}
      </div>
    );
  });

  WithPremiumWrapper.displayName = `withPremium(${Component.displayName || Component.name || "Component"})`;
  return WithPremiumWrapper as unknown as React.FC<P>;
}
