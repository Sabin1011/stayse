import { useFavorites } from "../features/favorites/useFavorites";
import { removeFavorite, saveFavorite } from "../services/api/favoritesApi";
import { useLoginPrompt } from "../features/auth/hooks/useLoginPrompt";

import { useState } from "react";
import {
  Heart,
  MapPin,
  Users,
  BedDouble,
  Bath,
} from "lucide-react";
import { Link } from "react-router-dom";
import type { PropertyRecord } from "../features/host/types/property.types";

interface PropertyCardProps {
  property: PropertyRecord;
  variant?: "default" | "listing";
}

export default function PropertyCard({ property, variant = "default" }: PropertyCardProps) {
  const requestLogin = useLoginPrompt();
  const listing = variant === "listing";
  const favorites = useFavorites();
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const id = property.props.id;
  const saved = favorites.properties.some(({ props }) => props.id === id);

  async function handleHeart() {
    if (!id || busy) return;
    setBusy(true);
    setFailed(false);
    try {
      if (saved) {
        await removeFavorite(id);
      } else {
        await saveFavorite(id);
      }
      favorites.update(property, !saved);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  }

  const data = property.props;
  const image = data.images?.[0]?.imageUrl;

  const location = [
    data.location.city,
    data.location.state,
  ].filter(Boolean).join(", ");

  const currency = data.pricing.currency || "INR";
  const detailsUrl = `/stays/${data.id}`;

  return (
    <article className={listing
      ? "group relative min-w-0"
      : "group relative overflow-hidden rounded-2xl border border-border/80 bg-surface shadow-[0_4px_24px_-12px_rgba(15,23,42,0.12)] transition duration-300 hover:-translate-y-1 hover:shadow-xl"}>

      <Link
        to={detailsUrl}
        className="block"
        aria-label={`View ${data.basicDetails.title}`}
      >
        <div className={`relative overflow-hidden bg-surface-secondary ${listing ? "aspect-[4/3] rounded-2xl" : "aspect-[1.12/1]"}`}>
          {image ? (
            <img
              src={image}
              alt={data.basicDetails.title}
              loading="lazy"
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
          ) : (
            <div className="flex h-full items-center justify-center text-sm text-text-secondary">
              No image available
            </div>
          )}

          <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1.5 text-[11px] font-bold text-slate-800 shadow-sm">
            {data.basicDetails.propertyType}
          </span>
        </div>

        <div className={listing ? "pt-3" : "p-5"}>
          <h3 className={`line-clamp-1 font-bold text-text group-hover:text-primary ${listing ? "text-base" : "text-sm"}`}>
            {data.basicDetails.title}
          </h3>

          <p className="mt-1 flex items-center gap-1.5 text-sm text-text-secondary">
            <MapPin size={15} />
            {location || "Location unavailable"}
          </p>

          <div className={`flex flex-wrap items-center gap-x-3 gap-y-2 text-xs text-text-secondary ${listing ? "mt-2" : "mt-4"}`}>
            <span className="flex items-center gap-1.5">
              <Users size={15} />
              {data.basicDetails.guestCapacity} guests
            </span>

            <span className="flex items-center gap-1.5">
              <BedDouble size={15} />
              {data.basicDetails.bedrooms} bedrooms
            </span>

            <span className="flex items-center gap-1.5">
              <Bath size={15} />
              {data.basicDetails.bathrooms} bathrooms
            </span>
          </div>

          {!listing && <div className="my-4 border-t border-border/70" />}

          <div className={listing ? "mt-2" : "flex items-center justify-between gap-3"}>
            {!listing && <p className="text-xs text-text-secondary">Price per night</p>}

            <p className={listing ? "font-bold text-text" : "text-lg font-extrabold text-text"}>
              {new Intl.NumberFormat("en-IN", {
                style: "currency",
                currency,
                maximumFractionDigits: 0,
              }).format(data.pricing.pricePerNight)}
              <span className="text-xs font-normal text-text-secondary">
                {" "}/ night
              </span>
            </p>
          </div>
        </div>
      </Link>

      <button
        type="button"
        disabled={busy || !id}
        aria-label={saved ? "Remove from favorites" : "Save to favorites"}
        aria-pressed={saved}
        onClick={() => requestLogin(handleHeart)}
        className="absolute right-3 top-3 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-sm backdrop-blur transition hover:scale-105 hover:text-rose-600"
      >
        <Heart
          size={18}
          fill={saved ? "currentColor" : "none"}
          className={saved ? "text-rose-600" : ""}
        />
      </button>
      {failed && (
        <p role="alert" className="px-4 pb-4 text-sm text-error">
          Couldn't update favorites. Please try again.
        </p>
      )}
    </article>
  );
}
