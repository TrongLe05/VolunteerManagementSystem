import { useEffect, useRef, useState } from "react";
import { Layers, Loader2 } from "lucide-react";

import {
  loadLeaflet,
  type LeafletCircleInstance,
  type LeafletMapInstance,
  type LeafletMarkerInstance,
  type LeafletTileLayer,
} from "./LocationMapPicker";

// Lớp bản đồ Google Maps tiếng Việt (Streets & Satellite Hybrid)
const GOOGLE_STREETS_TILE =
  "https://mt1.google.com/vt/lyrs=m&hl=vi&x={x}&y={y}&z={z}";
const GOOGLE_HYBRID_TILE =
  "https://mt1.google.com/vt/lyrs=y&hl=vi&x={x}&y={y}&z={z}";

interface LocationMapPreviewProps {
  latitude: number;
  longitude: number;
  radiusMeters?: number;
  className?: string;
}

export function LocationMapPreview({
  latitude,
  longitude,
  radiusMeters = 150,
  className = "h-48 w-full",
}: LocationMapPreviewProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<LeafletMapInstance | null>(null);
  const tileRef = useRef<LeafletTileLayer | null>(null);
  const markerRef = useRef<LeafletMarkerInstance | null>(null);
  const circleRef = useRef<LeafletCircleInstance | null>(null);

  const [mapStyle, setMapStyle] = useState<"streets" | "hybrid">("streets");
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    let mounted = true;

    loadLeaflet()
      .then((L) => {
        if (!mounted || !containerRef.current || mapRef.current) return;

        const map = L.map(containerRef.current, {
          zoomControl: true,
          scrollWheelZoom: false,
          attributionControl: false,
        }).setView([latitude, longitude], 16);

        const tile = L.tileLayer(GOOGLE_STREETS_TILE, {
          maxZoom: 20,
        }).addTo(map);

        const pinIcon = L.divIcon({
          className: "dthu-map-pin",
          html: `<div style="width:28px;height:28px;border-radius:50% 50% 50% 0;background:#00568c;border:3px solid #ffffff;box-shadow:0 3px 10px rgba(0,0,0,0.35);transform:rotate(-45deg);display:flex;align-items:center;justify-content:center;"><div style="width:8px;height:8px;border-radius:9999px;background:#ffffff;transform:rotate(45deg);"></div></div>`,
          iconSize: [28, 28],
          iconAnchor: [14, 28],
        });

        const marker = L.marker([latitude, longitude], {
          icon: pinIcon,
        }).addTo(map);

        const circle = L.circle([latitude, longitude], {
          radius: radiusMeters,
          color: "#00568c",
          fillColor: "#00568c",
          fillOpacity: 0.14,
          weight: 1.5,
        }).addTo(map);

        mapRef.current = map;
        tileRef.current = tile;
        markerRef.current = marker;
        circleRef.current = circle;
        setIsLoaded(true);

        setTimeout(() => map.invalidateSize(), 150);
      })
      .catch(() => {
        // Ignore load errors
      });

    return () => {
      mounted = false;
      if (mapRef.current) {
        mapRef.current.remove();
        mapRef.current = null;
        tileRef.current = null;
        markerRef.current = null;
        circleRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Cập nhật tọa độ / bán kính khi đổi địa điểm
  useEffect(() => {
    if (!mapRef.current || !markerRef.current || !circleRef.current) return;
    mapRef.current.setView([latitude, longitude], 16);
    markerRef.current.setLatLng([latitude, longitude]);
    circleRef.current.setLatLng([latitude, longitude]);
    circleRef.current.setRadius(radiusMeters);
  }, [latitude, longitude, radiusMeters]);

  // Chuyển lớp bản đồ Đường phố / Vệ tinh Google Maps
  useEffect(() => {
    if (!mapRef.current || !window.L) return;
    if (tileRef.current) {
      tileRef.current.remove();
    }
    tileRef.current = window.L.tileLayer(
      mapStyle === "streets" ? GOOGLE_STREETS_TILE : GOOGLE_HYBRID_TILE,
      { maxZoom: 20 },
    ).addTo(mapRef.current);
  }, [mapStyle]);

  return (
    <div
      className={`relative overflow-hidden rounded-lg border border-border bg-secondary ${className}`}
    >
      <div ref={containerRef} className="size-full z-0" />

      {!isLoaded && (
        <div className="absolute inset-0 flex items-center justify-center bg-secondary/80 text-xs text-muted-foreground gap-1.5">
          <Loader2 className="size-4 animate-spin text-primary" />
          Đang tải bản đồ...
        </div>
      )}

      {isLoaded && (
        <button
          type="button"
          onClick={() =>
            setMapStyle((prev) => (prev === "streets" ? "hybrid" : "streets"))
          }
          className="absolute right-2 top-2 z-[400] inline-flex items-center gap-1 rounded-md border border-border bg-card/95 px-2 py-1 text-[11px] font-medium text-foreground shadow-sm backdrop-blur hover:bg-accent cursor-pointer"
          title="Chuyển kiểu bản đồ Google Maps"
        >
          <Layers className="size-3 text-primary" />
          {mapStyle === "streets" ? "Vệ tinh" : "Bản đồ"}
        </button>
      )}
    </div>
  );
}
