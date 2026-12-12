import React, { useEffect, Suspense, lazy } from "react";
import { BrowserRouter as Router, Routes, Route, Navigate, useNavigate } from "react-router-dom";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import ErrorBoundary from "./components/ErrorBoundary";
import LoadingFallback from "./components/LoadingFallback";
import DashboardLayout from "./components/DashboardLayout";
import ProtectedRoute from "./components/ProtectedRoute";
import { useAuth, AuthProvider, getRedirectPath } from "./context/AuthContext";
import { UIProvider } from "./context/UIContext";
import { ToastProvider } from "./context/ToastContext";
import { registerPushNotifications } from "./services/notification.service";

const Login = lazy(() => import("./routes/Login"));
const Home = lazy(() => import("./routes/Home"));
const SupportChat = lazy(() => import("./routes/SupportChat"));
const RideHistory = lazy(() => import("./routes/RideHistory"));
const VehicleHealth = lazy(() => import("./routes/VehicleHealth"));
const Notifications = lazy(() => import("./routes/Notifications"));
const AdminPanel = lazy(() => import("./routes/AdminPanel"));
const Settings = lazy(() => import("./routes/Settings"));
const Profile = lazy(() => import("./routes/Profile"));
const SuperAdmin = lazy(() => import("./routes/SuperAdmin"));
const ShiftReport = lazy(() => import("./routes/ShiftReport"));
const PricingPlans = lazy(() => import("./components/PricingPlans"));
const OnboardingWizard = lazy(() => import("./components/OnboardingWizard"));
const Privacy = lazy(() => import("./routes/Privacy"));
const Terms = lazy(() => import("./routes/Terms"));

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 2,
      retryDelay: (attempt) => Math.min(1000 * 2 ** attempt, 10_000),
      staleTime: 1000 * 60 * 10,
      gcTime: 1000 * 60 * 60,
      refetchOnWindowFocus: false,
      refetchOnReconnect: true,
    },
  },
});

const SuspenseWrapper: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <Suspense fallback={<LoadingFallback />}>{children}</Suspense>
);

const AuthRedirect: React.FC = () => {
  const navigate = useNavigate();
  const { isAuthenticated, isAuthLoading } = useAuth();

  useEffect(() => {
    if (!isAuthLoading && !isAuthenticated) {
      navigate("/login", { replace: true });
    }
  }, [isAuthenticated, isAuthLoading, navigate]);

  return null;
};

const RouteErrorFallback: React.FC<{ routeName?: string }> = ({ routeName }) => (
  <div className="min-h-screen flex flex-col items-center justify-center bg-background p-6 text-center" dir="rtl">
    <span className="material-symbols-outlined text-5xl text-amber-500 mb-4">warning</span>
    <h2 className="text-lg font-bold text-on-surface mb-2">حدث خطأ في تحميل الصفحة</h2>
    <p className="text-sm text-outline mb-3">الصفحة {routeName || ""} لم تُحمّل بشكل صحيح. قد يكون خطأ في الشبكة.</p>
    <div className="flex gap-3">
      <button onClick={() => window.location.reload()} className="px-5 py-2 bg-primary text-white rounded-xl text-sm font-bold cursor-pointer">إعادة تحميل</button>
      <button onClick={() => window.history.back()} className="px-5 py-2 bg-gray-100 text-gray-600 rounded-xl text-sm font-bold cursor-pointer">رجوع</button>
    </div>
  </div>
);

const withRouteErrorBoundary = (element: React.ReactNode, routeName?: string) => (
  <ErrorBoundary fallback={<RouteErrorFallback routeName={routeName} />}>
    {element}
  </ErrorBoundary>
);

const AppRoutes: React.FC = () => {
  const { isAuthenticated, isOnboarded, isAuthLoading, currentUserRole } = useAuth();

  if (isAuthLoading) return <LoadingFallback />;

  return (
    <div className="min-h-svh bg-slate-100 dark:bg-slate-900 font-sans overflow-x-hidden">
      <div className="w-full min-h-svh bg-white dark:bg-slate-900 lg:bg-transparent dark:lg:bg-transparent relative">
        <SuspenseWrapper>
          <Routes>
            <Route path="/login" element={withRouteErrorBoundary(
              isAuthenticated
                ? <Navigate to={getRedirectPath(currentUserRole, isOnboarded)} replace />
                : <Login />,
              "تسجيل الدخول"
            )} />

            <Route element={<ProtectedRoute requireOnboarded />}>
              <Route element={<DashboardLayout />}>
                <Route index element={withRouteErrorBoundary(<Home />, "الرئيسية")} />
                <Route path="support" element={withRouteErrorBoundary(<SupportChat />, "الدعم الفني")} />
                <Route path="history" element={withRouteErrorBoundary(<RideHistory />, "سجل الرحلات")} />
                <Route path="vehicle-health" element={withRouteErrorBoundary(<VehicleHealth />, "صحة المركبة")} />
                <Route path="notifications" element={withRouteErrorBoundary(<Notifications />, "الإشعارات")} />
                <Route path="admin" element={withRouteErrorBoundary(<AdminPanel />, "لوحة التحكم")} />
                <Route path="settings" element={withRouteErrorBoundary(<Settings />, "الإعدادات")} />
                <Route path="profile" element={withRouteErrorBoundary(<Profile />, "الملف الشخصي")} />
                <Route path="shift-report" element={withRouteErrorBoundary(<ShiftReport />, "تقرير الوردية")} />
              </Route>
            </Route>

            <Route element={<ProtectedRoute allowedRoles={["super-admin"]} />}>
              <Route path="/super-admin" element={withRouteErrorBoundary(<SuperAdmin />, "الإدارة العليا")} />
            </Route>

            <Route path="/pricing" element={withRouteErrorBoundary(<PricingPlans />, "الباقات")} />
            <Route path="/onboarding-wizard" element={withRouteErrorBoundary(
              isAuthenticated
                ? (isOnboarded ? <Navigate to={getRedirectPath(currentUserRole, isOnboarded)} replace /> : <OnboardingWizard />)
                : <Navigate to="/login" replace />,
              "التسجيل"
            )} />
            <Route path="/privacy" element={withRouteErrorBoundary(<Privacy />, "الخصوصية")} />
            <Route path="/terms" element={withRouteErrorBoundary(<Terms />, "الشروط")} />
            <Route path="*" element={
              isAuthenticated
                ? <Navigate to={getRedirectPath(currentUserRole, isOnboarded)} replace />
                : <Navigate to="/login" replace />
            } />
          </Routes>
        </SuspenseWrapper>
      </div>
    </div>
  );
};

const AppInner: React.FC = () => {
  useEffect(() => { registerPushNotifications(); }, []);
  return (
    <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthRedirect />
      <ErrorBoundary>
        <AppRoutes />
      </ErrorBoundary>
    </Router>
  );
};

const App: React.FC = () => (
  <QueryClientProvider client={queryClient}>
    <UIProvider>
      <ToastProvider>
        <AuthProvider>
          <AppInner />
        </AuthProvider>
      </ToastProvider>
    </UIProvider>
  </QueryClientProvider>
);

export default App;
