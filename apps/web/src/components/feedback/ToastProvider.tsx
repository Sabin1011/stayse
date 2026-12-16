import { useCallback, useEffect, useRef, useState, type ReactNode } from "react";
import { CircleAlert, CircleCheck, X } from "lucide-react";
import { ToastContext, type Notify, type ToastKind } from "./useToast";

interface Notice {
  id: number;
  kind: ToastKind;
  message: string;
}

function Toast({ notice, dismiss }: { notice: Notice; dismiss: (id: number) => void }) {
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const error = notice.kind === "error";
  const Icon = error ? CircleAlert : CircleCheck;

  useEffect(() => {
    if (hovered || focused) return;
    const timer = window.setTimeout(() => dismiss(notice.id), error ? 8000 : 5000);
    return () => window.clearTimeout(timer);
  }, [notice.id, error, hovered, focused, dismiss]);

  return (
    <div
      className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-border bg-surface p-3 text-text shadow-lg"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
    >
      <span className={`shrink-0 rounded-full p-2 ${error ? "bg-error/10 text-error" : "bg-success/10 text-success"}`}>
        <Icon size={20} aria-hidden />
      </span>
      <p role={error ? "alert" : "status"} className="min-w-0 flex-1 break-words text-sm font-medium leading-5">
        {notice.message}
      </p>
      <button
        type="button"
        aria-label="Dismiss notification"
        onClick={() => dismiss(notice.id)}
        className="rounded-full p-2 text-text-secondary hover:bg-surface-secondary hover:text-text"
      >
        <X size={18} aria-hidden />
      </button>
    </div>
  );
}

export default function ToastProvider({ children }: { children: ReactNode }) {
  const nextId = useRef(0);
  const [notice, setNotice] = useState<Notice | null>(null);
  const notify = useCallback<Notify>((kind, message) => {
    setNotice({ id: ++nextId.current, kind, message });
  }, []);
  const dismiss = useCallback((id: number) => {
    setNotice((current) => current?.id === id ? null : current);
  }, []);

  return (
    <ToastContext.Provider value={notify}>
      {children}
      <div className="pointer-events-none fixed inset-x-4 top-4 z-[2000] sm:left-auto sm:right-6 sm:top-6 sm:w-96">
        {notice && <Toast key={notice.id} notice={notice} dismiss={dismiss} />}
      </div>
    </ToastContext.Provider>
  );
}
