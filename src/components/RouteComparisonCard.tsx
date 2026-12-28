"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { X, ShieldCheck, Zap, AlertTriangle, ArrowLeft, Check } from "lucide-react";

export interface RoutePreviewItem {
 index: number;
 label: string;
 distanceKm: number;
 durationMin: number;
 hazardCount: number;
 safetyScore: number | null;
 isSafest?: boolean;
 isFastest?: boolean;
 coords: Array<[number, number]>;
}

interface RouteComparisonCardProps {
 open: boolean;
 onClose: () => void;
 routes: RoutePreviewItem[];
 selectedIdx: number;
 onSelect: (idx: number) => void;
 totalCommunityHazards: number;
}


function formatDuration(totalMin: number): string {
 const mins = Math.max(0, Math.round(totalMin));
 if (mins < 60) return `${mins} min`;
 const hours = Math.floor(mins / 60);
 const rem = mins % 60;
 return rem === 0 ? `${hours} h` : `${hours} h ${rem} m`;
}
type Bounds = { minLat: number; maxLat: number; minLng: number; maxLng: number };

function getSharedBounds(allCoords: Array<[number, number]>): Bounds {
 return allCoords.reduce(
 (acc, [lat, lng]) => ({
 minLat: Math.min(acc.minLat, lat),
 maxLat: Math.max(acc.maxLat, lat),
 minLng: Math.min(acc.minLng, lng),
 maxLng: Math.max(acc.maxLng, lng),
 }),
 { minLat: 90, maxLat: -90, minLng: 180, maxLng: -180 }
 );
}

function buildSvgPath(
 coords: Array<[number, number]>,
 bounds: Bounds,
 width: number,
 height: number
): string {
 if (coords.length < 2) return "";
 const pad = 16;
 const spanLat = Math.max(bounds.maxLat - bounds.minLat, 1e-4);
 const spanLng = Math.max(bounds.maxLng - bounds.minLng, 1e-4);
 return coords
 .map(([lat, lng], i) => {
 const x = pad + ((lng - bounds.minLng) / spanLng) * (width - pad * 2);
 const y = height - pad - ((lat - bounds.minLat) / spanLat) * (height - pad * 2);
 return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
 })
 .join(" ");
}

function getOsmTileUrl(bounds: Bounds): string {
 const centerLat = (bounds.minLat + bounds.maxLat) / 2;
 const centerLng = (bounds.minLng + bounds.maxLng) / 2;
 const span = Math.max(bounds.maxLat - bounds.minLat, bounds.maxLng - bounds.minLng);
 const zoom = span > 6 ? 5 : span > 3 ? 6 : span > 1.2 ? 7 : 8;
 const n = Math.pow(2, zoom);
 const x = Math.floor(((centerLng + 180) / 360) * n);
 const latRad = (centerLat * Math.PI) / 180;
 const y = Math.floor(
 ((1 - Math.log(Math.tan(latRad) + 1 / Math.cos(latRad)) / Math.PI) / 2) * n
 );
 return `https://tile.openstreetmap.org/${zoom}/${x}/${y}.png`;
}

