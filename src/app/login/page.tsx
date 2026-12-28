"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Navigation, ArrowLeft } from "lucide-react";
import { getSupabaseBrowserClient, setDemoUser } from "../../lib/hazards-realtime";

export default function LoginPage() {
 const router = useRouter();
 const [email, setEmail] = useState("");
 const [password, setPassword] = useState("");
 const [mode, setMode] = useState<"signin" | "signup">("signin");
 const [status, setStatus] = useState<string | null>(null);
 const [loading, setLoading] = useState(false);

 async function handleSubmit(e: React.FormEvent) {
 e.preventDefault();
 setLoading(true);
 setStatus(null);

 const supabase = getSupabaseBrowserClient();
 if (supabase) {
 const res =
 mode === "signin"
 ? await supabase.auth.signInWithPassword({ email, password })
 : await supabase.auth.signUp({ email, password });

 setLoading(false);
 if (res.error) {
 setStatus(res.error.message);
 return;
 }
 setDemoUser({ email, name: email.split("@")[0] || "Driver" });
 router.push("/map");
 return;
 }

 setDemoUser({ email: email || "driver@saferoute.app", name: (email || "Driver").split("@")[0] });
 setLoading(false);
 router.push("/map");
 }

 return (
 <main className="min-h-screen bg-zinc-950 text-white flex items-center justify-center px-4">
 <div className="w-full max-w-md bg-zinc-900 border border-zinc-800 rounded-2xl p-6 space-y-5">
 <div className="flex items-center justify-between">
 <Link href="/" className="inline-flex items-center gap-1.5 text-xs text-zinc-400 hover:text-white">
 <ArrowLeft className="w-4 h-4" /> Landing
 </Link>
 <div className="flex items-center gap-1.5 font-bold">
 <Navigation className="w-4 h-4 text-emerald-400" /> SafeRoute
 </div>
 </div>

 <div>
 <h1 className="text-2xl font-bold">{mode === "signin" ? "Sign in" : "Create account"}</h1>
 <p className="text-xs text-zinc-400 mt-1">
 Sign in to post community hazards and update live route scores.
 </p>
 </div>

 <form onSubmit={handleSubmit} className="space-y-3">
 <input
 type="email"
 required
 value={email}
 onChange={(e) => setEmail(e.target.value)}
 placeholder="you@example.com"
 className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm focus:border-emerald-500 focus:outline-none"
 />
 <input
 type="password"
 required
 value={password}
 onChange={(e) => setPassword(e.target.value)}
 placeholder="Password"
 className="w-full px-3 py-2.5 rounded-xl bg-zinc-950 border border-zinc-800 text-sm focus:border-emerald-500 focus:outline-none"
 />
 <button
 type="submit"
 disabled={loading}
 className="w-full py-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-zinc-950 font-semibold text-sm cursor-pointer"
 >
 {loading ? "Please wait..." : mode === "signin" ? "Sign In" : "Sign Up"}
 </button>
 </form>

 {status && <p className="text-xs text-amber-400">{status}</p>}

 <button
 type="button"
 onClick={() => setMode(mode === "signin" ? "signup" : "signin")}
 className="text-xs text-zinc-400 hover:text-emerald-400 cursor-pointer"
 >
 {mode === "signin" ? "Need an account? Sign up" : "Already have an account? Sign in"}
 </button>
 </div>
 </main>
 );
}