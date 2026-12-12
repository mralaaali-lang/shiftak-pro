import React from "react";
import { createContext, useContext } from "react";
import { useToast, type Toast } from "../hooks/useToast";
import ToastContainer from "../components/ToastContainer";
import { useUI } from "./UIContext";

interface ToastContextValue {
  toasts: Toast[];
  addToast: (message: string, type?: Toast["type"], duration?: number) => void;
  removeToast: (id: string) => void;
}

const ToastContext = createContext<ToastContextValue>({
  toasts: [],
  addToast: () => {},
  removeToast: () => {},
});

export const ToastProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { toasts, addToast, removeToast } = useToast();
  const { dir } = useUI();

  return (
    <ToastContext.Provider value={{ toasts, addToast, removeToast }}>
      {children}
      <ToastContainer toasts={toasts} onRemove={removeToast} dir={dir} />
    </ToastContext.Provider>
  );
};

export const useToastContext = () => useContext(ToastContext);
