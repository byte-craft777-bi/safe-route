"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";

type TrafficLevel = "empty" | "light" | "moderate" | "heavy" | "gridlock";
type VehicleType = "car" | "suv" | "motorcycle" | "bus" | "truck" | "plane";
export type RouteCoord = [number, number];

const TRAFFIC_MULTIPLIER: Record<TrafficLevel, { label: string; factor: number; note: string }> = {
 empty: { label: "Free-flow (no traffic)", factor: 1.25, note: "Town turn & junction buffer over raw OSRM" },
 light: { label: "Light traffic", factor: 1.45, note: "Normal off-peak flow" },
 moderate: { label: "Moderate traffic", factor: 1.85, note: "Typical daytime junctions" },
 heavy: { label: "Heavy traffic", factor: 2.45, note: "Peak / market slowdown" },
 gridlock: { label: "Gridlock / holiday surge", factor: 3.2, note: "Approach queues & bottlenecks" },
};

const VEHICLE_FACTOR: Record<
 VehicleType,
 { label: string; speedFactor: number; distanceFactor: number; color: string }
> = {
 car: { label: "Sedan / Car", speedFactor: 1.0, distanceFactor: 1.0, color: "#10b981" },
 suv: { label: "SUV / Pickup", speedFactor: 0.97, distanceFactor: 1.0, color: "#34d399" },
 motorcycle: { label: "Motorcycle", speedFactor: 1.12, distanceFactor: 0.98, color: "#38bdf8" },
 bus: { label: "Minibus / Bus", speedFactor: 0.84, distanceFactor: 1.02, color: "#fbbf24" },
 truck: { label: "HGV / Truck", speedFactor: 0.72, distanceFactor: 1.04, color: "#fb7185" },
 plane: { label: "Airplane / Flight", speedFactor: 1.0, distanceFactor: 0.82, color: "#c084fc" },
};

function haversineKm(a: RouteCoord, b: RouteCoord): number {
 const toRad = (deg: number) => (deg * Math.PI) / 180;
 const R = 6371;
 const dLat = toRad(b[0] - a[0]);
 const dLng = toRad(b[1] - a[1]);
 const h =
 Math.sin(dLat / 2) ** 2 +
 Math.cos(toRad(a[0])) * Math.cos(toRad(b[0])) * Math.sin(dLng / 2) ** 2;
 return 2 * R * Math.asin(Math.sqrt(h));
}

function buildFlightArc(start: RouteCoord, end: RouteCoord, segments = 48): RouteCoord[] {
 const pts: RouteCoord[] = [];
 const dLat = end[0] - start[0];
 const dLng = end[1] - start[1];
 const dist = Math.hypot(dLat, dLng);
 const lift = Math.min(1.4, dist * 0.14);
 for (let i = 0; i <= segments; i++) {
 const t = i / segments;
 const curve = Math.sin(Math.PI * t) * lift;
 pts.push([start[0] + dLat * t + curve * 0.25, start[1] + dLng * t + curve]);
 }
 return pts;
}

function formatDuration(totalMin: number): string {
 const mins = Math.max(0, Math.round(totalMin));
 if (mins < 60) return `${mins} min`;
 const h = Math.floor(mins / 60);
 const m = mins % 60;
 return m === 0 ? `${h} h` : `${h} h ${m} m`;
}

