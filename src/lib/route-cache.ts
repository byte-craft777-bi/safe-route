export interface DemoCorridorPreset {
 id: string;
 label: string;
 from: string;
 to: string;
 coords: [number, number][]; // [lat, lng] fallback if live routing stalls
 distanceKm: number;
 durationMin: number;
}

export const DEMO_PRESETS: DemoCorridorPreset[] = [
 {
 id: "onitsha-abuja",
 label: "Onitsha Abuja",
 from: "Onitsha, Nigeria",
 to: "Abuja, Nigeria",
 coords: [
 [6.1455, 6.7885],
 [7.8004, 6.7333],
 [9.0765, 7.3986],
 ],
 distanceKm: 485,
 durationMin: 385,
 },
 {
 id: "onitsha-lagos",
 label: "Onitsha Lagos",
 from: "Onitsha, Nigeria",
 to: "Lagos, Nigeria",
 coords: [
 [6.1455, 6.7885],
 [6.335, 5.6037],
 [6.5244, 3.3792],
 ],
 distanceKm: 460,
 durationMin: 327,
 },
 {
 id: "onitsha-asaba",
 label: "Onitsha Asaba",
 from: "Onitsha, Nigeria",
 to: "Asaba, Nigeria",
 coords: [
 [6.1455, 6.7885],
 [6.205, 6.695],
 ],
 distanceKm: 14,
 durationMin: 11,
 },
];

const CACHE_TTL_MS = 5 * 60 * 1000;
const cache = new Map<string, { expiresAt: number; payload: unknown }>();

export function getCachedRoute<T>(key: string): T | null {
 const entry = cache.get(key);
 if (!entry) return null;
 if (Date.now() > entry.expiresAt) {
 cache.delete(key);
 return null;
 }
 return entry.payload as T;
}

export function setCachedRoute<T>(key: string, payload: T): void {
 cache.set(key, { expiresAt: Date.now() + CACHE_TTL_MS, payload });
}

export async function fetchJsonWithTimeout<T>(
 url: string,
 timeoutMs = 4500
): Promise<T> {
 const controller = new AbortController();
 const timer = window.setTimeout(() => controller.abort(), timeoutMs);
 try {
 const res = await fetch(url, { signal: controller.signal });
 if (!res.ok) throw new Error(`HTTP ${res.status}`);
 return (await res.json()) as T;
 } finally {
 window.clearTimeout(timer);
 }
}