export default function RouteComparisonCard({
 open,
 onClose,
 routes,
 selectedIdx,
 onSelect,
 totalCommunityHazards,
}: RouteComparisonCardProps) {
 const [mounted, setMounted] = useState(false);
 const [expandedIdx, setExpandedIdx] = useState<number | null>(null);

 useEffect(() => {
 setMounted(true);
 }, []);

 useEffect(() => {
 if (!open) setExpandedIdx(null);
 }, [open]);

 if (!mounted || !open || !routes.length) return null;
 const cards: RoutePreviewItem[] = routes.slice(0, 3);

 const sharedBounds = getSharedBounds(cards.flatMap((c) => c.coords));
 const tileUrl = getOsmTileUrl(sharedBounds);
 const expanded = expandedIdx !== null ? cards[expandedIdx] : null;

 return createPortal(
 <div
 className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/65 p-4 backdrop-blur-sm"
 onClick={onClose}
 >
 <div
 className="w-[min(92vw,960px)] rounded-3xl border border-zinc-800 bg-zinc-950/95 p-5 text-white shadow-2xl transition-all duration-200"
 onClick={(e) => e.stopPropagation()}
 >
 <div className="mb-4 flex items-center justify-between gap-3">
 <div className="flex min-w-0 items-center gap-2.5">
 {expanded && (
 <button
 type="button"
 onClick={() => setExpandedIdx(null)}
 aria-label="Back to all routes"
 className="shrink-0 rounded-xl border border-zinc-800 bg-zinc-900 p-2 text-zinc-300 transition hover:border-zinc-700 hover:text-white cursor-pointer"
 >
 <ArrowLeft className="h-4 w-4" />
 </button>
 )}
 <div className="min-w-0">
 <div className="truncate text-base font-semibold">
 {expanded ? expanded.label : "Route Comparison"}
 </div>
 <div className="truncate text-xs text-zinc-400">
 {totalCommunityHazards === 0
 ? "No community reports yet scores marked Unverified"
 : "Ranked by corridor hazard proximity & ETA"}
 </div>
 </div>
 </div>
 <button
 type="button"
 onClick={onClose}
 aria-label="Close route comparison"
 className="shrink-0 rounded-xl border border-zinc-800 bg-zinc-900 p-2 text-zinc-300 transition hover:border-zinc-700 hover:text-white cursor-pointer"
 >
 <X className="h-4 w-4" />
 </button>
 </div>

 {expanded && expandedIdx !== null ? (
 (() => {
 const isUnverified = expanded.safetyScore === null || totalCommunityHazards === 0;
 const scoreText = isUnverified ? "Unverified" : `${expanded.safetyScore}/100`;
 const stroke = expanded.isSafest ? "#10b981" : expandedIdx === 1 ? "#0284c7" : "#d97706";
 const roleLabel = expanded.isSafest ? "Safest" : expanded.isFastest ? "Fastest" : expandedIdx === 1 ? "Alt" : "Detour";

 return (
 <div className="space-y-4">
 <div className="relative h-72 w-full overflow-hidden rounded-2xl border border-zinc-700/80 bg-zinc-100">
 <img
 src={tileUrl}
 alt=""
 className="h-full w-full object-cover opacity-95"
 />
 <svg viewBox="0 0 640 288" className="absolute inset-0 h-full w-full">
 {cards.map((other, oIdx) => {
 if (oIdx === expandedIdx) return null;
 return (
 <path
 key={oIdx}
 d={buildSvgPath(other.coords, sharedBounds, 640, 288)}
 fill="none"
 stroke="#52525b"
 strokeWidth="2.5"
 strokeDasharray="6 6"
 strokeOpacity="0.65"
 />
 );
 })}
 <path
 d={buildSvgPath(expanded.coords, sharedBounds, 640, 288)}
 fill="none"
 stroke={stroke}
 strokeWidth="10"
 strokeOpacity="0.22"
 strokeLinecap="round"
 />
 <path
 d={buildSvgPath(expanded.coords, sharedBounds, 640, 288)}
 fill="none"
 stroke={stroke}
 strokeWidth="4.5"
 strokeLinecap="round"
 />
 </svg>
 </div>

 <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/75 p-4">
 <div className="flex flex-wrap items-center gap-4 text-sm">
 <span
 className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-medium ${
 expanded.isSafest
 ? "bg-emerald-500/20 text-emerald-300"
 : expandedIdx === 1
 ? "bg-sky-500/20 text-sky-300"
 : "bg-amber-500/20 text-amber-300"
 }`}
 >
 {expanded.isSafest ? <ShieldCheck className="h-3.5 w-3.5" /> : expanded.isFastest ? <Zap className="h-3.5 w-3.5" /> : null}
 {roleLabel}
 </span>
 <span className="font-semibold text-zinc-100">
 {expanded.distanceKm.toFixed(0)} km {formatDuration(expanded.durationMin)}
 </span>
 <span className="inline-flex items-center gap-1 text-xs text-zinc-300">
 <AlertTriangle className="h-3.5 w-3.5 text-amber-400" />
 {expanded.hazardCount} hazards
 </span>
 <span className={`text-xs font-semibold ${isUnverified ? "text-amber-300" : "text-emerald-300"}`}>
 {scoreText}
 </span>
 </div>

 <button
 type="button"
 onClick={() => {
 onSelect(expanded.index);
 setExpandedIdx(null);
 onClose();
 }}
 className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-500 px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-emerald-400 cursor-pointer"
 >
 <Check className="h-4 w-4" />
 Use This Route
 </button>
 </div>
 </div>
 );
 })()
 ) : (
 <div className="grid grid-cols-1 gap-3.5 md:grid-cols-3">
 {cards.map((r, i) => {
 const active = i === 0 && r.index === selectedIdx;
 const isUnverified = r.safetyScore === null || totalCommunityHazards === 0;
 const scoreText = isUnverified ? "Unverified" : `${r.safetyScore}/100`;
 const stroke = r.isSafest ? "#10b981" : i === 1 ? "#0284c7" : "#d97706";
 const roleLabel = r.isSafest ? "Safest" : r.isFastest ? "Fastest" : i === 1 ? "Alt" : "Detour";

 return (
 <button
 key={`${r.label}-${i}`}
 type="button"
 onClick={() => setExpandedIdx(i)}
 className={`min-w-0 flex flex-col justify-between rounded-2xl border p-3.5 text-left transition-all duration-200 hover:scale-[1.02] cursor-pointer ${
 active
 ? "border-emerald-500/70 bg-emerald-500/10 ring-1 ring-emerald-500/30"
 : "border-zinc-800 bg-zinc-900/75 hover:border-zinc-600"
 }`}
 >
 <div className="space-y-2.5">
 <div className="flex items-center justify-between gap-2">
 <span className="truncate text-xs font-semibold text-zinc-100">{r.label}</span>
 <span
 className={`shrink-0 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-medium ${
 r.isSafest
 ? "bg-emerald-500/20 text-emerald-300"
 : i === 1
 ? "bg-sky-500/20 text-sky-300"
 : "bg-amber-500/20 text-amber-300"
 }`}
 >
 {r.isSafest ? <ShieldCheck className="h-3 w-3" /> : r.isFastest ? <Zap className="h-3 w-3" /> : null}
 {roleLabel}
 </span>
 </div>

 <div className="relative h-28 w-full overflow-hidden rounded-xl border border-zinc-700/80 bg-zinc-100">
 <img
 src={tileUrl}
 alt=""
 className="h-full w-full object-cover opacity-90"
 />
 <svg
 viewBox="0 0 280 112"
 className="absolute inset-0 h-full w-full"
 >
 {cards.map((other, oIdx) => {
 if (oIdx === i) return null;
 return (
 <path
 key={oIdx}
 d={buildSvgPath(other.coords, sharedBounds, 280, 112)}
 fill="none"
 stroke="#52525b"
 strokeWidth="1.5"
 strokeDasharray="4 4"
 strokeOpacity="0.6"
 />
 );
 })}
 <path
 d={buildSvgPath(r.coords, sharedBounds, 280, 112)}
 fill="none"
 stroke={stroke}
 strokeWidth="7"
 strokeOpacity="0.2"
 strokeLinecap="round"
 />
 <path
 d={buildSvgPath(r.coords, sharedBounds, 280, 112)}
 fill="none"
 stroke={stroke}
 strokeWidth="3"
 strokeLinecap="round"
 />
 </svg>
 </div>
 </div>

 <div className="mt-3 flex items-end justify-between gap-2 border-t border-zinc-800/80 pt-2.5">
 <div className="min-w-0 space-y-0.5 text-xs text-zinc-400">
 <div className="truncate font-medium text-zinc-200">
 {r.distanceKm.toFixed(0)} km {formatDuration(r.durationMin)}
 </div>
 <div className="inline-flex items-center gap-1 text-[11px]">
 <AlertTriangle className="h-3 w-3 shrink-0 text-amber-400" />
 <span className="truncate">{r.hazardCount} hazards</span>
 </div>
 </div>
 <div className="shrink-0 text-right">
 <div className={`text-xs font-semibold ${isUnverified ? "text-amber-300" : "text-emerald-300"}`}>
 {scoreText}
 </div>
 <div className="text-[10px] text-zinc-500">
 {active ? "Tap to expand" : "Tap to enlarge"}
 </div>
 </div>
 </div>
 </button>
 );
 })}
 </div>
 )}
 </div>
 </div>,
 document.body
 );
}