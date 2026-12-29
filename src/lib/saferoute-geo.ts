export interface GeoPoint {
  lat: number;
  lng: number;
}

export interface CorridorAnchor {
  name: string;
  lat: number;
  lng: number;
  radiusKm: number;
}

export const NIGERIA_CORRIDORS: CorridorAnchor[] = [
  { name: "Awka Road / Onitsha", lat: 6.2104, lng: 6.7869, radiusKm: 8 },
  { name: "Onitsha-Asaba Bridge", lat: 6.1650, lng: 6.7450, radiusKm: 6 },
  { name: "Lagos-Ibadan Expressway", lat: 6.6018, lng: 3.3515, radiusKm: 25 },
  { name: "Benin-Ore-Sagamu", lat: 6.3350, lng: 5.6037, radiusKm: 20 },
  { name: "Abuja-Lokoja Corridor", lat: 8.4000, lng: 7.0000, radiusKm: 25 },
];

export function distanceKm(a: GeoPoint, b: GeoPoint): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(b.lat - a.lat);
  const dLng = toRad(b.lng - a.lng);
  const lat1 = toRad(a.lat);
  const lat2 = toRad(b.lat);

  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(lat1) * Math.cos(lat2) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function snapToCorridor(point: GeoPoint): string | null {
  let best: { name: string; dist: number } | null = null;
  for (const c of NIGERIA_CORRIDORS) {
    const d = distanceKm(point, c);
    if (d <= c.radiusKm && (!best || d < best.dist)) {
      best = { name: c.name, dist: d };
    }
  }
  return best ? best.name : null;
}

export function isLikelyDuplicateReport(
  candidate: { lat: number; lng: number; category: string; createdAtIso: string },
  existing: Array<{ lat: number; lng: number; category: string; createdAtIso: string }>,
  maxDistanceKm = 1.5,
  windowHours = 3
): boolean {
  const candTime = Date.parse(candidate.createdAtIso);
  if (Number.isNaN(candTime)) return false;

  return existing.some((row) => {
    if (row.category !== candidate.category) return false;
    const rowTime = Date.parse(row.createdAtIso);
    if (Number.isNaN(rowTime)) return false;
    const hoursDiff = Math.abs(candTime - rowTime) / (1000 * 60 * 60);
    if (hoursDiff > windowHours) return false;
    return distanceKm(candidate, row) <= maxDistanceKm;
  });
}
