export type Hazard = {
 id: string;
 title: string;
 type: "bad_road" | "flood" | "security" | "accident" | "traffic";
 severity: number;
 lat: number;
 lng: number;
 description?: string;
};

export type RouteOption = {
 coordinates: [number, number][]; // [lat, lng]
 distanceKm: number;
 durationMin: number;
};

export type ScoredRoute = RouteOption & {
 safetyScore: number; // 0 to 100
 nearbyHazards: Hazard[];
 riskLabel: "Low Risk" | "Moderate Risk" | "High Risk";
 isSafest?: boolean;
 isFastest?: boolean;
};

// Haversine formula: distance in km between two GPS points
function distanceKm(lat1: number, lng1: number, lat2: number, lng2: number): number {
 const R = 6371;
 const dLat = ((lat2 - lat1) * Math.PI) / 180;
 const dLng = ((lng2 - lng1) * Math.PI) / 180;
 const a =
 Math.sin(dLat / 2) * Math.sin(dLat / 2) +
 Math.cos((lat1 * Math.PI) / 180) *
 Math.cos((lat2 * Math.PI) / 180) *
 Math.sin(dLng / 2) *
 Math.sin(dLng / 2);
 return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// Score every route against known hazards
export function scoreRoutes(
 routes: RouteOption[],
 hazards: Hazard[],
 corridorRadiusKm = 5
): ScoredRoute[] {
 if (!routes.length) return [];

 const scored: ScoredRoute[] = routes.map((route) => {
 // Sample every 5th point for instant speed on long highway routes
 const sampled = route.coordinates.filter((_, i) => i % 5 === 0 || i === route.coordinates.length - 1);

 const nearbyHazards = hazards.filter((h) =>
 sampled.some(([lat, lng]) => distanceKm(lat, lng, h.lat, h.lng) <= corridorRadiusKm)
 );

 // Deduct points based on severity (Severity 5 = -18 pts, 4 = -12, 3 = -8, 2 = -4, 1 = -2)
 const penaltyMap: Record<number, number> = { 5: 18, 4: 12, 3: 8, 2: 4, 1: 2 };
 const totalPenalty = nearbyHazards.reduce((sum, h) => sum + (penaltyMap[h.severity] || 5), 0);
 const safetyScore = Math.max(5, Math.min(100, 100 - totalPenalty));

 const riskLabel =
 safetyScore >= 75 ? "Low Risk" : safetyScore >= 45 ? "Moderate Risk" : "High Risk";

 return {
 ...route,
 safetyScore,
 nearbyHazards,
 riskLabel,
 };
 });

 // Tag Safest and Fastest
 const maxSafety = Math.max(...scored.map((r) => r.safetyScore));
 const minDuration = Math.min(...scored.map((r) => r.durationMin));

 const safestIdx = scored.findIndex((r) => r.safetyScore === maxSafety);
 const fastestIdx = scored.findIndex((r) => r.durationMin === minDuration);

 return scored.map((r, i) => ({
 ...r,
 isSafest: i === safestIdx,
 isFastest: i === fastestIdx,
 }));
}