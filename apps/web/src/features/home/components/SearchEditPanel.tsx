
import { useState, type FormEvent } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Search,
  CalendarDays,
  Users,
  ChevronDown,
  ChevronUp,
  Minus,
  Plus,
} from "lucide-react";
import type { DestinationSuggestion } from "../../../services/api/propertyApi";
import { setDestinationSearchParams } from "../destinationSearchParams";
import DestinationAutocomplete from "./DestinationAutocomplete";

export default function SearchEditPanel({ onClear }: { onClear: () => void }) {
  const [searchParams, setSearchParams] = useSearchParams();

  const [isEditing, setIsEditing] = useState(false);

  const [destination, setDestination] = useState(
    searchParams.get("destination") || ""
  );
  const [selectedDestination, setSelectedDestination] = useState<DestinationSuggestion | null>(null);
  const [checkIn, setCheckIn] = useState(
    searchParams.get("checkIn") || ""
  );
  const [checkOut, setCheckOut] = useState(
    searchParams.get("checkOut") || ""
  );
  const [adults, setAdults] = useState(
    Number(searchParams.get("adults") || 0)
  );
  const [children, setChildren] = useState(
    Number(searchParams.get("children") || 0)
  );
  const [error, setError] = useState("");

  // Map searches change the URL without changing the editable trip fields.
  const trip = JSON.stringify([
    searchParams.get("destination"),
    searchParams.get("placeName"),
    searchParams.get("placeBounds"),
    searchParams.get("countryCode"),
    searchParams.get("checkIn"),
    searchParams.get("checkOut"),
    searchParams.get("adults"),
    searchParams.get("children"),
  ]);
  const [previousTrip, setPreviousTrip] = useState(trip);
  if (previousTrip !== trip) {
    setPreviousTrip(trip);
    setDestination(searchParams.get("destination") || "");
    setSelectedDestination(null);
    setCheckIn(searchParams.get("checkIn") || "");
    setCheckOut(searchParams.get("checkOut") || "");
    setAdults(Number(searchParams.get("adults") || 0));
    setChildren(Number(searchParams.get("children") || 0));
  }

  const today = (() => {
    const date = new Date();
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, "0");
    const day = String(date.getDate()).padStart(2, "0");
    return `${year}-${month}-${day}`;
  })();

  const totalGuests = adults + children;

  const formatDate = (value: string) => {
    if (!value) return "Select date";

    return new Date(`${value}T00:00:00`).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");

    if (Boolean(checkIn) !== Boolean(checkOut)) {
      setError("Please select both dates.");
      return;
    }

    if (checkIn && checkIn < today) {
      setError("Check-in date cannot be in the past.");
      return;
    }

    if (checkIn && checkOut <= checkIn) {
      setError("Check-out must be after check-in.");
      return;
    }

    if (totalGuests > 16 || (children > 0 && adults === 0)) {
      setError("Choose up to 16 guests, including at least one adult when adding children.");
      return;
    }

    const updatedParams = new URLSearchParams(searchParams);
    updatedParams.delete("page");

    setDestinationSearchParams(updatedParams, destination.trim(), selectedDestination);
    for (const [key, value] of Object.entries({
      checkIn, checkOut, adults: adults || "", children: children || "",
    })) {
      if (value) updatedParams.set(key, String(value));
      else updatedParams.delete(key);
    }

    setSearchParams(updatedParams);
    setIsEditing(false);
  };

  const activeDestination = searchParams.get("destination");
  const activeCheckIn = searchParams.get("checkIn");
  const activeCheckOut = searchParams.get("checkOut");
  const activeGuests = Number(searchParams.get("adults") || 0) + Number(searchParams.get("children") || 0);

  return (
    <section aria-label="Search stays">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-0">
          <h1 className="text-2xl font-extrabold text-text sm:text-3xl">
            {activeDestination ? `Stays in ${activeDestination}` : "All stays"}
          </h1>
          {(activeCheckIn && activeCheckOut || activeGuests > 0) && (
            <p className="mt-1 text-sm text-text-secondary">
              {[
                activeCheckIn && activeCheckOut && `${formatDate(activeCheckIn)} – ${formatDate(activeCheckOut)}`,
                activeGuests > 0 && `${activeGuests} ${activeGuests === 1 ? "guest" : "guests"}`,
              ].filter(Boolean).join(" · ")}
            </p>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {(activeDestination || activeCheckIn || activeGuests > 0) && (
            <button
              type="button"
              onClick={() => {
                setSearchParams({});
                onClear();
                setIsEditing(false);
                setError("");
              }}
              className="text-sm font-semibold text-text-secondary underline underline-offset-4 hover:text-primary"
            >
              Clear search
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setError("");
              setIsEditing((value) => !value);
            }}
            aria-expanded={isEditing}
            className="inline-flex items-center gap-2 rounded-full border border-border bg-surface px-5 py-3 text-sm font-bold text-text shadow-sm hover:border-primary"
          >
            <Search size={16} className="text-primary" />
            {activeDestination || activeCheckIn || activeGuests > 0 ? "Edit search" : "Search stays"}
            {isEditing ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
          </button>
        </div>
      </div>

      {/* Expandable search form */}
      {isEditing && (
        <form
          onSubmit={handleSubmit}
          className="mt-5 rounded-2xl border border-border bg-surface p-4 sm:p-5"
        >
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            <DestinationAutocomplete
              compact
              label="Destination"
              value={destination}
              onChange={(value) => {
                setDestination(value);
                setSelectedDestination(null);
                setError("");
              }}
              onSelect={(suggestion) => {
                setDestination(suggestion.label);
                setSelectedDestination(suggestion);
                setError("");
              }}
            />

            {/* Check-in */}
            <label className="block">
              <span className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
                <CalendarDays size={15} className="text-primary" />
                Check-in
              </span>

              <input
                type="date"
                value={checkIn}
                min={today}
                onChange={(event) => {
                  const value = event.target.value;
                  setCheckIn(value);

                  if (checkOut && value >= checkOut) {
                    setCheckOut("");
                  }
                }}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-800 outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </label>

            {/* Check-out */}
            <label className="block">
              <span className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
                <CalendarDays size={15} className="text-primary" />
                Check-out
              </span>

              <input
                type="date"
                value={checkOut}
                min={
                  checkIn
                    ? new Date(
                        new Date(`${checkIn}T00:00:00`).getTime() +
                          86400000
                      )
                        .toISOString()
                        .split("T")[0]
                    : today
                }
                onChange={(event) => setCheckOut(event.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-3 text-sm text-slate-800 outline-none focus:border-primary dark:border-slate-700 dark:bg-slate-800 dark:text-white"
              />
            </label>

            {/* Adults */}
            <div>
              <span className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
                <Users size={15} className="text-primary" />
                Adults
              </span>

              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
                <button
                  type="button"
                  disabled={adults <= (children > 0 ? 1 : 0)}
                  onClick={() => setAdults((value) => Math.max(children > 0 ? 1 : 0, value - 1))}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-300 text-slate-700 disabled:opacity-30 dark:border-slate-600 dark:text-white"
                  aria-label="Remove adult"
                >
                  <Minus size={14} />
                </button>

                <span className="text-sm font-bold text-slate-800 dark:text-white">
                  {adults}
                </span>

                <button
                  type="button"
                  disabled={totalGuests >= 16}
                  onClick={() => setAdults((value) => value + 1)}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-300 text-slate-700 disabled:opacity-30 dark:border-slate-600 dark:text-white"
                  aria-label="Add adult"
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>

            {/* Children */}
            <div>
              <span className="mb-2 flex items-center gap-2 text-xs font-bold text-slate-600 dark:text-slate-300">
                <Users size={15} className="text-primary" />
                Children
              </span>

              <div className="flex items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 dark:border-slate-700 dark:bg-slate-800">
                <button
                  type="button"
                  disabled={children <= 0}
                  onClick={() =>
                    setChildren((value) => Math.max(0, value - 1))
                  }
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-300 text-slate-700 disabled:opacity-30 dark:border-slate-600 dark:text-white"
                  aria-label="Remove child"
                >
                  <Minus size={14} />
                </button>

                <span className="text-sm font-bold text-slate-800 dark:text-white">
                  {children}
                </span>

                <button
                  type="button"
                  disabled={totalGuests >= 16}
                  onClick={() => {
                    if (adults === 0) setAdults(1);
                    setChildren((value) => value + 1);
                  }}
                  className="flex h-8 w-8 items-center justify-center rounded-full border border-slate-300 text-slate-700 disabled:opacity-30 dark:border-slate-600 dark:text-white"
                  aria-label="Add child"
                >
                  <Plus size={14} />
                </button>
              </div>
            </div>
          </div>

          {error && (
            <p role="alert" className="mt-4 text-sm font-medium text-rose-600">
              {error}
            </p>
          )}

          <div className="mt-5 flex flex-col-reverse justify-end gap-3 sm:flex-row">
            <button
              type="button"
              onClick={() => {
                setDestination(searchParams.get("destination") || "");
                setSelectedDestination(null);
                setCheckIn(searchParams.get("checkIn") || "");
                setCheckOut(searchParams.get("checkOut") || "");
                setAdults(Number(searchParams.get("adults") || 0));
                setChildren(Number(searchParams.get("children") || 0));
                setError("");
                setIsEditing(false);
              }}
              className="rounded-xl border border-slate-200 px-5 py-3 text-sm font-bold text-slate-600 transition hover:bg-slate-50 dark:border-slate-700 dark:text-slate-300 dark:hover:bg-slate-800"
            >
              Cancel
            </button>

            <button
              type="submit"
              className="flex items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-sm font-bold text-on-primary transition hover:bg-primary-hover"
            >
              <Search size={16} />
              Search stays
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
