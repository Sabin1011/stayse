import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { MapPin } from "lucide-react";
import { searchDestinations, type DestinationSuggestion } from "../../../services/api/propertyApi";

interface DestinationAutocompleteProps {
  label: string;
  value: string;
  onChange: (value: string) => void;
  onSelect: (suggestion: DestinationSuggestion) => void;
  compact?: boolean;
}

export default function DestinationAutocomplete({
  label,
  value,
  onChange,
  onSelect,
  compact,
}: DestinationAutocompleteProps) {
  const inputId = useId();
  const listId = `${inputId}-options`;
  const input = useRef<HTMLInputElement>(null);
  const [open, setOpen] = useState(false);
  const [composing, setComposing] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);
  const [response, setResponse] = useState<{
    query: string;
    suggestions: DestinationSuggestion[];
    failed?: boolean;
  }>();
  const query = value.trim();
  const expanded = open && !composing && query.length >= 3;
  const current = response?.query === query ? response : undefined;
  const suggestions = current?.suggestions ?? [];

  useEffect(() => {
    if (!expanded) return;

    const controller = new AbortController();
    const timeout = window.setTimeout(async () => {
      try {
        const suggestions = await searchDestinations(query, controller.signal);
        if (!controller.signal.aborted) setResponse({ query, suggestions });
      } catch {
        if (!controller.signal.aborted) setResponse({ query, suggestions: [], failed: true });
      }
    }, 500);

    return () => {
      window.clearTimeout(timeout);
      controller.abort();
    };
  }, [expanded, query]);

  function close() {
    setOpen(false);
    setActiveIndex(-1);
  }

  function choose(suggestion: DestinationSuggestion) {
    onSelect(suggestion);
    close();
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.nativeEvent.isComposing) return;
    if (event.key === "Escape" && expanded) {
      event.preventDefault();
      close();
    } else if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      if (query.length < 3) return;
      event.preventDefault();
      setOpen(true);
      if (suggestions.length) {
        const direction = event.key === "ArrowDown" ? 1 : -1;
        setActiveIndex((index) => index === -1
          ? direction === 1 ? 0 : suggestions.length - 1
          : (index + direction + suggestions.length) % suggestions.length);
      }
    } else if (event.key === "Enter" && expanded && suggestions[activeIndex]) {
      event.preventDefault();
      choose(suggestions[activeIndex]);
    }
  }

  return (
    <div
      className="relative min-w-0"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) close();
      }}
    >
      <div className={compact
        ? "flex items-center gap-2 rounded-xl border border-border bg-surface-secondary px-3 py-2 focus-within:border-primary"
        : "flex min-w-0 items-center gap-3 rounded-2xl px-4 py-3 hover:bg-surface-secondary lg:rounded-full"}>
        <MapPin size={18} className="shrink-0 text-primary" aria-hidden="true" />
        <label htmlFor={inputId} className="min-w-0 flex-1">
          <span className="block text-[10px] font-bold uppercase tracking-wider text-text-secondary">{label}</span>
          <input
            id={inputId}
            ref={input}
            value={value}
            maxLength={200}
            onChange={(event) => {
              onChange(event.target.value);
              setOpen(true);
              setActiveIndex(-1);
            }}
            onFocus={() => setOpen(true)}
            onCompositionStart={() => setComposing(true)}
            onCompositionEnd={() => setComposing(false)}
            onKeyDown={handleKeyDown}
            role="combobox"
            aria-expanded={expanded}
            aria-autocomplete="list"
            aria-controls={expanded ? listId : undefined}
            aria-activedescendant={expanded && suggestions[activeIndex] ? `${listId}-${activeIndex}` : undefined}
            placeholder="Search destinations"
            autoComplete="off"
            className="w-full bg-transparent text-sm font-semibold text-text outline-none placeholder:font-normal placeholder:text-text-secondary"
          />
        </label>
        {value && (
          <button
            type="button"
            aria-label="Clear destination"
            className="text-xs font-semibold text-text-secondary hover:text-primary"
            onClick={() => {
              onChange("");
              setActiveIndex(-1);
              input.current?.focus();
            }}
          >
            Clear
          </button>
        )}
      </div>

      {expanded && (
        <div className="absolute left-0 top-full z-[100] mt-2 max-h-72 w-full sm:min-w-72 overflow-y-auto rounded-xl border border-border bg-surface p-2 shadow-xl">
          <ul id={listId} role="listbox" aria-label="Destination suggestions">
            {suggestions.map((suggestion, index) => (
              <li
                key={suggestion.id}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={index === activeIndex}
                className="cursor-pointer rounded-lg px-3 py-2 text-sm text-text hover:bg-surface-secondary aria-selected:bg-surface-secondary"
                onPointerDown={(event) => event.preventDefault()}
                onClick={() => choose(suggestion)}
              >
                {suggestion.label}
              </li>
            ))}
          </ul>
          {suggestions.length > 0 && (
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noreferrer"
              className="block px-3 pt-2 text-xs text-text-secondary underline"
            >
              © OpenStreetMap contributors
            </a>
          )}
          {!suggestions.length && (
            <p role="status" className="px-3 py-2 text-sm text-text-secondary">
              {!current ? "Searching destinations…" : current.failed
                ? "Suggestions are unavailable. You can still search by name."
                : "No suggestions found. You can still search by name."}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
