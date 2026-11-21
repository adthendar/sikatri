"use client";

import React, { createContext, useContext, useState, useCallback, useRef } from "react";
import { CheckCircle2, AlertTriangle, Info, XCircle } from "lucide-react";

export type ToastVariant = "success" | "info" | "warning" | "error";

interface ToastMessage {
  id: number;
  text: string;
  variant: ToastVariant;
}

interface ToastContextValue {
  showToast: (text: string, variant?: ToastVariant) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: React.ReactNode }) {
  const [toast, setToast] = useState<ToastMessage | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((text: string, variant: ToastVariant = "info") => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
    }
    setToast({ id: Date.now(), text, variant });
    // Sesuai FSD 8.2: tampil di atas bottom nav selama 2.5 detik
    timerRef.current = setTimeout(() => {
      setToast(null);
    }, 2500);
  }, []);

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      {toast && <ToastBanner key={toast.id} text={toast.text} variant={toast.variant} />}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) {
    throw new Error("useToast harus dipakai di dalam ToastProvider");
  }
  return ctx;
}

export function ToastBanner({
  text,
  variant = "info",
}: {
  text: string;
  variant?: ToastVariant;
}) {
  const styleMap: Record<ToastVariant, string> = {
    success: "bg-sukses text-white",
    info: "bg-teks text-white",
    warning: "bg-peringatan text-white",
    error: "bg-bahaya text-white",
  };

  const IconMap: Record<ToastVariant, React.ReactNode> = {
    success: <CheckCircle2 className="h-5 w-5 shrink-0" />,
    info: <Info className="h-5 w-5 shrink-0" />,
    warning: <AlertTriangle className="h-5 w-5 shrink-0" />,
    error: <XCircle className="h-5 w-5 shrink-0" />,
  };

  return (
    <div
      role="status"
      aria-live="polite"
      className="pointer-events-none fixed bottom-20 left-0 right-0 z-50 flex justify-center px-4"
    >
      <div
        className={[
          "flex max-w-sm items-center gap-2.5 rounded-[14px] px-4 py-3 text-sm font-medium shadow-lg",
          styleMap[variant],
        ].join(" ")}
      >
        {IconMap[variant]}
        <span>{text}</span>
      </div>
    </div>
  );
}
