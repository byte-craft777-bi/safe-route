import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";

export async function GET() {
 const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
 const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

 if (!url || !key) {
 return NextResponse.json(
 { source: "unconfigured", message: "Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local", hazards: [] },
 { status: 503 }
 );
 }

 const supabase = createClient(url, key);
 const { data, error } = await supabase
 .from("hazards")
 .select("id,title,type,severity,lat,lng,description,author_name,helpful_count,created_at")
 .order("created_at", { ascending: false })
 .limit(100);

 if (error) {
 return NextResponse.json({ source: "error", message: error.message, hazards: [] }, { status: 500 });
 }

 return NextResponse.json({
 source: "supabase",
 updatedAt: new Date().toISOString(),
 hazards: data ?? [],
 });
}