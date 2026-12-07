import { useEffect, useEffectEvent, useRef, useState } from "react";
import { Map, Marker } from "maplibre-gl";
import { propertyMapStyle } from "../../../components/maps/propertyMap";

import type { PropertyPoint } from "../types/property.types";

interface PropertyLocationPickerProps {
  point?: PropertyPoint;
  onChange: (point: PropertyPoint) => void;
  disabled: boolean;
}

export default function PropertyLocationPicker({
  point,
  onChange,
  disabled,
}: PropertyLocationPickerProps) {
  const container = useRef<HTMLDivElement>(null);
  const map = useRef<Map | null>(null);
  const marker = useRef<Marker | null>(null);
  const [mapUnavailable, setMapUnavailable] = useState(false);
  const changePoint = useEffectEvent((point: PropertyPoint) => {
    if (!disabled) onChange(point);
  });

  useEffect(() => {
    if (!container.current) return;

    let instance: Map;
    try {
      instance = new Map({
        container: container.current,
        style: propertyMapStyle,
        center: [79, 22],
        zoom: 4,
      });
    } catch {
      const frame = requestAnimationFrame(() => setMapUnavailable(true));
      return () => cancelAnimationFrame(frame);
    }

    map.current = instance;

    instance.on("click", ({ lngLat }) => {
      const { lng, lat } = lngLat.wrap();
      changePoint({ type: "Point", coordinates: [lng, lat] });
    });

    return () => {
      marker.current?.remove();
      marker.current = null;
      instance.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    const instance = map.current;
    if (!instance || !point) return;

    if (!marker.current) {
      const pin = new Marker({ draggable: !disabled });
      pin.on("dragend", () => {
        const { lng, lat } = pin.getLngLat().wrap();
        changePoint({ type: "Point", coordinates: [lng, lat] });
      });
      pin.setLngLat(point.coordinates).addTo(instance);
      marker.current = pin;
      instance.jumpTo({
        center: point.coordinates,
        zoom: Math.max(14, instance.getZoom()),
      });
    } else {
      const previous = marker.current.getLngLat();
      const [longitude, latitude] = point.coordinates;
      marker.current.setDraggable(!disabled);
      if (previous.lng !== longitude || previous.lat !== latitude) {
        marker.current.setLngLat(point.coordinates);
        instance.jumpTo({ center: point.coordinates });
      }
    }
  }, [disabled, point]);

  return (
    <div className="mt-6 space-y-2">
      <h3 className="text-sm font-semibold text-text">Property pin</h3>
      {!disabled && (
        <p className="text-sm text-text-secondary">
          Click the map to place the pin, or drag it to the exact location.
          Save the property to keep the pin.
        </p>
      )}
      <div
        ref={container}
        hidden={mapUnavailable}
        className="h-80 overflow-hidden rounded-xl"
        aria-label="Property location map"
      />
      {mapUnavailable && (
        <p role="status" className="text-sm text-text-secondary">
          The map is unavailable in this browser.
        </p>
      )}
      <p aria-live="polite" className="text-xs text-text-secondary">
        {point
          ? `Latitude ${point.coordinates[1]}, longitude ${point.coordinates[0]}`
          : "No pin selected."}
      </p>
    </div>
  );
}
