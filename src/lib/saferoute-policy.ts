export type HazardCategory = "Traffic" | "Bad Road" | "Flood" | "Security" | "Accident";

export const CATEGORY_TTL_HOURS: Record<HazardCategory, number> = {
  Traffic: 6,
  Accident: 12,
  Flood: 48,
  Security: 24,
  "Bad Road": 168, // 7 days
};

export function getExpiresAtIso(category: string, nowMs = Date.now()): string {
  const hours =
    (CATEGORY_TTL_HOURS as Record<string, number>)[category] ?? 24;
  return new Date(nowMs + hours * 60 * 60 * 1000).toISOString();
}

export function isValidLatLng(lat: number, lng: number): boolean {
  return (
    Number.isFinite(lat) &&
    Number.isFinite(lng) &&
    lat >= -90 &&
    lat <= 90 &&
    lng >= -180 &&
    lng <= 180 &&
    !(lat === 0 && lng === 0)
  );
}
