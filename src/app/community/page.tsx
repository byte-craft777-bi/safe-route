"use client";
import { LocationPickerBar } from "@/components/LocationPickerBar";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
 Navigation,
 Map as MapIcon,
 Heart,
 MessageCircle,
 Send,
 ShieldAlert,
 LogIn,
 MapPin,
 Radio,
 Trash2,
} from "lucide-react";
import type { Hazard } from "../../lib/safety";
import {
 fetchAllHazards,
 fetchComments,
 getDemoUser,
 getSupabaseBrowserClient,
 incrementHelpful,
 postComment,
 publishHazard,
 deleteHazard,
 type HazardComment,
 type LiveHazard,
} from "../../lib/hazards-realtime";
import { fetchExternalReports, type ExternalHazardReport } from "../../lib/hazards-realtime";

export default function CommunityPage() {
 const [hazards, setHazards] = useState<LiveHazard[]>([]);
 const [externalReports, setExternalReports] = useState<ExternalHazardReport[]>([]);
 useEffect(() => {
 let active = true;
 fetchExternalReports().then((rows) => {
 if (active) setExternalReports(rows);
 });
 return () => {
 active = false;
 };
 }, []);
 const [comments, setComments] = useState<HazardComment[]>([]);
 const [user, setUser] = useState<{ email: string; name: string } | null>(null);
 const [connected, setConnected] = useState(false);

 const [title, setTitle] = useState("");
 const [body, setBody] = useState("");
 const [type, setType] = useState<Hazard["type"]>("bad_road");
 const [severity, setSeverity] = useState(4);
 const [lat, setLat] = useState("");
 const [lng, setLng] = useState("");
 const [filter, setFilter] = useState<string>("all");
 const [submitting, setSubmitting] = useState(false);
 const [draftComment, setDraftComment] = useState<Record<string, string>>({});

 async function refreshAll() {
 const [h, c] = await Promise.all([fetchAllHazards(), fetchComments()]);
 setHazards(h);
 setComments(c);
 }

 useEffect(() => {
 setUser(getDemoUser());
 const supabase = getSupabaseBrowserClient();
 setConnected(!!supabase);
 refreshAll();

 if (!supabase) return;
 const channel = supabase
 .channel("community-live")
 .on("postgres_changes", { event: "*", schema: "public", table: "hazards" }, refreshAll)
 .on("postgres_changes", { event: "*", schema: "public", table: "hazard_comments" }, refreshAll)
 .subscribe();

 return () => {
 supabase.removeChannel(channel);
 };
 }, []);

 async function handleCreatePost(e: React.FormEvent) {
 e.preventDefault();
 if (!title.trim() || !lat || !lng) return;
 setSubmitting(true);
 const created = await publishHazard({
 title: title.trim(),
 type,
 severity,
 lat: parseFloat(lat),
 lng: parseFloat(lng),
 description: body.trim(),
 author_name: user?.name || "Driver",
 author_email: user?.email || undefined,
 });
 setSubmitting(false);
 if (created) {
 setHazards((prev) => [created, ...prev]);
 setTitle("");
 setBody("");
 }
 }

 async function handleDelete(post: LiveHazard) {
 const isOwner =
 !!user &&
 ((post.author_email && post.author_email === user.email) ||
 post.author_name === user.name);
 if (!isOwner) return;
 if (!window.confirm("Delete this post?")) return;
 const ok = await deleteHazard(post.id);
 if (ok) {
 setHazards((prev) => prev.filter((h) => h.id !== post.id));
 }
 }

 async function handleHelpful(post: LiveHazard) {
 const next = await incrementHelpful(post.id, post.helpful_count || 0);
 setHazards((prev) => prev.map((h) => (h.id === post.id ? { ...h, helpful_count: next } : h)));
 }

 async function handleReply(hazardId: string) {
 const text = (draftComment[hazardId] || "").trim();
 if (!text) return;
 const created = await postComment(hazardId, user?.name || "Driver", text);
 if (created) {
 setComments((prev) => [...prev, created]);
 setDraftComment((prev) => ({ ...prev, [hazardId]: "" }));
 }
 }

 const visiblePosts = filter === "all" ? hazards : hazards.filter((h) => h.type === filter);

 return (
 <div className="min-h-screen bg-zinc-950 text-white">
 <header className="sticky top-0 z-30 bg-zinc-900/95 backdrop-blur border-b border-zinc-800">
 <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
 <Link href="/" className="flex items-center gap-2 font-bold text-lg">
 <Navigation className="w-5 h-5 text-emerald-400" />
 <span>SafeRoute</span>
 <span className="text-xs px-2 py-0.5 rounded-full bg-zinc-800 text-zinc-300 font-normal">
 Community
 </span>
 </Link>
 <div className="flex items-center gap-2">
 <span className={`hidden sm:inline-flex items-center gap-1 text-[11px] px-2.5 py-1 rounded-full border ${
 connected ? "bg-emerald-500/15 border-emerald-500/30 text-emerald-400" : "bg-amber-500/15 border-amber-500/30 text-amber-400"
 }`}>
 <Radio className="w-3 h-3" /> {connected ? "Live DB Connected" : "Add Supabase Keys"}
 </span>
 <Link href="/map" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 text-xs font-semibold">
 <MapIcon className="w-3.5 h-3.5" /> Live Map
 </Link>
 <Link href="/login" className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs">
 <LogIn className="w-3.5 h-3.5" /> {user ? user.name : "Sign In"}
 </Link>
 </div>
 </div>
 </header>

 <main className="max-w-5xl mx-auto px-4 py-6 space-y-6">
 <form onSubmit={handleCreatePost} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-5 space-y-3 shadow-xl">
 <div className="flex items-center gap-3">
 <div className="w-10 h-10 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center font-bold text-emerald-400">
 {(user?.name || "D")[0].toUpperCase()}
 </div>
 <input
 required
 value={title}
 onChange={(e) => setTitle(e.target.value)}
 placeholder={`What's happening on the road, ${user?.name || "driver"}?`}
 className="flex-1 bg-zinc-950 border border-zinc-800 rounded-full px-4 py-2 text-sm focus:border-emerald-500 focus:outline-none"
 />
 </div>

 <textarea
 value={body}
 onChange={(e) => setBody(e.target.value)}
 rows={2}
 placeholder="Share details, lane closures, checkpoints, or safety tips..."
 className="w-full bg-zinc-950 border border-zinc-800 rounded-xl px-3.5 py-2 text-sm focus:border-emerald-500 focus:outline-none"
 />

 <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-xs">
 <select value={type} onChange={(e) => setType(e.target.value as Hazard["type"])} className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2">
 <option value="bad_road">Bad Road</option>
 <option value="flood">Flood</option>
 <option value="security">Security</option>
 <option value="accident">Accident</option>
 <option value="traffic">Traffic</option>
 </select>
 <select value={severity} onChange={(e) => setSeverity(Number(e.target.value))} className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2">
 <option value={1}>Severity 1</option>
 <option value={2}>Severity 2</option>
 <option value={3}>Severity 3</option>
 <option value={4}>Severity 4</option>
 <option value={5}>Severity 5</option>
 </select>
 <LocationPickerBar
  lat={lat}
  lng={lng}
  onChangeCoords={(nextLat, nextLng) => {
    setLat(nextLat);
    setLng(nextLng);
  }}
/>
<input required value={lat} onChange={(e) => setLat(e.target.value)} placeholder="Latitude (e.g. 6.335)" className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2" />
 <input required value={lng} onChange={(e) => setLng(e.target.value)} placeholder="Longitude (e.g. 5.603)" className="bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-2" />
 <button
 type="submit"
 disabled={submitting || !connected}
 className="col-span-2 sm:col-span-1 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-50 text-zinc-950 font-semibold cursor-pointer"
 >
 {submitting ? "Posting..." : "Post Live"}
 </button>
 </div>
 </form>

 <div className="flex items-center gap-2 overflow-x-auto pb-1 text-xs">
 {["all", "bad_road", "flood", "security", "accident", "traffic"].map((tab) => (
 <button
 key={tab}
 type="button"
 onClick={() => setFilter(tab)}
 className={`px-3.5 py-1.5 rounded-full border capitalize whitespace-nowrap cursor-pointer ${
 filter === tab
 ? "bg-emerald-500 text-zinc-950 border-emerald-500 font-semibold"
 : "bg-zinc-900 border-zinc-800 text-zinc-300 hover:border-zinc-700"
 }`}
 >
 {tab.replace("_", " ")}
 </button>
 ))}
 </div>

 {visiblePosts.length === 0 ? (
 <div className="bg-zinc-900/60 border border-dashed border-zinc-800 rounded-2xl p-10 text-center space-y-2">
 <p className="text-sm font-medium text-zinc-300">No live hazards posted yet.</p>
 <p className="text-xs text-zinc-500">
 {connected
 ? "Post your first real hazard above it will save to Supabase and appear immediately on the Live Map."
 : "Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local to enable live community posts."}
 </p>
 </div>
 ) : (
 <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
 {visiblePosts.map((post) => {
 const postComments = comments.filter((c) => c.hazard_id === post.id);
 return (
 <article key={post.id} className="bg-zinc-900 border border-zinc-800 rounded-2xl p-4 flex flex-col justify-between gap-3">
 <div className="space-y-2.5">
 <div className="flex items-start justify-between gap-2">
 <div className="flex items-center gap-2.5 min-w-0">
 <div className="w-9 h-9 shrink-0 rounded-full bg-zinc-800 flex items-center justify-center text-xs font-bold text-emerald-400">
 {(post.author_name || "D")[0].toUpperCase()}
 </div>
 <div className="min-w-0">
 <h2 className="text-sm font-semibold truncate">{post.title}</h2>
 <div className="text-[11px] text-amber-400 uppercase flex items-center gap-1">
 <ShieldAlert className="w-3 h-3 shrink-0" />
 <span>{post.type.replace("_", " ")} Severity {post.severity}/5</span>
 </div>
 </div>
 </div>
 <div className="flex items-center gap-2 shrink-0">
 <Link href="/map" className="text-xs text-emerald-400 hover:underline">
 Map
 </Link>
 {user &&
 ((post.author_email && post.author_email === user.email) ||
 post.author_name === user.name) && (
 <button
 type="button"
 onClick={() => handleDelete(post)}
 title="Delete your post"
 className="inline-flex items-center gap-1 text-xs text-rose-400 hover:text-rose-300 cursor-pointer"
 >
 <Trash2 className="w-3.5 h-3.5" /> Delete
 </button>
 )}
 </div>
 </div>

 {post.description && (
 <p className="text-sm text-zinc-300 leading-relaxed">{post.description}</p>
 )}

 <div className="inline-flex items-center gap-1 text-[11px] text-zinc-500">
 <MapPin className="w-3 h-3" /> {Number(post.lat).toFixed(4)}, {Number(post.lng).toFixed(4)}
 </div>
 </div>

 <div className="space-y-2.5 pt-2 border-t border-zinc-800">
 <div className="flex items-center gap-4 text-xs">
 <button type="button" onClick={() => handleHelpful(post)} className="inline-flex items-center gap-1.5 text-zinc-400 hover:text-rose-400 cursor-pointer">
 <Heart className="w-4 h-4" /> Helpful ({post.helpful_count || 0})
 </button>
 <span className="inline-flex items-center gap-1.5 text-zinc-400">
 <MessageCircle className="w-4 h-4" /> Comments ({postComments.length})
 </span>
 </div>

 {postComments.length > 0 && (
 <div className="space-y-1.5 bg-zinc-950/70 rounded-xl p-2.5 max-h-32 overflow-y-auto">
 {postComments.map((c) => (
 <div key={c.id} className="text-xs">
 <span className="font-semibold text-zinc-200">{c.author_name}: </span>
 <span className="text-zinc-400">{c.body}</span>
 </div>
 ))}
 </div>
 )}

 <div className="flex gap-2">
 <input
 value={draftComment[post.id] || ""}
 onChange={(e) => setDraftComment((prev) => ({ ...prev, [post.id]: e.target.value }))}
 onKeyDown={(e) => {
 if (e.key === "Enter") {
 e.preventDefault();
 handleReply(post.id);
 }
 }}
 placeholder="Write a comment..."
 className="flex-1 bg-zinc-950 border border-zinc-800 rounded-xl px-3 py-1.5 text-xs focus:border-emerald-500 focus:outline-none"
 />
 <button type="button" onClick={() => handleReply(post.id)} className="px-3 py-1.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-xs inline-flex items-center gap-1 cursor-pointer">
 <Send className="w-3.5 h-3.5" /> Reply
 </button>
 </div>
 </div>
 </article>
 );
 })}
 </div>
 )}
 <section className="mt-8 rounded-2xl border border-zinc-800 bg-zinc-900/80 p-4 space-y-3">
 <div className="flex items-center justify-between">
 <h2 className="text-sm font-semibold text-zinc-100">Web Reports (Unverified)</h2>
 <span className="text-xs text-zinc-400">{externalReports.length} items</span>
 </div>
 {externalReports.length === 0 ? (
 <p className="text-xs text-zinc-400">No external web reports synced yet.</p>
 ) : (
 <ul className="space-y-2">
 {externalReports.map((item) => (
 <li key={item.id} className="rounded-xl border border-zinc-800 bg-zinc-950/70 p-3">
 <a
 href={item.external_url}
 target="_blank"
 rel="noopener noreferrer"
 className="text-xs font-medium text-sky-400 hover:underline"
 >
 {item.title}
 </a>
 <div className="mt-1 text-[11px] text-zinc-400">
 Source: {item.source}{item.published_at ? ` ${item.published_at}` : ""}
 </div>
 </li>
 ))}
 </ul>
 )}
 </section>

 </main>
 </div>
 );
}

