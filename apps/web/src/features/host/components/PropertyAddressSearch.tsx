import { useState } from "react";
import { isAxiosError } from "axios";

import Button from "../../../components/ui/Button";
import Input from "../../../components/ui/Input";
import { searchPropertyLocations } from "../../../services/api/propertyApi";
import type { PropertyLocationResult } from "../types/property.types";

export default function PropertyAddressSearch({
  onSelect,
  disabled,
}: {
  onSelect: (result: PropertyLocationResult) => void;
  disabled: boolean;
}) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<PropertyLocationResult[]>([]);
  const [status, setStatus] = useState("");
  const [searching, setSearching] = useState(false);

  async function search() {
    if (disabled || searching || query.trim().length < 3) return;
    setSearching(true);
    setResults([]);
    setStatus("");
    try {
      const matches = await searchPropertyLocations(query.trim());
      setResults(matches);
      if (!matches.length) setStatus("No places found. Try a nearby street or locality.");
    } catch (error) {
      setStatus(
        isAxiosError<{ message?: string }>(error)
          ? error.response?.data?.message ?? "Address search failed. Try again."
          : "Address search failed. Try again.",
      );
    } finally {
      setSearching(false);
    }
  }

  return (
    <div className="mb-6 space-y-2">
      <label htmlFor="property-address-search" className="text-sm font-semibold">
        Find a place or address
      </label>
      <div className="flex gap-2">
        <Input
          id="property-address-search"
          value={query}
          maxLength={200}
          disabled={disabled || searching}
          onChange={(event) => {
            setQuery(event.target.value);
            setResults([]);
            setStatus("");
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.nativeEvent.isComposing) {
              event.preventDefault();
              void search();
            }
          }}
        />
        <Button
          type="button"
          variant="outline"
          onClick={() => void search()}
          disabled={disabled || searching || query.trim().length < 3}
          isLoading={searching}
        >
          Search
        </Button>
      </div>
      <p role="status" className="text-sm text-text-secondary">{status}</p>
      {results.length > 0 && (
        <ul aria-label="Address search results" className="divide-y rounded-xl border">
          {results.map((result) => (
            <li key={result.id}>
              <button
                type="button"
                disabled={disabled}
                className="w-full px-4 py-3 text-left text-sm hover:bg-primary/10"
                onClick={() => {
                  onSelect(result);
                  setQuery("");
                  setResults([]);
                }}
              >
                {result.label}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
