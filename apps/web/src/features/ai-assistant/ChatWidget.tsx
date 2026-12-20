import { lazy, Suspense, useRef, useState } from "react";
import { Sparkles, X } from "lucide-react";

const ChatPanel = lazy(() => import("./ChatPanel"));

export default function ChatWidget() {
  const dialog = useRef<HTMLDialogElement>(null);
  const [opened, setOpened] = useState(false);
  const close = () => dialog.current?.close();

  return (
    <>
      <button type="button" aria-haspopup="dialog" onClick={() => {
        setOpened(true);
        dialog.current?.showModal();
      }}
        className="fixed right-4 bottom-[calc(1rem+env(safe-area-inset-bottom))] z-30 flex items-center gap-2 rounded-full bg-primary px-5 py-3 font-semibold text-on-primary shadow-lg transition hover:bg-primary-hover sm:right-6 sm:bottom-6">
        <Sparkles size={19} /> Ask Stayse
      </button>
      <dialog ref={dialog} aria-labelledby="assistant-title"
        className="fixed inset-auto right-0 bottom-0 m-0 h-dvh max-h-none w-full max-w-none flex-col overflow-hidden bg-background text-text shadow-2xl backdrop:bg-black/20 open:flex sm:right-6 sm:bottom-6 sm:h-[min(700px,calc(100dvh-3rem))] sm:w-[420px] sm:rounded-3xl"
        onClick={event => {
          if (event.target === event.currentTarget) close();
        }}>
        <header className="flex shrink-0 items-center gap-3 border-b border-border bg-surface px-5 py-4">
          <span className="grid size-10 place-items-center rounded-2xl bg-primary text-on-primary"><Sparkles size={21} /></span>
          <div className="flex-1">
            <h2 id="assistant-title" className="font-bold">Stayse AI</h2>
            <p className="text-xs text-text-secondary">Your stay planner</p>
          </div>
          <button type="button" aria-label="Close chat" className="rounded-full p-2 hover:bg-surface-secondary" onClick={close}><X size={20} /></button>
        </header>
        {opened && <Suspense fallback={<p className="p-5" role="status">Opening chat…</p>}><ChatPanel close={close} /></Suspense>}
      </dialog>
    </>
  );
}
