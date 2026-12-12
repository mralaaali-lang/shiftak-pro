import type { FC } from "react";

const LoadingFallback: FC = () => (
  <div className="min-h-screen flex items-center justify-center bg-background">
    <div className="flex flex-col items-center gap-md">
      <div className="w-12 h-12 rounded-full border-4 border-primary border-t-transparent animate-spin" />
      <p className="text-body-md text-outline font-cairo">جار التحميل...</p>
    </div>
  </div>
);

export default LoadingFallback;
