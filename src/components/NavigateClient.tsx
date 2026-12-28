"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";

type LatLng = [number, number];

interface RouteData {
 geometry: LatLng[];
 totalDistanceM: number;
 totalDurationS: number;
}

function formatDistance(meters: number): string {
 if (meters >= 1000) return `${(meters / 1000).toFixed(1)} km`;
 return `${Math.round(meters)} m`;
}

function formatDuration(seconds: number): string {
 const mins = Math.max(1, Math.round(seconds / 60));
 const hrs = Math.floor(mins / 60);
 const rem = mins % 60;
 return hrs > 0 ? `${hrs} hr ${rem} min` : `${rem} min`;
}

export default function NavigateClient({
 initialOrigin,
 initialDestination,
}: {
 initialOrigin: string;
 initialDestination: string;
}) {
 const mapContainerRef = useRef<HTMLDivElement | null>(null);
 const mapRef = useRef<any>(null);
 const leafletRef = useRef<any>(null);
 const routeLayerRef = useRef<any>(null);
 const tileLayerRef = useRef<any>(null);
 const labelLayerRef = useRef<any>(null);
 const userMarkerRef = useRef<any>(null);
 const destMarkerRef = useRef<any>(null);
 const watchIdRef = useRef<number | null>(null);
 const simTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);

 const [destination, setDestination] = useState(initialDestination || "Abuja, Nigeria");
 const [fallbackOrigin] = useState(initialOrigin || "Onitsha, Nigeria");
 const [route, setRoute] = useState<RouteData | null>(null);
 const [loading, setLoading] = useState(false);
 const [error, setError] = useState<string | null>(null);
 const [statusText, setStatusText] = useState("Enter a destination to route from your live location");
 const [zoomLevel, setZoomLevel] = useState<number>(16);
 const [suggestions, setSuggestions] = useState<Array<{ label: string; lat: number; lng: number }>>([]);
 const [showInspect, setShowInspect] = useState<boolean>(false);

 const [navMode, setNavMode] = useState<"idle" | "gps" | "sim">("idle");
 const [simSpeed, setSimSpeed] = useState<1 | 2 | 4>(2);
 const [mapStyle, setMapStyle] = useState<"streets" | "satellite">("streets");
 const [userPos, setUserPos] = useState<LatLng | null>(null);
 const [simCoordIdx, setSimCoordIdx] = useState(0);

 const applyTileLayer = (style: "streets" | "satellite") => {
 const L = leafletRef.current;
 const map = mapRef.current;
 if (!L || !map) return;

 if (tileLayerRef.current) {
 map.removeLayer(tileLayerRef.current);
 tileLayerRef.current = null;
 }
 if (labelLayerRef.current) {
 map.removeLayer(labelLayerRef.current);
 labelLayerRef.current = null;
 }

 const key = process.env.NEXT_PUBLIC_MAPTILER_KEY;
 const cfg =
 style === "satellite"
 ? key
 ? {
 url: `https://api.maptiler.com/tiles/satellite-v2/{z}/{x}/{y}.jpg?key=${key}`,
 attr: "&copy; MapTiler &copy; OpenStreetMap",
 maxNativeZoom: 18,
 fallbackUrl: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
 fallbackAttr: "Tiles &copy; Esri",
 fallbackNative: 18,
 }
 : {
 url: "https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",
 attr: "Tiles &copy; Esri",
 maxNativeZoom: 18,
 fallbackUrl: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
 fallbackAttr: "&copy; OpenStreetMap",
 fallbackNative: 19,
 }
 : key
 ? {
 url: `https://api.maptiler.com/maps/streets-v2/256/{z}/{x}/{y}.png?key=${key}`,
 attr: "&copy; MapTiler &copy; OpenStreetMap",
 maxNativeZoom: 19,
 fallbackUrl: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
 fallbackAttr: "&copy; OpenStreetMap",
 fallbackNative: 19,
 }
 : {
 url: "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
 attr: "&copy; OpenStreetMap",
 maxNativeZoom: 19,
 fallbackUrl: "https://api.maptiler.com/maps/streets-v2/256/{z}/{x}/{y}.png",
 fallbackAttr: "&copy; MapTiler",
 fallbackNative: 19,
 };

 const layer = L.tileLayer(cfg.url, {
 maxNativeZoom: cfg.maxNativeZoom,
 maxZoom: 19,
 attribution: cfg.attr,
 }).addTo(map);
 tileLayerRef.current = layer;

 let errs = 0;
 layer.on("tileerror", () => {
 errs += 1;
 if (errs >= 3 && mapRef.current && leafletRef.current) {
 errs = -9999;
 mapRef.current.removeLayer(layer);
 tileLayerRef.current = leafletRef.current
 .tileLayer(cfg.fallbackUrl, {
 maxNativeZoom: cfg.fallbackNative,
 maxZoom: 19,
 attribution: cfg.fallbackAttr,
 })
 .addTo(mapRef.current);
 }
 });

 if (style === "satellite") {
 labelLayerRef.current = L.tileLayer(
 "https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Transportation/MapServer/tile/{z}/{y}/{x}",
 { maxNativeZoom: 18, maxZoom: 19, opacity: 0.8 }
 ).addTo(map);
 }
 };

 useEffect(() => {
 if (typeof window === "undefined" || !mapContainerRef.current) return;

 const cssId = "leaflet-nav-css";
 if (!document.getElementById(cssId)) {
 const link = document.createElement("link");
 link.id = cssId;
 link.rel = "stylesheet";
 link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
 document.head.appendChild(link);
 }

 const initMap = () => {
 const L = (window as any).L;
 if (!L || mapRef.current || !mapContainerRef.current) return;
 leafletRef.current = L;
 const map = L.map(mapContainerRef.current, { zoomControl: true, maxZoom: 19 }).setView(
 [6.14, 6.78],
 13
 );
 mapRef.current = map;
 setZoomLevel(map.getZoom());
 map.on("zoomend", () => setZoomLevel(map.getZoom()));
 map.on("click", (e: any) => {
 const lat = Number(e.latlng.lat.toFixed(6));
 const lng = Number(e.latlng.lng.toFixed(6));
 setDestination(`${lat}, ${lng}`);
 setStatusText(`Pinned destination: ${lat}, ${lng} click Go to route`);
 });
 applyTileLayer(mapStyle);
 setTimeout(() => map.invalidateSize(), 150);
 };

 if ((window as any).L) {
 initMap();
 } else {
 const script = document.createElement("script");
 script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
 script.async = true;
 script.onload = initMap;
 document.body.appendChild(script);
 }

 return () => {
 if (watchIdRef.current !== null && navigator.geolocation) {
 navigator.geolocation.clearWatch(watchIdRef.current);
 }
 if (simTimerRef.current) clearInterval(simTimerRef.current);
 if (mapRef.current) {
 mapRef.current.remove();
 mapRef.current = null;
 }
 };
 // eslint-disable-next-line react-hooks/exhaustive-deps
 }, []);

 useEffect(() => {
 applyTileLayer(mapStyle);
 // eslint-disable-next-line react-hooks/exhaustive-deps
 }, [mapStyle]);

 const fetchSuggestions = async (q: string) => {
 const trimmed = q.trim();
 if (trimmed.length < 3 || /^-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?$/.test(trimmed)) {
 setSuggestions([]);
 return;
 }
 const key = process.env.NEXT_PUBLIC_MAPTILER_KEY;
 if (key) {
 try {
 const res = await fetch(
 `https://api.maptiler.com/geocoding/${encodeURIComponent(trimmed)}.json?key=${key}&country=ng&proximity=6.785,6.145&limit=5`
 );
 const data = await res.json();
 const items = (data?.features || [])
 .map((f: any) => ({
 label: f.place_name || f.text,
 lng: Number(f.center?.[0]),
 lat: Number(f.center?.[1]),
 }))
 .filter((x: any) => Number.isFinite(x.lat) && Number.isFinite(x.lng));
 if (items.length > 0) {
 setSuggestions(items);
 return;
 }
 } catch {}
 }
 try {
 const res = await fetch(
 `https://nominatim.openstreetmap.org/search?format=json&limit=5&countrycodes=ng&viewbox=6.70,6.25,6.90,6.05&q=${encodeURIComponent(trimmed)}`
 );
 const data = await res.json();
 setSuggestions(
 (Array.isArray(data) ? data : []).map((d: any) => ({
 label: d.display_name,
 lat: parseFloat(d.lat),
 lng: parseFloat(d.lon),
 }))
 );
 } catch {
 setSuggestions([]);
 }
 };

 const geocode = async (query: string): Promise<LatLng> => {
 const trimmed = query.trim();
 const coordMatch = trimmed.match(/^(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)$/);
 if (coordMatch) {
 return [parseFloat(coordMatch[1]), parseFloat(coordMatch[2])];
 }

 const withoutHouseNum = trimmed.replace(/^\d+\s+/, "");
 const candidates = Array.from(
 new Set([
 trimmed,
 withoutHouseNum,
 /nigeria/i.test(withoutHouseNum) ? withoutHouseNum : `${withoutHouseNum}, Onitsha, Anambra, Nigeria`,
 "Onitsha, Anambra, Nigeria",
 ])
 );

 const viewbox = "6.70,6.25,6.90,6.05"; // Onitsha / Anambra bounding box
 for (const q of candidates) {
 const res = await fetch(
 `https://nominatim.openstreetmap.org/search?format=json&limit=1&countrycodes=ng&viewbox=${viewbox}&q=${encodeURIComponent(q)}`
 );
 const data = await res.json();
 if (Array.isArray(data) && data.length > 0) {
 return [parseFloat(data[0].lat), parseFloat(data[0].lon)];
 }
 }

 const key = process.env.NEXT_PUBLIC_MAPTILER_KEY;
 if (key) {
 const mtRes = await fetch(
 `https://api.maptiler.com/geocoding/${encodeURIComponent(trimmed)}.json?key=${key}&country=ng&limit=1`
 );
 const mtData = await mtRes.json();
 const center = mtData?.features?.[0]?.center;
 if (Array.isArray(center) && center.length === 2) {
 return [Number(center[1]), Number(center[0])];
 }
 }

 throw new Error(`Could not find location: ${query}. Try "lat,lng" or click the map.`);
 };

 const getCurrentPosition = (): Promise<LatLng> =>
 new Promise((resolve, reject) => {
 if (!navigator.geolocation) {
 reject(new Error("Geolocation not supported"));
 return;
 }
 navigator.geolocation.getCurrentPosition(
 (pos) => resolve([pos.coords.latitude, pos.coords.longitude]),
 (err) => reject(err),
 { enableHighAccuracy: true, timeout: 8000, maximumAge: 5000 }
 );
 });

 const placeUserMarker = (pos: LatLng, zoomLevel?: number) => {
 const L = leafletRef.current;
 const map = mapRef.current;
 if (!L || !map) return;

 if (!userMarkerRef.current) {
 userMarkerRef.current = L.circleMarker(pos, {
 radius: 10,
 fillColor: "#2563eb",
 color: "#ffffff",
 weight: 3,
 fillOpacity: 1,
 }).addTo(map);
} else {
 userMarkerRef.current.setLatLng(pos);
 }
 if (typeof zoomLevel === "number") {
 map.setView(pos, zoomLevel, { animate: true });
 }
 };

 const routeFromMyLocation = async () => {
 if (!destination.trim()) return;
 stopNavigation();
 setLoading(true);
 setError(null);
 setStatusText("Finding your exact location...");

 try {
 let start: LatLng;
 try {
 start = await getCurrentPosition();
 setStatusText("Routing from your exact GPS location...");
 } catch {
 start = await geocode(fallbackOrigin);
 setStatusText(`GPS unavailable routing from ${fallbackOrigin}`);
 }

 setUserPos(start);
 placeUserMarker(start, 20);

 const end = await geocode(destination);
 const url = `https://router.project-osrm.org/route/v1/driving/${start[1]},${start[0]};${end[1]},${end[0]}?overview=full&geometries=geojson`;
 const res = await fetch(url);
 const data = await res.json();

 if (!data?.routes?.length) throw new Error("No drivable route found.");

 const r = data.routes[0];
 const geometry: LatLng[] = r.geometry.coordinates.map(([lon, lat]: [number, number]) => [lat, lon]);

 setRoute({
 geometry,
 totalDistanceM: r.distance,
 totalDurationS: r.duration,
 });
 setSimCoordIdx(0);

 const L = leafletRef.current;
 const map = mapRef.current;
 if (L && map) {
 if (routeLayerRef.current) map.removeLayer(routeLayerRef.current);
 if (destMarkerRef.current) map.removeLayer(destMarkerRef.current);

 routeLayerRef.current = L.polyline(geometry, {
 color: "#2563eb",
 weight: 6,
 opacity: 0.92,
 }).addTo(map);
destMarkerRef.current = L.circleMarker(end, {
 radius: 9,
 fillColor: "#ef4444",
 color: "#ffffff",
 weight: 3,
 fillOpacity: 1,
 }).addTo(map);
map.setView(start, 17, { animate: true });
 }
 setStatusText(`Route ready to ${destination}`);
 } catch (e: any) {
 setError(e?.message || "Failed to load route.");
 setStatusText("Could not calculate route");
 } finally {
 setLoading(false);
 }
 };

 useEffect(() => {
 const t = setTimeout(() => {
 routeFromMyLocation();
 }, 500);
 return () => clearTimeout(t);
 // eslint-disable-next-line react-hooks/exhaustive-deps
 }, []);

 const stopNavigation = () => {
 if (watchIdRef.current !== null && navigator.geolocation) {
 navigator.geolocation.clearWatch(watchIdRef.current);
 watchIdRef.current = null;
 }
 if (simTimerRef.current) {
 clearInterval(simTimerRef.current);
 simTimerRef.current = null;
 }
 setNavMode("idle");
 };

 const startLiveGPS = () => {
 if (!route) return;
 stopNavigation();
 if (!navigator.geolocation) {
 setError("Geolocation is not supported by this browser.");
 return;
 }
 setNavMode("gps");
 setStatusText("Live GPS tracking active (auto-following)");
 watchIdRef.current = navigator.geolocation.watchPosition(
 (pos) => {
 const nextPos: LatLng = [pos.coords.latitude, pos.coords.longitude];
 setUserPos(nextPos);
 placeUserMarker(nextPos, 17);
 },
 (err) => {
 setError(`GPS error: ${err.message}. Click Simulate to test on desktop.`);
 stopNavigation();
 },
 { enableHighAccuracy: true, maximumAge: 2000, timeout: 10000 }
 );
 };

 const startSimulatedDrive = (speedMultiplier: 1 | 2 | 4 = simSpeed) => {
 if (!route || route.geometry.length === 0) return;
 stopNavigation();
 setNavMode("sim");
 setSimCoordIdx(0);
 setUserPos(route.geometry[0]);
 placeUserMarker(route.geometry[0], 17);
 setStatusText(`Simulating drive (${speedMultiplier}x)`);

 const jump = Math.max(1, Math.floor(route.geometry.length / 80)) * speedMultiplier;
 simTimerRef.current = setInterval(() => {
 setSimCoordIdx((prev) => {
 const next = prev + jump;
 if (next >= route.geometry.length) {
 stopNavigation();
 setStatusText("Arrived at destination");
 return route.geometry.length - 1;
 }
 const pt = route.geometry[next];
 setUserPos(pt);
 placeUserMarker(pt, mapRef.current?.getZoom() ?? 17);
 return next;
 });
 }, 850);
 };

 const remainingProgress =
 route && route.geometry.length > 1
 ? Math.max(0, 1 - simCoordIdx / (route.geometry.length - 1))
 : 1;

 const arrivalTimeText = useMemo(() => {
 if (!route) return "--:--";
 const remSec = route.totalDurationS * (navMode === "sim" ? remainingProgress : 1);
 return new Date(Date.now() + remSec * 1000).toLocaleTimeString([], {
 hour: "2-digit",
 minute: "2-digit",
 });
 }, [route, navMode, remainingProgress]);

 return (
 <div className="min-h-screen bg-zinc-950 text-zinc-100">
 <header className="border-b border-zinc-800 bg-zinc-950/95">
 <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 px-4 py-3">
 <Link href="/" className="text-sm font-bold text-white">
 SafeRoute <span className="text-emerald-400">Navigation</span>
 </Link>
 <nav className="flex items-center gap-2 text-xs">
 <Link href="/map" className="rounded-lg border border-zinc-700 px-3 py-1.5 hover:bg-zinc-900">
 Map
 </Link>
 <Link href="/community" className="rounded-lg border border-zinc-700 px-3 py-1.5 hover:bg-zinc-900">
 Community
 </Link>
 </nav>
 </div>
 </header>

 <main className="mx-auto max-w-6xl space-y-4 px-4 py-5">
 <form
 onSubmit={(e) => {
 e.preventDefault();
 routeFromMyLocation();
 }}
 className="flex flex-wrap items-center gap-2 rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3"
 >
 <input
 value={destination}
 onChange={(e) => setDestination(e.target.value)}
 placeholder="Where are you going?"
 className="min-w-[200px] flex-1 rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white outline-none focus:border-blue-500"
 />
 <button
 type="submit"
 disabled={loading}
 className="rounded-xl bg-blue-600 px-4 py-2 text-xs font-bold text-white hover:bg-blue-500 disabled:opacity-50"
 >
 {loading ? "Locating..." : "Go"}
 </button>
 <button
 type="button"
 onClick={() => {
 if (userPos && mapRef.current) mapRef.current.setView(userPos, 17, { animate: true });
 }}
 className="rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs font-semibold hover:bg-zinc-800"
 >
 My Location
 </button>
 <button
 type="button"
 onClick={() => {
 if (routeLayerRef.current && mapRef.current) {
 mapRef.current.fitBounds(routeLayerRef.current.getBounds(), { padding: [50, 50] });
 }
 }}
 className="rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs font-semibold hover:bg-zinc-800"
 >
 Full Route
 </button>
 <button
 type="button"
 onClick={() => setMapStyle((s) => (s === "streets" ? "satellite" : "streets"))}
 className="rounded-xl border border-zinc-700 bg-zinc-950 px-3 py-2 text-xs font-semibold hover:bg-zinc-800"
 >
 {mapStyle === "streets" ? "Satellite" : "Streets"}
 </button>
 </form>
 <div data-saferoute-inspect className="mt-2 flex flex-wrap items-center gap-3 text-xs text-zinc-400">
 <span>Zoom: z{zoomLevel}</span>
 {zoomLevel >= 18 && mapStyle === "satellite" && (
 <span className="text-amber-400">Aerial tiles capped near native zoom; switch to Streets or inspect externally.</span>
 )}
 <button
 type="button"
 onClick={() => setShowInspect((v) => !v)}
 className="rounded border border-zinc-700 px-2 py-0.5 text-zinc-200 hover:bg-zinc-800"
 >
 {showInspect ? "Hide Building Inspect" : "Inspect Building"}
 </button>
 {showInspect && (
 <a
 href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent((destination || "").trim() || "6.146139, 6.80102")}`}
 target="_blank"
 rel="noreferrer"
 className="text-sky-400 underline"
 >
 Open in Google Maps (Satellite / Street View)
 </a>
 )}
 </div>
 {suggestions.length > 0 && (
 <div className="mt-1 rounded border border-zinc-700 bg-zinc-900 text-xs">
 {suggestions.map((s, idx) => (
 <button
 key={`--`}
 type="button"
 onClick={() => {
 setDestination(`, `);
 setSuggestions([]);
 if (typeof setStatusText === "function") {
 setStatusText(`Selected: click Go to route`);
 }
 }}
 className="block w-full border-b border-zinc-800 px-3 py-1.5 text-left text-zinc-200 hover:bg-zinc-800 last:border-b-0"
 >
 {s.label}
 </button>
 ))}
 </div>
 )}

 <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-zinc-400 px-1">
 <span>{statusText}</span>
 {error && <span className="text-red-300">{error}</span>}
 </div>

 <div className="overflow-hidden rounded-2xl border border-zinc-800 bg-zinc-900 shadow-lg">
 <div ref={mapContainerRef} className="h-[520px] w-full" />
 </div>

 <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-zinc-800 bg-zinc-900/60 px-4 py-3">
 <div>
 <div className="flex items-baseline gap-2">
 <span className="text-xl font-extrabold text-emerald-400">
 {route ? formatDuration(route.totalDurationS * (navMode === "sim" ? remainingProgress : 1)) : "--"}
 </span>
 <span className="text-xs text-zinc-400">
 ({route ? formatDistance(route.totalDistanceM * (navMode === "sim" ? remainingProgress : 1)) : "--"}) ETA {arrivalTimeText}
 </span>
 </div>
 <div className="text-[11px] text-zinc-400">
 {navMode === "gps" ? "Live GPS" : navMode === "sim" ? `Simulated (${simSpeed}x)` : "Preview"}
 </div>
 </div>

 <div className="flex flex-wrap items-center gap-2">
 <button
 onClick={startLiveGPS}
 disabled={!route}
 className="rounded-xl bg-blue-600 px-3 py-2 text-xs font-bold text-white hover:bg-blue-500 disabled:opacity-50"
 >
 Live GPS
 </button>
 <button
 onClick={() => startSimulatedDrive(simSpeed)}
 disabled={!route}
 className="rounded-xl bg-emerald-500 px-3 py-2 text-xs font-bold text-zinc-950 hover:bg-emerald-400 disabled:opacity-50"
 >
 Simulate
 </button>
 <button
 onClick={() => {
 const nextSpeed: 1 | 2 | 4 = simSpeed === 1 ? 2 : simSpeed === 2 ? 4 : 1;
 setSimSpeed(nextSpeed);
 if (navMode === "sim") startSimulatedDrive(nextSpeed);
 }}
 className="rounded-xl border border-zinc-700 bg-zinc-950 px-2.5 py-2 text-xs font-semibold text-zinc-200 hover:bg-zinc-800"
 >
 {simSpeed}x
 </button>
 {navMode !== "idle" && (
 <button
 onClick={stopNavigation}
 className="rounded-xl bg-red-600 px-3 py-2 text-xs font-bold text-white hover:bg-red-500"
 >
 Exit
 </button>
 )}
 </div>
 </div>
 </main>
 </div>
 );
}