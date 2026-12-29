import { getExpiresAtIso } from "@/lib/saferoute-policy";
import { isRoadRelevantRss } from "@/lib/saferoute-hygiene";
import { createClient } from "@supabase/supabase-js";
import type { Hazard } from "./safety";

export type LiveHazard = Hazard & {
 author_name?: string;
 author_email?: string;
 helpful_count?: number;
 created_at?: string;
};

export type HazardComment = {
 id: string;
 hazard_id: string;
 author_name: string;
 body: string;
 created_at: string;
};

const SESSION_KEY = "saferoute_user_v1";

export function getSupabaseBrowserClient() {
 const g = globalThis as typeof globalThis & {
 __safeRouteSupabaseClient?: ReturnType<typeof createClient> | null;
 };
 if (g.__safeRouteSupabaseClient) return g.__safeRouteSupabaseClient;

 const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
 const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
 if (!url || !key) return null;

 g.__safeRouteSupabaseClient = createClient(url, key);
 return g.__safeRouteSupabaseClient;
}

export async function fetchAllHazards(): Promise<LiveHazard[]> {
 const supabase = getSupabaseBrowserClient();
 if (!supabase) return [];

 const { data, error } = await supabase
 .from("hazards")
 .select("id,title,type,severity,lat,lng,description,author_name,author_email,helpful_count,created_at")
 .order("created_at", { ascending: false });

 if (error || !data) {
 console.error("Supabase fetchAllHazards error:", error?.message);
 return [];
 }
 return data as LiveHazard[];
}

export async function publishHazard(
 input: Omit<LiveHazard, "id" | "created_at" | "helpful_count">
): Promise<LiveHazard | null> {
 const supabase = getSupabaseBrowserClient();
 if (!supabase) return null;

 const { data, error } = await (supabase as any)
 .from("hazards")
 .insert({
      expires_at: getExpiresAtIso(input.type ?? "Traffic"),
 title: input.title,
 type: input.type,
 severity: input.severity,
 lat: input.lat,
 lng: input.lng,
 description: input.description ?? "",
 author_name: input.author_name ?? "Driver",
 author_email: input.author_email ?? null,
 })
 .select("id,title,type,severity,lat,lng,description,author_name,author_email,helpful_count,created_at")
 .single();

 if (error || !data) {
 console.error("Supabase publishHazard error:", error?.message);
 return null;
 }
 return data as LiveHazard;
}

export async function deleteHazard(hazardId: string): Promise<boolean> {
 const supabase = getSupabaseBrowserClient();
 if (!supabase) return false;

 const { data, error } = await (supabase as any)
 .from("hazards")
 .delete()
 .eq("id", hazardId)
 .select("id");

 if (error) {
 console.error("Supabase deleteHazard error:", error.message);
 return false;
 }
 if (!Array.isArray(data) || data.length === 0) {
 console.warn("Supabase deleteHazard deleted 0 rows (likely RLS policy).");
 return false;
 }
 return true;
}

export async function incrementHelpful(hazardId: string, currentCount: number): Promise<number> {
 const supabase = getSupabaseBrowserClient();
 if (!supabase) return currentCount;

 const next = currentCount + 1;
 await (supabase as any).from("hazards").update({ helpful_count: next }).eq("id", hazardId);
 return next;
}

export async function fetchComments(): Promise<HazardComment[]> {
 const supabase = getSupabaseBrowserClient();
 if (!supabase) return [];

 const { data, error } = await supabase
 .from("hazard_comments")
 .select("id,hazard_id,author_name,body,created_at")
 .order("created_at", { ascending: true });

 if (error || !data) return [];
 return data as HazardComment[];
}

export async function postComment(
 hazardId: string,
 authorName: string,
 body: string
): Promise<HazardComment | null> {
 const supabase = getSupabaseBrowserClient();
 if (!supabase) return null;

 const { data, error } = await (supabase as any)
 .from("hazard_comments")
 .insert({ hazard_id: hazardId, author_name: authorName, body })
 .select("id,hazard_id,author_name,body,created_at")
 .single();

 if (error || !data) return null;
 return data as HazardComment;
}

export function getDemoUser(): { email: string; name: string } | null {
 if (typeof window === "undefined") return null;
 try {
 const raw = window.localStorage.getItem(SESSION_KEY);
 return raw ? JSON.parse(raw) : null;
 } catch {
 return null;
 }
}

export function setDemoUser(user: { email: string; name: string } | null) {
 if (typeof window === "undefined") return;
 if (!user) window.localStorage.removeItem(SESSION_KEY);
 else window.localStorage.setItem(SESSION_KEY, JSON.stringify(user));
}
export type ExternalHazardReport = {
 id: string;
 external_url: string;
 title: string;
 source: string;
 published_at: string | null;
 created_at: string;
};

export async function fetchExternalReports(): Promise<ExternalHazardReport[]> {
 const supabase = getSupabaseBrowserClient();
 if (!supabase) return [];

 const { data, error } = await supabase
 .from("external_hazard_reports")
 .select("id,external_url,title,source,published_at,created_at")
 .order("created_at", { ascending: false })
 .limit(25);

 if (error || !data) return ([]).filter((r: { title?: string; external_url?: string; published_at?: string | null; source?: string }) => isRoadRelevantRss({ title: r.title ?? "", link: r.external_url ?? "", pubDate: r.published_at ?? undefined, source: r.source }));
 return data as ExternalHazardReport[];
}


