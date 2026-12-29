"use client";

import React, { useState } from "react";
import { NIGERIA_CORRIDORS, snapToCorridor } from "@/lib/saferoute-geo";

interface LocationPickerBarProps {
  lat: string;
  lng: string;
  onChangeCoords: (lat: string, lng: string, corridorName: string | null) => void;
}

export function LocationPickerBar({
  lat,
  lng,
  onChangeCoords,
}: LocationPickerBarProps) {
  const [locating, setLocating] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const numericLat = Number(lat);
  const numericLng = Number(lng);
  const detectedCorridor =
    Number.isFinite(numericLat) && Number.isFinite(numericLng)
      ? snapToCorridor({ lat: numericLat, lng: numericLng })
      : null;

  const handleUseMyLocation = () => {
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      setStatusMsg("Geolocation is not supported in this browser.");
      return;
    }
    setLocating(true);
    setStatusMsg("Getting GPS fix...");
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const nextLat = pos.coords.latitude.toFixed(4);
        const nextLng = pos.coords.longitude.toFixed(4);
        const corridor = snapToCorridor({
          lat: Number(nextLat),
          lng: Number(nextLng),
        });
        onChangeCoords(nextLat, nextLng, corridor);
        setStatusMsg(
          corridor ? `Snapped to ${corridor}` : "GPS coordinates applied."
        );
        setLocating(false);
      },
      (err) => {
        setStatusMsg(err.message || "Location permission denied; pick a corridor.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  };

  return (
    <div className="space-y-2 rounded-lg border border-zinc-800 bg-zinc-900/60 p-2.5 text-xs">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleUseMyLocation}
          disabled={locating}
          className="rounded bg-emerald-600 px-2.5 py-1 font-medium text-white hover:bg-emerald-500 disabled:opacity-50"
        >
          {locating ? "Locating..." : "Use my location"}
        </button>

        <select
          aria-label="Quick corridor preset"
          defaultValue=""
          onChange={(e) => {
            const idx = Number(e.target.value);
            if (Number.isNaN(idx) || !NIGERIA_CORRIDORS[idx]) return;
            const c = NIGERIA_CORRIDORS[idx];
            onChangeCoords(c.lat.toFixed(4), c.lng.toFixed(4), c.name);
            setStatusMsg(`Selected ${c.name}`);
          }}
          className="rounded border border-zinc-700 bg-zinc-950 px-2 py-1 text-zinc-200"
        >
          <option value="">Quick corridor pin...</option>
          {NIGERIA_CORRIDORS.map((c, idx) => (
            <option key={c.name} value={idx}>
              {c.name}
            </option>
          ))}
        </select>

        {detectedCorridor && (
          <span className="rounded bg-zinc-800 px-2 py-0.5 text-emerald-300">
            {detectedCorridor}
          </span>
        )}
      </div>
      {statusMsg && <p className="text-[11px] text-zinc-400">{statusMsg}</p>}
    </div>
  );
}
