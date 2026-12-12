import React from "react";
import * as Sentry from "@sentry/react";

interface Props {
  children: React.ReactNode;
  fallback?: React.ReactNode;
}

interface State {
  hasError: boolean;
  error: Error | null;
}

class ErrorBoundary extends React.Component<Props, State> {
  state: State = { hasError: false, error: null };

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, errorInfo: React.ErrorInfo) {
    Sentry.captureException(error, { extra: { componentStack: errorInfo.componentStack } });
  }

  handleReset = () => {
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      if (this.props.fallback) return this.props.fallback;
      return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-background p-6 text-center" dir="rtl">
          <span className="material-symbols-outlined text-6xl text-error mb-4" style={{ fontSize: "4rem" }}>error</span>
          <h2 className="text-lg font-bold text-on-surface mb-2">عذراً، حدث خطأ غير متوقع</h2>
          <p className="text-sm text-outline mb-4 max-w-md">
            {this.state.error?.message || "يرجى إعادة تحميل الصفحة أو المحاولة لاحقاً"}
          </p>
          <div className="flex gap-3">
            <button
              onClick={() => window.location.reload()}
              className="px-5 py-2 bg-primary text-white rounded-xl text-sm font-bold cursor-pointer"
            >
              إعادة تحميل
            </button>
            <button
              onClick={() => window.history.back()}
              className="px-5 py-2 bg-gray-100 text-gray-600 rounded-xl text-sm font-bold cursor-pointer"
            >
              رجوع
            </button>
            <button
              onClick={() => { Object.keys(localStorage).filter(k => k.startsWith("dh_") || k.startsWith("shiftak_")).forEach(k => localStorage.removeItem(k)); window.location.reload(); }}
              className="px-5 py-2 bg-red-600 text-white rounded-xl text-sm font-bold cursor-pointer"
            >
              مسح بيانات التطبيق
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
