"use client";
import CopilotWelcomeModal from "../../components/CopilotWelcomeModal";
import { summarizeHazardsAlongRoute, type LatLngPoint } from "../../lib/route-hazards";

import dynamic from "next/dynamic";
import { summarizeHazardsAlongRoute, type LatLngPoint } from "../../lib/route-hazards";
import Link from "next/link";
import { summarizeHazardsAlongRoute, type LatLngPoint } from "../../lib/route-hazards";
import { useEffect, useMemo, useState } from "react";
import { summarizeHazardsAlongRoute, type LatLngPoint } from "../../lib/route-hazards";
import { ShieldAlert, ShieldCheck, Navigation, Search, Loader2, Zap, Plus, Users, X } from "lucide-react";
import { summarizeHazardsAlongRoute, type LatLngPoint } from "../../lib/route-hazards";
import { scoreRoutes, type Hazard, type ScoredRoute } from "../../lib/safety";
import { summarizeHazardsAlongRoute, type LatLngPoint } from "../../lib/route-hazards";
import {
  fetchAllHazards,
  getDemoUser,
  getSupabaseBrowserClient,
  publishHazard,
} from "../../lib/hazards-realtime";

const SafeMap = dynamic(() => import("../../components/SafeMap"), { ssr: false });

type RawRoute = {
  coordinates: [number, number][];
  distanceKm: number;
  durationMin: number;
};

async function geocodePlace(query: string): Promise<{ lat: number; lng: number; name: string } | null> {
  const url = `https://nominatim.openstreetmap.org/search?format=json&limit=1&q=${encodeURIComponent(query)}`;
  const res = await fetch(url, { headers: { "Accept-Language": "en" } });
  const data = await res.json();
  if (!data?.length) return null;
  return {
    lat: parseFloat(data[0].lat),
    lng: parseFloat(data[0].lon),
    name: data[0].display_name.split(",").slice(0, 2).join(", "),
  };
}

