
import { useState } from "react";
import { Heart, MapPin } from "lucide-react";
import type { PropertyRecord } from "../../../features/host/types/property.types";

interface PropertyCardProps {
  property: PropertyRecord;
}

export default function PropertyCard({ property }: PropertyCardProps) {
  const [saved, setSaved] = useState(false);

  const data = property.props;

  const image = data.images?.[0]?.imageUrl;

  const location = [
    data.location.city,
    data.location.state,
  ]
    .filter(Boolean)
    .join(", ");

  const currency = data.pricing.currency || "INR";

  return (
    <article className="group min-w-0">
      <div className="relative aspect-[1.12/1] overflow-hidden rounded-2xl bg-slate-100">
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

        <button
          type="button"
          aria-label={saved ? "Remove from saved stays" : "Save stay"}
          aria-pressed={saved}
          onClick={() => setSaved((value) => !value)}
          className="absolute right-3 top-3 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-slate-700 shadow-sm backdrop-blur transition hover:scale-105 hover:text-rose-600"
        >
          <Heart
            size={18}
            fill={saved ? "currentColor" : "none"}
            className={saved ? "text-rose-600" : ""}
          />
        </button>
      </div>

      <div className="pt-3">
        <div className="flex items-start justify-between gap-3">
          <h3 className="line-clamp-1 text-[14px] font-bold text-text">
            {data.basicDetails.title}
          </h3>
        </div>

        <p className="mt-1 flex items-center gap-1 text-sm text-text-secondary">
          <MapPin size={14} />
          {location || "Location unavailable"}
        </p>

        <p className="mt-1 text-xs text-text-secondary">
          {data.basicDetails.propertyType}
          {" · "}
          {data.basicDetails.guestCapacity} guests
        </p>

        <p className="mt-2 text-sm text-text">
          <strong className="font-extrabold">
            {new Intl.NumberFormat("en-IN", {
              style: "currency",
              currency,
              maximumFractionDigits: 0,
            }).format(data.pricing.pricePerNight)}
          </strong>
          <span className="text-text-secondary"> / night</span>
        </p>
      </div>
    </article>
  );
}
