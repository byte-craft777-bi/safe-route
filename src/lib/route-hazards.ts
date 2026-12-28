export interface LatLngPoint {
 lat: number;
 lng: number;
}

export interface HazardLike {
 id?: string | number;
 lat?: number | null;
 lng?: number | null;
 latitude?: number | null;
 longitude?: number | null;
 source?: string | null;
 severity?: string | number | null;
 title?: string | null;
}

export interface RouteHazardSummary {
 totalAlongRoute: number;
 communityCount: number;
 externalCount: number;
 highSeverityCount: number;
 matches: HazardLike[];
}

function toRad(deg: number): number {
 return (deg * Math.PI) / 180;
}

export function haversineKm(a: LatLngPoint, b: LatLngPoint): number {
 const R = 6371;
 const dLat = toRad(b.lat - a.lat);
 const dLng = toRad(b.lng - a.lng);
 const s1 = Math.sin(dLat / 2);
 const s2 = Math.sin(dLng / 2);
 const h = s1 * s1 + Math.cos(toRad(a.lat)) * Math.cos(toRad(b.lat)) * s2 * s2;
 return 2 * R * Math.asin(Math.min(1, Math.sqrt(h)));
}

function distanceToPolylineKm(point: LatLngPoint, coords: LatLngPoint[]): number {
 if (coords.length === 0) return Infinity;
 let best = Infinity;
 const step = coords.length > 400 ? Math.ceil(coords.length / 400) : 1;
 for (let i = 0; i < coords.length; i += step) {
 const d = haversineKm(point, coords[i]);
 if (d < best) best = d;
 }
 return best;
}

function extractLatLng(h: HazardLike): LatLngPoint | null {
 const lat = typeof h.lat === "number" ? h.lat : h.latitude;
 const lng = typeof h.lng === "number" ? h.lng : h.longitude;
 if (typeof lat !== "number" || typeof lng !== "number") return null;
 if (Number.isNaN(lat) || Number.isNaN(lng)) return null;
 return { lat, lng };
}

export function summarizeHazardsAlongRoute(
 hazards: HazardLike[],
 routeCoords: LatLngPoint[],
 corridorRadiusKm = 15
): RouteHazardSummary {
 if (!routeCoords.length) {
 return {
 totalAlongRoute: 0,
 communityCount: 0,
 externalCount: 0,
 highSeverityCount: 0,
 matches: [],
 };
 }

 const matches = hazards.filter((h) => {
 const pt = extractLatLng(h);
 if (!pt) return false;
 return distanceToPolylineKm(pt, routeCoords) <= corridorRadiusKm;
 });

 let communityCount = 0;
 let externalCount = 0;
 let highSeverityCount = 0;

 for (const h of matches) {
 const src = (h.source ?? "").toLowerCase();
 if (src.includes("external") || src.includes("web") || src.includes("news")) {
 externalCount += 1;
 } else {
 communityCount += 1;
 }
 const rawSev = h.severity;
 const isHighNum = typeof rawSev === "number" && rawSev >= 4;
 const sev = typeof rawSev === "string" ? rawSev.toLowerCase() : "";
 if (isHighNum || sev === "high" || sev === "critical" || sev === "severe") {
 highSeverityCount += 1;
 }
 }

 return {
 totalAlongRoute: matches.length,
 communityCount,
 externalCount,
 highSeverityCount,
 matches,
 };
}