import { useEffect, useRef, useState } from "react";
import { LngLat, LngLatBounds, Map, Marker, NavigationControl, Popup } from "maplibre-gl";
import { propertyMapStyle } from "./propertyMap";

interface PublishedPropertyPin {
  coordinates: [number, number];
  stay?: { title: string; place: string; pricePerNight: number; currency: string };
}

interface PublishedPropertiesMapProps {
  pins?: PublishedPropertyPin[];
  initialBounds?: string | null;
  heightClassName?: string;
  onSearchArea?: (bounds: string) => void;
}

export default function PublishedPropertiesMap({
  pins,
  initialBounds,
  heightClassName = "h-72",
  onSearchArea,
}: PublishedPropertiesMapProps) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<Map | null>(null);
  const initialViewSet = useRef(false);
  const savedBounds = useRef(initialBounds);
  const [unavailable, setUnavailable] = useState(false);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (!container.current) return;

    let instance: Map;
    try {
      instance = new Map({
        container: container.current,
        style: propertyMapStyle,
        center: [79, 22],
        zoom: 4,
        scrollZoom: false,
      });
    } catch {
      const frame = requestAnimationFrame(() => setUnavailable(true));
      return () => cancelAnimationFrame(frame);
    }

    map.current = instance;
    instance.addControl(new NavigationControl({ showCompass: false }), "top-right");
    if (savedBounds.current) {
      const parts = savedBounds.current.split(",");
      const [west, south, east, north] = parts.map(Number);
      if (
        parts.length === 4 && parts.every((part) => part.trim()) &&
        Math.abs(west) <= 180 && Math.abs(east) <= 180 &&
        Math.abs(south) <= 90 && Math.abs(north) <= 90 &&
        west !== east && south < north
      ) {
        instance.fitBounds(
          [west, south, east < west ? east + 360 : east, north],
          { duration: 0 },
        );
        initialViewSet.current = true;
      }
    }
    instance.on("load", () => setReady(true));
    instance.on("error", () => {
      if (!instance.getStyle()?.layers?.length) setUnavailable(true);
    });

    return () => {
      map.current = null;
      initialViewSet.current = false;
      instance.remove();
    };
  }, []);

  useEffect(() => {
    const instance = map.current;
    if (!instance || !pins) return;

    if (!initialViewSet.current) {
      initialViewSet.current = true;
      if (pins.length) {
        const bounds = new LngLatBounds();
        for (const pin of pins) bounds.extend(pin.coordinates);
        instance.fitBounds(bounds, { padding: 45, maxZoom: 14, duration: 0 });
      }
    }

    let activePopup: Popup | undefined;
    const markers = pins.map(({ coordinates, stay }) => {
      if (!stay) {
        return new Marker().setLngLat(coordinates).addTo(instance);
      }

      const pin = document.createElement("button");
      pin.type = "button";
      pin.setAttribute("aria-label", `Show details for ${stay.title}`);
      pin.setAttribute("aria-expanded", "false");
      pin.className = "grid size-8 place-items-center rounded-full border-2 border-white bg-primary shadow-lg hover:z-10 focus-visible:z-10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary";
      const dot = document.createElement("span");
      dot.className = "size-2.5 rounded-full bg-on-primary";
      pin.append(dot);

      const marker = new Marker({ element: pin, subpixelPositioning: true })
        .setLngLat(coordinates)
        .addTo(instance);
      pin.addEventListener("click", (event) => {
        event.stopPropagation();
        const wasOpen = pin.getAttribute("aria-expanded") === "true";
        activePopup?.remove();
        if (wasOpen) return;

        const popup = new Popup({ offset: 18, maxWidth: "min(240px, 75vw)", className: "stay-popup" })
          .setLngLat(marker.getLngLat())
          .setDOMContent(staySummary(stay));
        popup.on("close", () => {
          pin.setAttribute("aria-expanded", "false");
          activePopup = undefined;
        });
        pin.setAttribute("aria-expanded", "true");
        activePopup = popup.addTo(instance);
      });
      return marker;
    });

    return () => {
      activePopup?.remove();
      markers.forEach((marker) => marker.remove());
    };
  }, [pins]);

  function searchArea() {
    const bounds = map.current?.getBounds();
    if (!bounds) return;

    const { lng: west, lat: south } = bounds.getSouthWest();
    const { lng: east, lat: north } = bounds.getNorthEast();
    const longitude = east - west >= 360
      ? [-180, 180]
      : [new LngLat(west, 0).wrap().lng, new LngLat(east, 0).wrap().lng];
    onSearchArea?.([longitude[0], Math.max(-90, south), longitude[1], Math.min(90, north)].join(","));
  }

  return (
    <div className="relative">
      <div
        ref={container}
        hidden={unavailable}
        className={`${heightClassName} overflow-hidden rounded-xl`}
        aria-label={onSearchArea ? "Search results map" : "Property location map"}
      />
      {unavailable && <p role="status">The map is currently unavailable.</p>}
      {onSearchArea && ready && !unavailable && (
        <button
          type="button"
          onClick={searchArea}
          className="absolute left-3 top-3 z-[1] rounded-xl bg-white px-4 py-2 text-sm font-bold text-slate-900 shadow"
        >
          Search this area
        </button>
      )}
    </div>
  );
}

function staySummary(stay: NonNullable<PublishedPropertyPin["stay"]>) {
  const summary = document.createElement("div");
  summary.className = "space-y-1 px-1 pr-5 text-sm text-gray-900 [overflow-wrap:anywhere]";
  const title = document.createElement("strong");
  title.textContent = stay.title;
  const place = document.createElement("p");
  place.className = "text-xs text-gray-600";
  place.textContent = stay.place;
  const price = document.createElement("p");
  price.className = "font-semibold";
  const amount = new Intl.NumberFormat("en-IN", {
    style: "currency", currency: stay.currency, minimumFractionDigits: 0,
  }).format(stay.pricePerNight);
  price.textContent = `${amount} / night`;
  summary.append(title, place, price);
  return summary;
}
