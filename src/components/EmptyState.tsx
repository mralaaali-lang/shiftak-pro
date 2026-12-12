import React from "react";

interface EmptyStateProps {
  icon?: string;
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void };
  dir?: "rtl" | "ltr";
}

const EmptyState: React.FC<EmptyStateProps> = ({ icon = "inbox", title, description, action, dir = "rtl" }) => {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-6 text-center" style={{ direction: dir }}>
      <span className="material-symbols-outlined text-5xl text-gray-300 mb-4">{icon}</span>
      <h3 className="text-base font-bold text-gray-500 mb-1">{title}</h3>
      {description && <p className="text-sm text-gray-400 max-w-xs">{description}</p>}
      {action && (
        <button
          onClick={action.onClick}
          className="mt-4 px-5 py-2.5 bg-blue-600 text-white rounded-xl text-sm font-bold hover:bg-blue-700 transition-all cursor-pointer"
        >
          {action.label}
        </button>
      )}
    </div>
  );
};

export default EmptyState;