export default function MapPage() {
  const [fromInput, setFromInput] = useState("Onitsha, Nigeria");
  const [showCopilot, setShowCopilot] = useState(true);
  const [toInput, setToInput] = useState("Lagos, Nigeria");
  const [rawRoutes, setRawRoutes] = useState<RawRoute[]>([]);
  const [hazards, setHazards] = useState<Hazard[]>([]);
  const [selectedIdx, setSelectedIdx] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [user, setUser] = useState<{ email: string; name: string } | null>(null);
  const [showCommunity, setShowCommunity] = useState(false);
  const [showReportModal, setShowReportModal] = useState(false);
  const [title, setTitle] = useState("");
  const [type, setType] = useState<Hazard["type"]>("bad_road");
  const [severity, setSeverity] = useState(4);
  const [lat, setLat] = useState("6.45");
  const [lng, setLng] = useState("4.95");
  const [description, setDescription] = useState("");

  const routes: ScoredRoute[] = useMemo(() => {
    return scoreRoutes(rawRoutes, hazards);
  }, [rawRoutes, hazards]);

  useEffect(() => {
    setUser(getDemoUser());
    fetchAllHazards().then(setHazards);

    const supabase = getSupabaseBrowserClient();
    let channel: ReturnType<NonNullable<typeof supabase>["channel"]> | null = null;

    if (supabase) {
      channel = supabase
        .channel("hazards-realtime")
        .on("postgres_changes", { event: "*", schema: "public", table: "hazards" }, () => {
          fetchAllHazards().then(setHazards);
        })
        .subscribe();
    }

    const interval = setInterval(() => {
      fetch("/api/hazards/realtime")
        .then((r) => (r.ok ? r.json() : null))
        .then((payload) => {
          if (payload?.hazards?.length) {
            setHazards((prev) => {
              const map = new Map<string, Hazard>();
              for (const h of prev) map.set(h.id, h);
              for (const h of payload.hazards as Hazard[]) map.set(h.id, h);
              return Array.from(map.values());
            });
          }
        })
        .catch(() => {});
    }, 30000);

    return () => {
      clearInterval(interval);
      if (channel && supabase) supabase.removeChannel(channel);
    };
  }, []);

  async function calculateRoute(fromQuery: string, toQuery: string) {
    setLoading(true);
    setError(null);
    try {
      const [origin, dest] = await Promise.all([geocodePlace(fromQuery), geocodePlace(toQuery)]);
      if (!origin) return setError(`Could not find "${fromQuery}".`);
      if (!dest) return setError(`Could not find "${toQuery}".`);

      const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${origin.lng},${origin.lat};${dest.lng},${dest.lat}?alternatives=true&overview=full&geometries=geojson`;
      const res = await fetch(osrmUrl);
      const data = await res.json();

      if (data.routes?.length) {
        const parsed: RawRoute[] = data.routes.map((r: any) => ({
          coordinates: r.geometry.coordinates.map(([lngCoord, latCoord]: [number, number]) => [latCoord, lngCoord]),
          distanceKm: Math.round(r.distance / 1000),
          durationMin: Math.round(r.duration / 60),
        }));
        setRawRoutes(parsed);
        const scored = scoreRoutes(parsed, hazards);
        const safest = scored.findIndex((r) => r.isSafest);
        setSelectedIdx(safest >= 0 ? safest : 0);
      } else {
        setError("No driving route found between those two places.");
      }
    } catch {
      setError("Network error while calculating route.");
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    calculateRoute("Onitsha, Nigeria", "Lagos, Nigeria");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function handlePostHazard(e: React.FormEvent) {
    e.preventDefault();
    const created = await publishHazard({
      title: title.trim() || "Community Hazard Report",
      type,
      severity,
      lat: parseFloat(lat) || 6.45,
      lng: parseFloat(lng) || 4.95,
      description: description.trim() || `Reported by ${user?.name ?? "driver"}`,
    });
    if (created) {
      setHazards((prev) => [created, ...prev]);
    }
    setTitle("");
    setDescription("");
    setShowReportModal(false);
    setShowCommunity(true);
  }

  const activeRoute = routes[selectedIdx];

  const activeRouteCoords: LatLngPoint[] = useMemo(() => {
    const r = Array.isArray(routes) ? routes[selectedIndex ?? 0] : null;
    const raw =
      (r as { geometry?: unknown; coordinates?: unknown; coords?: unknown; points?: unknown } | null)?.geometry ??
      (r as { coordinates?: unknown } | null)?.coordinates ??
      (r as { coords?: unknown } | null)?.coords ??
      (r as { points?: unknown } | null)?.points ??
      [];
    if (!Array.isArray(raw)) return [];
    return raw
      .map((pt: unknown) => {
        if (Array.isArray(pt) && pt.length >= 2) {
          const [a, b] = pt;
          if (typeof a === "number" && typeof b === "number") {
            // GeoJSON is [lng, lat]; Leaflet/lat-lng is [lat, lng]
            return Math.abs(a) <= 18 && Math.abs(b) <= 90 ? { lat: b, lng: a } : { lat: a, lng: b };
          }
        }
        if (pt && typeof pt === "object") {
          const obj = pt as { lat?: unknown; lng?: unknown; latitude?: unknown; longitude?: unknown };
          const lat = typeof obj.lat === "number" ? obj.lat : obj.latitude;
          const lng = typeof obj.lng === "number" ? obj.lng : obj.longitude;
          if (typeof lat === "number" && typeof lng === "number") return { lat, lng };
        }
        return null;
      })
      .filter((x): x is LatLngPoint => x !== null);
  }, [routes, selectedIndex]);

  const routeHazardSummary = useMemo(
    () => summarizeHazardsAlongRoute(hazards ?? [], activeRouteCoords, 15),
    [hazards, activeRouteCoords]
  );

  return (
    <main className="relative w-full h-screen bg-zinc-950 text-white overflow-hidden">
      <SafeMap routes={routes} hazards={hazards} selectedRouteIndex={selectedIdx} />

      <div className="absolute top-4 right-4 z-[1000] flex items-center gap-2">
        <button
          type="button"
          onClick={() => setShowCommunity((s) => !s)}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-900/95 border border-zinc-800 text-xs font-medium hover:border-zinc-700 cursor-pointer"
        >
          <Users className="w-4 h-4 text-emerald-400" />
          Community ({hazards.length})
        </button>
        <Link href="/community" className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-zinc-900/95 border border-zinc-800 text-xs font-medium hover:border-zinc-700">Community</Link>

        <button
          type="button"
          onClick={() => setShowReportModal(true)}
          className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-semibold cursor-pointer"
        >
          <Plus className="w-4 h-4" /> Post Hazard
        </button>

        <Link
          href="/login"
          className="px-3 py-2 rounded-xl bg-zinc-900/95 border border-zinc-800 text-xs text-zinc-200 hover:border-zinc-700"
        >
          {user ? user.name : "Sign In"}
        </Link>
      </div>

      <div className="absolute top-4 left-4 z-[1000] w-80 max-h-[92vh] overflow-y-auto bg-zinc-900/95 backdrop-blur-md border border-zinc-800 rounded-2xl p-4 shadow-2xl">
        <div className="flex items-center gap-2 mb-3">
          <Link href="/" className="flex items-center gap-2">
            <Navigation className="w-5 h-5 text-emerald-400" />
            <h1 className="font-bold text-lg tracking-tight">SafeRoute</h1>
          </Link>
          <span className="ml-auto text-xs px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 font-medium">
            LIVE
          </span>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            calculateRoute(fromInput, toInput);
          }}
          className="space-y-2 mb-3"
        >
          <input
            value={fromInput}
            onChange={(e) => setFromInput(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-xl bg-zinc-950 border border-zinc-800"
          />
          <input
            value={toInput}
            onChange={(e) => setToInput(e.target.value)}
            className="w-full px-3 py-2 text-sm rounded-xl bg-zinc-950 border border-zinc-800"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full flex items-center justify-center gap-2 py-2 rounded-xl bg-emerald-500 text-zinc-950 font-semibold text-sm cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
            Find Safe Route
          </button>
        </form>

        {error && <p className="text-xs text-red-400 mb-2">{error}</p>}

        {routes.map((route, idx) => (
          <button
            key={idx}
            type="button"
            onClick={() => setSelectedIdx(idx)}
            className={`w-full text-left p-3 rounded-xl border text-xs mb-2 cursor-pointer ${
              idx === selectedIdx ? "bg-zinc-950 border-emerald-500/60" : "bg-zinc-950/40 border-zinc-800"
            }`}
          >
            <div className="flex justify-between font-bold">
              <span className="text-emerald-400">{route.safetyScore}/100 {route.riskLabel}</span>
              <span>{route.distanceKm} km · {Math.floor(route.durationMin / 60)}h {route.durationMin % 60}m</span>
            </div>
            <div className="flex gap-1.5 mt-1">
              {route.isSafest && <span className="text-emerald-400 inline-flex items-center gap-0.5"><ShieldCheck className="w-3 h-3" />Safest</span>}
              {route.isFastest && <span className="text-sky-400 inline-flex items-center gap-0.5"><Zap className="w-3 h-3" />Fastest</span>}
              <span className="ml-auto text-zinc-400">{route.nearbyHazards.length} hazards</span>
            </div>
          </button>
        ))}

        {activeRoute && activeRoute.nearbyHazards.length > 0 && (
          <div className="pt-2 border-t border-zinc-800 space-y-1">
            <div className="text-[11px] text-amber-400 flex items-center gap-1">
              <ShieldAlert className="w-3.5 h-3.5" /> Hazards Along Route ({activeRoute.nearbyHazards.length})
            </div>
            {activeRoute.nearbyHazards.map((h) => (
              <div key={h.id} className="p-2 rounded-lg bg-zinc-950/70 text-[11px]">
                <div className="font-medium">{h.title}</div>
                <div className="text-zinc-500 uppercase text-[10px]">{h.type} · Severity {h.severity}/5</div>
              </div>
            ))}
          </div>
        )}
      </div>

      {showCommunity && (
        <aside className="absolute top-16 right-4 z-[1000] w-80 max-h-[75vh] overflow-y-auto bg-zinc-900/95 border border-zinc-800 rounded-2xl p-4 space-y-2">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold text-sm">Community Hazard Feed</h2>
            <button onClick={() => setShowCommunity(false)} className="text-zinc-400 hover:text-white cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          {hazards.map((h) => (
            <div key={h.id} className="p-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-xs space-y-0.5">
              <div className="font-semibold">{h.title}</div>
              <div className="text-[10px] text-amber-400 uppercase">{h.type} · Severity {h.severity}/5</div>
              {h.description && <p className="text-zinc-400">{h.description}</p>}
            </div>
          ))}
        </aside>
      )}

      {showReportModal && (
        <div className="fixed inset-0 z-[2000] bg-black/70 flex items-center justify-center p-4">
          <form onSubmit={handlePostHazard} className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="font-bold">Post Community Hazard</h2>
              <button type="button" onClick={() => setShowReportModal(false)} className="text-zinc-400 cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              required
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Flooded lane near Ore"
              className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm"
            />
            <div className="grid grid-cols-2 gap-2">
              <select
                value={type}
                onChange={(e) => setType(e.target.value as Hazard["type"])}
                className="px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm"
              >
                <option value="bad_road">Bad Road</option>
                <option value="flood">Flood</option>
                <option value="security">Security</option>
                <option value="accident">Accident</option>
                <option value="traffic">Traffic</option>
              </select>
              <select
                value={severity}
                onChange={(e) => setSeverity(Number(e.target.value))}
                className="px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm"
              >
                <option value={1}>Severity 1</option>
                <option value={2}>Severity 2</option>
                <option value={3}>Severity 3</option>
                <option value={4}>Severity 4</option>
                <option value={5}>Severity 5</option>
              </select>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <input value={lat} onChange={(e) => setLat(e.target.value)} placeholder="Latitude" className="px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm" />
              <input value={lng} onChange={(e) => setLng(e.target.value)} placeholder="Longitude" className="px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm" />
            </div>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Details for other drivers..."
              className="w-full px-3 py-2 rounded-xl bg-zinc-950 border border-zinc-800 text-sm"
              rows={2}
            />
            <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-500 text-zinc-950 font-semibold text-sm cursor-pointer">
              Publish Hazard
            </button>
          </form>
</div>
      )}
      <CopilotWelcomeModal
        open={showCopilot}
        origin={fromInput}
        destination={toInput}
        loading={loading}
        error={error}
        onOriginChange={setFromInput}
        onDestinationChange={setToInput}
        onSubmit={async (origin, destination) => { await calculateRoute(origin, destination); }}
        onClose={() => setShowCopilot(false)}
      />
      {!showCopilot && (
        <button
          type="button"
          onClick={() => setShowCopilot(true)}
          className="fixed bottom-5 right-5 z-[1200] flex items-center gap-2 rounded-full border border-emerald-400/40 bg-zinc-950/90 px-4 py-2 text-xs font-semibold text-emerald-300 shadow-[0_0_25px_rgba(16,185,129,0.3)] backdrop-blur-md transition hover:border-emerald-300 hover:text-white cursor-pointer"
        >
          <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
          Co-Pilot
        </button>
      )}
      <div className="fixed bottom-5 left-5 z-[1150] rounded-2xl border border-zinc-800 bg-zinc-950/90 px-3.5 py-2 text-xs text-zinc-200 shadow-lg backdrop-blur-md">
        <div className="flex items-center gap-2">
          <span className="h-2 w-2 rounded-full bg-amber-400" />
          <span className="font-semibold text-white">
            {routeHazardSummary.totalAlongRoute} along route
          </span>
          <span className="text-zinc-400">
            ({routeHazardSummary.communityCount} community · {routeHazardSummary.externalCount} web)
          </span>
        </div>
        {routeHazardSummary.highSeverityCount > 0 && (
          <div className="mt-0.5 text-[11px] text-amber-300">
            {routeHazardSummary.highSeverityCount} high-severity alert(s) within 15 km
          </div>
        )}
      </div>
    </main>
  );
}