export function ConditionTesterPanel({
 baseDistanceKm,
 baseDurationMin,
 routeCoords = [],
}: {
 baseDistanceKm: number;
 baseDurationMin: number;
 routeCoords?: RouteCoord[];
}) {
 const [open, setOpen] = useState(false);
 const [traffic, setTraffic] = useState<TrafficLevel>("light");
 const [vehicle, setVehicle] = useState<VehicleType>("car");
 const [mounted, setMounted] = useState(false);

 const mapContainerRef = useRef<HTMLDivElement | null>(null);
 const mapInstanceRef = useRef<any>(null);
 const routeLayerRef = useRef<any>(null);
 const markersRef = useRef<any[]>([]);

 useEffect(() => setMounted(true), []);

 const validCoords = useMemo(
 () =>
 routeCoords.filter(
 (pt): pt is RouteCoord =>
 Array.isArray(pt) && pt.length === 2 && Number.isFinite(pt[0]) && Number.isFinite(pt[1])
 ),
 [routeCoords]
 );

 const straightAirKm = useMemo(() => {
 if (validCoords.length >= 2) {
 return haversineKm(validCoords[0], validCoords[validCoords.length - 1]);
 }
 return Math.max(0, baseDistanceKm) * VEHICLE_FACTOR.plane.distanceFactor;
 }, [validCoords, baseDistanceKm]);

 const computeForVehicle = (v: VehicleType) => {
 const vCfg = VEHICLE_FACTOR[v];
 const tCfg = TRAFFIC_MULTIPLIER[traffic];
 if (v === "plane") {
 const flightMin = straightAirKm > 0 ? (straightAirKm / 480) * 60 + 30 : 0;
 return {
 distKm: straightAirKm,
 adjustedMin: flightMin,
 color: vCfg.color,
 note: "Great-circle air arc (road traffic ignored; ~30 min taxi/climb/descent)",
 };
 }
 return {
 distKm: Math.max(0, baseDistanceKm) * vCfg.distanceFactor,
 adjustedMin: (Math.max(0, baseDurationMin) * tCfg.factor) / vCfg.speedFactor,
 color: vCfg.color,
 note: `${tCfg.note} ${vCfg.label}`,
 };
 };

 const estimate = useMemo(
 () => computeForVehicle(vehicle),
 [vehicle, traffic, baseDistanceKm, baseDurationMin, straightAirKm]
 );

 useEffect(() => {
 if (!open || !mapContainerRef.current) return;
 let cancelled = false;
 let timer: number | undefined;

 (async () => {
 const leafletMod = await import("leaflet");
 const L = leafletMod.default ?? leafletMod;
 if (cancelled || !mapContainerRef.current) return;

 if (!mapInstanceRef.current) {
 const map = L.map(mapContainerRef.current, { center: [6.5244, 3.3792], zoom: 7, zoomControl: true });
 L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
 attribution: "&copy; OpenStreetMap contributors",
 maxZoom: 19,
 }).addTo(map);
 mapInstanceRef.current = map;
 }

 const map = mapInstanceRef.current;
 routeLayerRef.current?.remove();
 routeLayerRef.current = null;
 markersRef.current.forEach((m) => m.remove());
 markersRef.current = [];

 if (validCoords.length >= 2) {
 const start = validCoords[0];
 const end = validCoords[validCoords.length - 1];
 const drawCoords = vehicle === "plane" ? buildFlightArc(start, end) : validCoords;
 const poly = L.polyline(drawCoords, {
 color: estimate.color,
 weight: vehicle === "plane" ? 3.5 : 5,
 opacity: 0.95,
 dashArray: vehicle === "plane" ? "8 8" : undefined,
 }).addTo(map);
 routeLayerRef.current = poly;

 const startDot = L.circleMarker(start, { radius: 6, color: "#fff", weight: 2, fillColor: "#10b981", fillOpacity: 1 }).addTo(map);
 const endDot = L.circleMarker(end, { radius: 6, color: "#fff", weight: 2, fillColor: estimate.color, fillOpacity: 1 }).addTo(map);
 markersRef.current = [startDot, endDot];
 map.fitBounds(poly.getBounds(), { padding: [36, 36] });
 }
 timer = window.setTimeout(() => map.invalidateSize(), 60);
 })();

 return () => {
 cancelled = true;
 if (timer !== undefined) window.clearTimeout(timer);
 };
 }, [open, validCoords, estimate.color, vehicle]);

 useEffect(() => {
 if (open || !mapInstanceRef.current) return;
 mapInstanceRef.current.remove();
 mapInstanceRef.current = null;
 routeLayerRef.current = null;
 markersRef.current = [];
 }, [open]);

 return (
 <>
 <div className="mb-3">
 <button
 type="button"
 onClick={() => setOpen(true)}
 className="w-full rounded-xl border border-emerald-500/40 bg-zinc-900 px-3 py-2 text-xs font-semibold text-emerald-300 hover:border-emerald-400 hover:text-white transition cursor-pointer"
 >
 Test in different conditions
 </button>
 </div>

 {mounted &&
 open &&
 createPortal(
 <div className="fixed inset-0 z-[3000] flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm">
 <div className="flex h-[84vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-950 text-zinc-100 shadow-2xl">
 <div className="flex items-center justify-between border-b border-zinc-800 px-5 py-3.5">
 <div>
 <div className="flex flex-wrap items-center gap-2">
 <h2 className="text-sm font-bold text-white">Condition Tester Section</h2>
 <span className="rounded-full border border-zinc-700 bg-zinc-900 px-2 py-0.5 text-[10px] font-medium text-zinc-300">
 Simulation assumptions (non-live)
 </span>
 </div>
 <p className="text-[11px] text-zinc-400">
 Standalone map &amp; scenario simulator Base OSRM: {baseDistanceKm.toFixed(1)} km {formatDuration(baseDurationMin)}
 </p>
 </div>
 <button
 type="button"
 onClick={() => setOpen(false)}
 className="rounded-lg border border-zinc-800 bg-zinc-900 p-1.5 text-zinc-300 hover:text-white cursor-pointer"
 aria-label="Close Condition Tester"
 >
 <X className="h-4 w-4" />
 </button>
 </div>

 <div className="grid min-h-0 flex-1 grid-cols-1 md:grid-cols-[330px_1fr]">
 <div className="space-y-4 overflow-y-auto border-b border-zinc-800 p-4 md:border-b-0 md:border-r">
 <div className="space-y-1.5">
 <label className="text-xs font-medium text-zinc-300">Traffic range</label>
 <select
 value={traffic}
 disabled={vehicle === "plane"}
 onChange={(e) => setTraffic(e.target.value as TrafficLevel)}
 className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white disabled:opacity-50"
 >
 {Object.entries(TRAFFIC_MULTIPLIER).map(([key, cfg]) => (
 <option key={key} value={key}>{cfg.label}</option>
 ))}
 </select>
 </div>

 <div className="space-y-1.5">
 <label className="text-xs font-medium text-zinc-300">Vehicle type</label>
 <select
 value={vehicle}
 onChange={(e) => setVehicle(e.target.value as VehicleType)}
 className="w-full rounded-xl border border-zinc-800 bg-zinc-900 px-3 py-2 text-xs text-white"
 >
 {Object.entries(VEHICLE_FACTOR).map(([key, cfg]) => (
 <option key={key} value={key}>{cfg.label}</option>
 ))}
 </select>
 </div>

 <div className="rounded-xl border border-emerald-500/30 bg-zinc-900/80 p-3.5 space-y-1">
 <div className="text-[11px] uppercase tracking-wider text-zinc-400">Estimated under condition</div>
 <div className="text-lg font-bold text-emerald-300">
 {estimate.distKm.toFixed(1)} km {formatDuration(estimate.adjustedMin)}
 </div>
 <p className="text-xs text-zinc-400">{estimate.note}</p>
 </div>

 <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-3 space-y-1.5">
 <div className="text-[10px] uppercase tracking-wider text-zinc-400">All modes comparison</div>
 {(Object.keys(VEHICLE_FACTOR) as VehicleType[]).map((v) => {
 const row = computeForVehicle(v);
 return (
 <button
 key={v}
 type="button"
 onClick={() => setVehicle(v)}
 className={`flex w-full items-center justify-between rounded-lg px-2 py-1 text-[11px] cursor-pointer ${
 vehicle === v ? "bg-zinc-800 text-white font-semibold" : "text-zinc-300 hover:bg-zinc-800/60"
 }`}
 >
 <span className="flex items-center gap-1.5">
 <span className="h-2 w-2 rounded-full" style={{ backgroundColor: row.color }} />
 {VEHICLE_FACTOR[v].label}
 </span>
 <span>{formatDuration(row.adjustedMin)}</span>
 </button>
 );
 })}
 </div>

 <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-3 text-[11px] text-amber-200 leading-relaxed">
 Corridor note: Raster tiles may mislabel river crossings (e.g., &ldquo;Third Niger Bridge&rdquo; on{" "}
 <a href="https://www.openstreetmap.org/" target="_blank" rel="noreferrer" className="underline hover:text-amber-100">
 OpenStreetMap
 </a>
 ). Verify local landmarks before dispatch.
 </div>
 </div>

 <div className="relative min-h-[320px] bg-zinc-900">
 <div ref={mapContainerRef} className="h-full w-full" />
 </div>
 </div>
 </div>
 </div>,
 document.body
 )}
 </>
 );
}