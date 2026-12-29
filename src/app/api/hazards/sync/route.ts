import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { isRoadRelevantRss } from "@/lib/saferoute-hygiene";

type ExternalRow = {
 external_url: string;
 title: string;
 source: string;
 published_at: string | null;
};

const GDELT_URL =
 "https://api.gdeltproject.org/api/v2/doc/doc?query=Nigeria%20road%20accident&mode=ArtList&maxrecords=25&format=json";
const RSS_URL =
 "https://news.google.com/rss/search?q=Nigeria+road+accident+OR+highway+OR+flood&hl=en-NG&gl=NG&ceid=NG:en";

async function fetchWithTimeout(url: string, ms: number, accept: string): Promise<string> {
 const controller = new AbortController();
 const timer = setTimeout(() => controller.abort(), ms);
 try {
 const res = await fetch(url, {
 cache: "no-store",
 signal: controller.signal,
 headers: {
 Accept: accept,
 "User-Agent": "SafeRouteSync/1.0",
 },
 });
 if (!res.ok) throw new Error(`HTTP ${res.status}`);
 return await res.text();
 } finally {
 clearTimeout(timer);
 }
}

async function fetchFromGdelt(): Promise<ExternalRow[]> {
 const text = await fetchWithTimeout(GDELT_URL, 6000, "application/json");
 const payload = JSON.parse(text) as {
 articles?: Array<{ url?: string; title?: string; seendate?: string }>;
 };
 return (payload.articles ?? [])
 .filter((a) => a.url && a.title)
 .map((a) => ({
 external_url: a.url!,
 title: a.title!.slice(0, 140),
 source: "gdelt",
 published_at: a.seendate ?? null,
 }));
}

async function fetchFromGoogleRss(): Promise<ExternalRow[]> {
 const xml = await fetchWithTimeout(RSS_URL, 8000, "application/rss+xml, text/xml");
 const items = [...xml.matchAll(/<item>([\s\S]*?)<\/item>/g)];
 const rows: ExternalRow[] = [];

 for (const match of items.slice(0, 25)) {
 const block = match[1];
 const titleMatch = block.match(/<title>(?:<!\[CDATA\[)?([\s\S]*?)(?:\]\]>)?<\/title>/);
 const linkMatch = block.match(/<link>([\s\S]*?)<\/link>/);
 const pubMatch = block.match(/<pubDate>([\s\S]*?)<\/pubDate>/);
 const title = titleMatch?.[1]?.trim();
 const link = linkMatch?.[1]?.trim();
 if (title && link) {
 rows.push({
 external_url: link,
 title: title.slice(0, 140),
 source: "google_news_rss",
 published_at: pubMatch?.[1]?.trim() ?? null,
 });
 }
 }
 return rows;
}

export async function POST() {
 const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
 const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

 if (!url || !serviceKey) {
 return NextResponse.json(
 { ok: false, error: "Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY" },
 { status: 500 }
 );
 }

 let rows: ExternalRow[] = [];
 let usedSource = "gdelt";
 let gdeltError: string | null = null;

 try {
 rows = await fetchFromGdelt();
 } catch (err) {
 gdeltError = err instanceof Error ? err.message : String(err);
 usedSource = "google_news_rss";
 try {
 rows = await fetchFromGoogleRss();
 } catch (rssErr) {
 return NextResponse.json(
 {
 ok: false,
 error: "All external feeds failed",
 gdelt: gdeltError,
 rss: rssErr instanceof Error ? rssErr.message : String(rssErr),
 },
 { status: 502 }
 );
 }
 }

  const filteredRows = rows.filter((row) =>
    isRoadRelevantRss({
      title: row.title,
      link: row.external_url,
      pubDate: row.published_at ?? undefined,
      source: row.source,
    })
  );

  if (filteredRows.length === 0) {
    return NextResponse.json({
      ok: true,
      source: usedSource,
      synced: 0,
      fetched: rows.length,
      filteredOut: rows.length,
      gdeltFallback: gdeltError,
    });
  }

 const supabase = createClient(url, serviceKey, {
 auth: { persistSession: false, autoRefreshToken: false },
 });

 const { error } = await supabase
 .from("external_hazard_reports")
 .upsert(filteredRows, { onConflict: "external_url", ignoreDuplicates: true });

 if (error) {
 return NextResponse.json({ ok: false, error: error.message }, { status: 500 });
 }

 return NextResponse.json({
 ok: true,
 source: usedSource,
 synced: filteredRows.length, fetched: rows.length,
 gdeltFallback: gdeltError,
 });
}

