import { lazy, Suspense, useEffect, useRef } from "react";
import { X } from "lucide-react";

const LoginPage = lazy(() => import("../pages/LoginPage"));

export default function LoginDialog({ onDismiss, onSuccess }: { onDismiss: () => void; onSuccess?: () => void }) {
  const dialog = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const element = dialog.current!;
    element.showModal();
    return () => element.close();
  }, []);

  return (
    <dialog
      ref={dialog}
      aria-labelledby="login-title"
      onCancel={onDismiss}
      className="m-auto max-h-[92dvh] w-[min(94vw,28rem)] rounded-3xl bg-surface text-text shadow-xl backdrop:bg-black/50"
    >
      <div className="flex items-center justify-between px-6 py-4">
        <h2 id="login-title" className="text-xl font-bold">Log in to continue</h2>
        <button type="button" aria-label="Close login" onClick={onDismiss} className="rounded-full p-2 hover:bg-surface-secondary">
          <X size={20} />
        </button>
      </div>
      <Suspense fallback={<p className="p-6">Loading…</p>}>
        <LoginPage modal onSuccess={onSuccess} />
      </Suspense>
    </dialog>
  );
}
