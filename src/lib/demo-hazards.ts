import type { Hazard } from "@/lib/safety";

export interface HazardSourceSummary {
 items: Hazard[];
 isDemoBaseline: boolean;
 baselineCount: number;
 communityCount: number;
 webCount: number;
}

export const DEMO_CORRIDOR_HAZARDS: Hazard[] = [
 {
 id: "demo-1",
 title: "Bridge approach congestion (demo baseline)",
 type: "traffic",
 severity: 2,
 lat: 6.165,
 lng: 6.725,
 description: "Fallback baseline shown when Supabase has 0 live reports.",
 },
 {
 id: "demo-2",
 title: "Pothole repair zone near Benin bypass (demo baseline)",
 type: "bad_road",
 severity: 3,
 lat: 6.335,
 lng: 5.6037,
 description: "Fallback baseline for corridor scoring demos.",
 },
 {
 id: "demo-3",
 title: "Evening checkpoint slowdown (demo baseline)",
 type: "security",
 severity: 2,
 lat: 7.8004,
 lng: 6.7333,
 description: "Fallback baseline for corridor scoring demos.",
 },
];

export function resolveHazardsForScoring(
 liveHazards: Hazard[] | null | undefined,
 webCount = 0
): HazardSourceSummary {
 const cleanLive = Array.isArray(liveHazards) ? liveHazards : [];
 if (cleanLive.length > 0) {
 return {
 items: cleanLive,
 isDemoBaseline: false,
 baselineCount: 0,
 communityCount: cleanLive.length,
 webCount,
 };
 }
 return {
 items: DEMO_CORRIDOR_HAZARDS,
 isDemoBaseline: true,
 baselineCount: DEMO_CORRIDOR_HAZARDS.length,
 communityCount: 0,
 webCount,
 };
}