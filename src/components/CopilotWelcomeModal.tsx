"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";

export interface CorridorPreset {
 label: string;
 origin: string;
 destination: string;
}

interface CopilotWelcomeModalProps {
 open: boolean;
 origin: string;
 destination: string;
 loading?: boolean;
 error?: string | null;
 presets?: CorridorPreset[];
 onOriginChange: (val: string) => void;
 onDestinationChange: (val: string) => void;
 onSubmit: (origin: string, destination: string) => void | Promise<void>;
 onClose: () => void;
}

const DEFAULT_PRESETS: CorridorPreset[] = [
 { label: "Onitsha -> Lagos", origin: "Onitsha, Nigeria", destination: "Lagos, Nigeria" },
 { label: "Onitsha -> Abuja", origin: "Onitsha, Nigeria", destination: "Abuja, Nigeria" },
 { label: "Benin -> Warri", origin: "Benin City, Nigeria", destination: "Warri, Nigeria" },
];

export default function CopilotWelcomeModal({
 open,
 origin,
 destination,
 loading = false,
 error = null,
 presets = DEFAULT_PRESETS,
 onOriginChange,
 onDestinationChange,
 onSubmit,
 onClose,
}: CopilotWelcomeModalProps) {
 const [mounted, setMounted] = useState(false);
 useEffect(() => setMounted(true), []);

 if (!open || !mounted) return null;

 return createPortal(
 <div className="fixed inset-0 z-[9999] flex items-center justify-center bg-black/60 backdrop-blur-md p-4">
 <div className="relative w-full max-w-md rounded-3xl border border-emerald-400/30 bg-zinc-950/95 p-6 text-zinc-100 shadow-[0_0_70px_-12px_rgba(16,185,129,0.55)]">
 <button
 type="button"
 onClick={onClose}
 className="absolute right-4 top-4 rounded-full border border-zinc-800 bg-zinc-900/90 px-3 py-1 text-xs text-zinc-400 transition hover:border-zinc-600 hover:text-white cursor-pointer"
 >
 Skip to map
 </button>

 <div className="mx-auto mb-4 flex h-24 w-24 items-center justify-center rounded-full border border-emerald-400/35 bg-gradient-to-b from-emerald-500/20 to-cyan-500/10 shadow-[0_0_35px_rgba(16,185,129,0.35)]">
 <svg viewBox="0 0 100 100" className="h-20 w-20" fill="none" xmlns="http://www.w3.org/2000/svg">
 <circle
 cx="50"
 cy="50"
 r="42"
 stroke="url(#copilotGrad)"
 strokeWidth="2"
 strokeDasharray="6 5"
 className="origin-center animate-[spin_18s_linear_infinite]"
 />
 <rect x="22" y="26" width="56" height="48" rx="22" fill="#09090b" stroke="url(#copilotGrad)" strokeWidth="2.5" />
 <rect x="30" y="39" width="40" height="18" rx="9" fill="#052e16" stroke="#34d399" strokeWidth="1.2" />
 <circle cx="42" cy="48" r="3.5" fill="#6ee7b7" className="animate-pulse" />
 <circle cx="58" cy="48" r="3.5" fill="#6ee7b7" className="animate-pulse" />
 <path d="M42 63 Q50 67 58 63" stroke="#34d399" strokeWidth="2.2" strokeLinecap="round" />
 <defs>
 <linearGradient id="copilotGrad" x1="10" y1="10" x2="90" y2="90">
 <stop stopColor="#34d399" />
 <stop offset="1" stopColor="#22d3ee" />
 </linearGradient>
 </defs>
 </svg>
 </div>

 <div className="mb-4 text-center">
 <div className="mb-1 inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-emerald-300">
 <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-ping" />
 SafeRoute Co-Pilot
 </div>
 <h2 className="text-xl font-semibold tracking-tight text-white">
 Where do you want to go today?
 </h2>
 <p className="mt-1 text-xs text-zinc-400">
 Pick a corridor or enter your start and destination to scan live hazards.
 </p>
 </div>

 {presets.length > 0 && (
 <div className="mb-4 flex flex-wrap justify-center gap-1.5">
 {presets.map((preset) => (
 <button
 key={preset.label}
 type="button"
 onClick={() => {
 onOriginChange(preset.origin);
 onDestinationChange(preset.destination);
 }}
 className="rounded-full border border-zinc-800 bg-zinc-900/90 px-2.5 py-1 text-[11px] text-zinc-300 transition hover:border-emerald-400/50 hover:text-emerald-300 cursor-pointer"
 >
 {preset.label}
 </button>
 ))}
 </div>
 )}

 <form
 onSubmit={async (e) => {
 e.preventDefault();
 await onSubmit(origin, destination);
 onClose();
 }}
 className="space-y-3"
 >
 <div>
 <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-zinc-400">
 Starting From
 </label>
 <input
 type="text"
 value={origin}
 onChange={(e) => onOriginChange(e.target.value)}
 placeholder="e.g. Onitsha, Nigeria"
 className="w-full rounded-xl border border-zinc-800 bg-zinc-900/90 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20"
 />
 </div>

 <div>
 <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-zinc-400">
 Destination
 </label>
 <input
 type="text"
 value={destination}
 onChange={(e) => onDestinationChange(e.target.value)}
 placeholder="e.g. Lagos, Nigeria"
 className="w-full rounded-xl border border-zinc-800 bg-zinc-900/90 px-3.5 py-2.5 text-sm text-white placeholder-zinc-500 outline-none transition focus:border-emerald-400 focus:ring-2 focus:ring-emerald-400/20"
 />
 </div>

 {error && (
 <p className="rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
 {error}
 </p>
 )}

 <button
 type="submit"
 disabled={loading}
 className="mt-2 w-full rounded-xl bg-gradient-to-r from-emerald-500 to-cyan-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 shadow-lg shadow-emerald-500/20 transition hover:brightness-110 active:scale-[0.99] disabled:opacity-60 cursor-pointer"
 >
 {loading ? "Scanning Corridor..." : "Find Safest Route"}
 </button>
 </form>
 </div>
 </div>,
 document.body
 );
}