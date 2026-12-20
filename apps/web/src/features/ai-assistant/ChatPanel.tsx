import Markdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { useChat } from "@ai-sdk/react";
import { isAxiosError } from "axios";
import { ArrowUp, ArrowUpRight, Compass, LoaderCircle, RotateCw } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { assistantTransport, type AssistantMessage } from "../../services/api/assistantApi";
import { QuoteCard, StayResults } from "./StayCards";

const markdownPlugins = [remarkGfm];
const markdownComponents: Components = {
  table: ({ children }) => (
    <div className="max-w-full overflow-x-auto rounded-xl border border-border"
      role="region" aria-label="Comparison table" tabIndex={0}>
      <table className="w-full text-left text-sm [overflow-wrap:normal] [&_td]:min-w-24 [&_td]:border-t [&_td]:border-border [&_td]:p-2 [&_td]:align-top [&_th]:bg-surface-secondary [&_th]:p-2">
        {children}
      </table>
    </div>
  ),
};

const ideas = [
  "Find a quiet stay in Munnar",
  "Show me villas with a pool for four",
  "Find stays under ₹5,000 a night",
];

export default function ChatPanel({ close }: { close: () => void }) {
  const { messages, status, error, sendMessage, regenerate, stop } = useChat<AssistantMessage>({
    transport: assistantTransport,
  });
  const [draft, setDraft] = useState("");
  const history = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  const input = useRef<HTMLInputElement>(null);
  const busy = status === "submitted" || status === "streaming";

  useEffect(() => () => { void stop(); }, [stop]);

  useEffect(() => {
    const log = history.current;
    if (log && follow.current) log.scrollTop = log.scrollHeight;
  }, [messages, status]);

  function send(value: string) {
    const text = value.trim();
    if (!text || busy) return;
    follow.current = true;
    setDraft("");
    input.current?.focus();
    void sendMessage({ text });
  }

  return (
    <>
      <div ref={history} role="log" aria-label="Stayse conversation"
        className="min-h-0 flex-1 space-y-4 overflow-y-auto overscroll-contain p-4 text-sm leading-relaxed [overflow-wrap:anywhere]"
        onScroll={event => {
          const log = event.currentTarget;
          follow.current = log.scrollHeight - log.clientHeight - log.scrollTop < 64;
        }}>
        {!messages.length && (
          <div className="px-1 pt-6">
            <Compass className="mb-4 text-primary" size={34} strokeWidth={1.6} />
            <h3 className="text-2xl font-bold tracking-tight">Where to next?</h3>
            <p className="mt-2 mb-6 text-text-secondary">Tell me where you’re going, who’s coming and what you’d like to spend. I can find stays and check prices for your dates.</p>
            <div className="space-y-2">
              {ideas.map(idea => (
                <button type="button" key={idea} onClick={() => send(idea)}
                  className="flex w-full items-center justify-between gap-2 rounded-2xl border border-border bg-surface p-3 text-left hover:border-primary">
                  {idea}<ArrowUpRight className="shrink-0 text-primary" size={16} />
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map(message => (
          <div key={message.id} className="space-y-2">
            {message.parts.map((part, i) => {
              if (part.type === "data-properties") return <StayResults key={i} stays={part.data} close={close} />;
              if (part.type === "data-quote") return <QuoteCard key={i} quote={part.data} close={close} />;
              if (part.type !== "text" || !part.text) return null;
              if (message.role === "user") {
                return <p key={i} className="ml-auto w-fit max-w-[90%] rounded-2xl rounded-br-sm bg-primary px-4 py-2.5 whitespace-pre-wrap text-on-primary">{part.text}</p>;
              }
              return (
                <div key={i} className="space-y-2 rounded-2xl rounded-bl-sm border border-border bg-surface px-4 py-3 [&_ol]:list-decimal [&_ol]:pl-5 [&_ul]:list-disc [&_ul]:pl-5">
                  <Markdown skipHtml unwrapDisallowed
                    remarkPlugins={markdownPlugins} components={markdownComponents}
                    allowedElements={["p", "strong", "em", "br", "ol", "ul", "li", "code", "del",
                      "table", "thead", "tbody", "tr", "th", "td"]}>
                    {part.text}
                  </Markdown>
                </div>
              );
            })}
          </div>
        ))}
        {busy && <p role="status" className="flex items-center gap-2 text-text-secondary"><LoaderCircle size={16} className="animate-spin" /> Working on your request…</p>}
        {error && (
          <div role="alert" className="rounded-xl bg-surface p-3">
            <p>{isAxiosError(error) && error.response?.status === 429
              ? "Too many requests. Please wait a minute before retrying."
              : "I couldn’t finish that reply. Please try again."}</p>
            <button type="button" className="mt-2 flex items-center gap-1 font-semibold text-primary"
              onClick={() => { follow.current = true; void regenerate(); }}>
              <RotateCw size={15} /> Retry
            </button>
          </div>
        )}
      </div>
      <footer className="shrink-0 border-t border-border bg-surface p-4 pb-[calc(0.875rem+env(safe-area-inset-bottom))]">
        <form className="flex items-center gap-2 rounded-2xl border border-border p-2 pl-4 focus-within:border-primary"
          onSubmit={event => { event.preventDefault(); send(draft); }}>
          <input ref={input} aria-label="Message Stayse" placeholder="Ask about a stay…" maxLength={2000}
            className="min-w-0 flex-1 bg-transparent outline-none" value={draft}
            onChange={event => setDraft(event.target.value)} />
          <button type="submit" aria-label="Send message" disabled={busy || !draft.trim()}
            className="grid size-10 place-items-center rounded-xl bg-primary text-on-primary hover:bg-primary-hover disabled:opacity-40">
            <ArrowUp size={20} />
          </button>
        </form>
        <p className="mt-2 text-center text-xs text-text-secondary">Check details before booking. Chat won’t reserve a stay.</p>
      </footer>
    </>
  );
}
