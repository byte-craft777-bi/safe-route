export type HazardCategory = "Traffic" | "Bad Road" | "Flood" | "Security" | "Accident";

export interface RssReportItem {
  title: string;
  link?: string;
  pubDate?: string;
  source?: string;
}

const INCLUDE_TERMS = [
  "highway", "expressway", "road", "bridge", "junction", "corridor",
  "traffic", "gridlock", "potshole", "pothole", "lane", "closure",
  "frsc", "collision", "pileup", "overturned", "tanker", "checkpoint",
  "onitsha", "asaba", "lagos", "ibadan", "abuja", "benin", "warri",
  "awka", "enugu", "owerri", "port harcourt", "lokoja"
];

const EXCLUDE_TERMS = [
  "boat", "capsizes", "capsized", "ferry", "marine", "waterway",
  "aircraft", "plane crash", "air force", "jet", "helicopter",
  "movie", "nollywood", "music", "celebrity", "graves", "funeral"
];

export function isRoadRelevantRss(item: RssReportItem, maxAgeHours = 72): boolean {
  const text = `${item.title ?? ""} ${item.source ?? ""}`.toLowerCase();

  if (EXCLUDE_TERMS.some((term) => text.includes(term))) {
    return false;
  }

  const hasRoadSignal = INCLUDE_TERMS.some((term) => text.includes(term));
  if (!hasRoadSignal) {
    return false;
  }

  if (item.pubDate) {
    const parsed = Date.parse(item.pubDate);
    if (!Number.isNaN(parsed)) {
      const ageHours = (Date.now() - parsed) / (1000 * 60 * 60);
      if (ageHours > maxAgeHours) {
        return false;
      }
    }
  }

  return true;
}

export function getReportTtlHours(category: HazardCategory): number {
  switch (category) {
    case "Traffic":
      return 6;
    case "Accident":
      return 12;
    case "Security":
      return 24;
    case "Flood":
      return 48;
    case "Bad Road":
      return 168; // 7 days unless cleared
  }
}

export function isReportExpired(createdAtIso: string, category: HazardCategory): boolean {
  const created = Date.parse(createdAtIso);
  if (Number.isNaN(created)) return false;
  const ttlMs = getReportTtlHours(category) * 60 * 60 * 1000;
  return Date.now() - created > ttlMs;
}
