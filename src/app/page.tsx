import Link from "next/link";

const FEATURES = [
 {
 title: "Fastest vs. Safest Scoring",
 description:
 "Compare routes side-by-side using real corridor geometry from OSRM and transparent 0 100 safety scores instead of blind ETA-only navigation.",
 },
 {
 title: "Live Community Hazard Feed",
 description:
 "Drivers report bad roads, floods, checkpoints, accidents, and traffic directly into Supabase so alerts appear immediately on the Live Map.",
 },
 {
 title: "Unverified Web Signal Aggregation",
 description:
 "Pulls regional road-safety and flood news via RSS alongside community reports, clearly separating verified DB entries from unverified web alerts.",
 },
 {
 title: "Condition Tester Simulator",
 description:
 "Stress-test routes under different traffic levels and vehicle types including sedan, SUV, motorcycle, bus, truck, and great-circle flight arcs.",
 },
];

const CORRIDORS = [
 {
 name: "Onitsha Abuja",
 distance: "485 km",
 eta: "6h 25m base",
 note: "Cross-corridor scoring with fastest vs. safest alternatives.",
 },
 {
 name: "Onitsha Lagos",
 distance: "460 km",
 eta: "5h 27m base",
 note: "Major intercity route with community & demo baseline hazard checks.",
 },
 {
 name: "Benin City Warri",
 distance: "99 km",
 eta: "1h 16m base",
 note: "Short regional testbed ideal for rapid condition simulation.",
 },
];

const STEPS = [
 {
 step: "01",
 title: "Pick Your Corridor",
 text: "Enter origin and destination on the Live Map to pull primary and alternate road geometry.",
 },
 {
 step: "02",
 title: "Inspect Hazards & Score",
 text: "Review 0 100 safety ratings, Demo Baseline fallbacks when live rows are empty, and nearby community alerts.",
 },
 {
 step: "03",
 title: "Simulate Conditions",
 text: "Open Test in Different Conditions to compare ETAs across traffic multipliers and vehicle modes before dispatch.",
 },
];

export default function HomePage() {
 return (
 <main className="min-h-screen bg-zinc-950 text-zinc-100">
 {/* Top Navbar */}
 <header className="sticky top-0 z-20 border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur">
 <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-4">
 <div className="flex items-center gap-2.5">
 <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-500/15 text-emerald-400 font-bold">
 S
 </span>
 <span className="text-base font-bold tracking-tight text-white">SafeRoute</span>
 <span className="rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-300">
 Hackathon Build
 </span>
 </div>

 <nav className="flex items-center gap-3 text-xs font-medium">
 <Link
 href="/community"
 className="rounded-lg border border-zinc-800 bg-zinc-900 px-3.5 py-2 text-zinc-200 hover:border-zinc-700 hover:text-white transition"
 >
 Community
 </Link>
 <Link
 href="/map"
 className="rounded-lg bg-emerald-500 px-3.5 py-2 font-semibold text-zinc-950 hover:bg-emerald-400 transition"
 >
 Open Live Map
 </Link>
 </nav>
 </div>
 </header>

 {/* Hero Section */}
 <section className="mx-auto max-w-6xl px-6 pb-16 pt-20">
 <div className="max-w-3xl space-y-6">
 <div className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-900/80 px-3 py-1 text-xs text-zinc-300">
 <span className="h-2 w-2 rounded-full bg-emerald-400" />
 Live DB Ready Transparent Demo Baseline Non-live Condition Simulator
 </div>

 <h1 className="text-4xl font-extrabold tracking-tight text-white sm:text-5xl">
 Navigate corridors by <span className="text-emerald-400">safety context</span>, not just shortest ETA.
 </h1>

 <p className="text-base leading-relaxed text-zinc-400 sm:text-lg">
 SafeRoute helps intercity commuters compare fastest and safest routes using Leaflet maps,
 OSRM routing, real-time Supabase hazard reports, and unverified web news signals with honest
 attribution so you always know what is live and what is simulated.
 </p>

 <div className="flex flex-wrap items-center gap-3 pt-2">
 <Link
 href="/map"
 className="rounded-xl bg-emerald-500 px-5 py-3 text-sm font-semibold text-zinc-950 hover:bg-emerald-400 transition"
 >
 Launch Live Map 
 </Link>
 <Link
 href="/community"
 className="rounded-xl border border-zinc-700 bg-zinc-900 px-5 py-3 text-sm font-semibold text-zinc-100 hover:border-zinc-500 transition"
 >
 Post a Road Hazard
 </Link>
 <Link
 href="/login"
 className="rounded-xl border border-zinc-800 px-5 py-3 text-sm font-medium text-zinc-400 hover:text-white transition"
 >
 Sign In
 </Link>
 </div>
 </div>

 {/* Quick Stats */}
 <div className="mt-14 grid grid-cols-1 gap-4 sm:grid-cols-3">
 <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
 <div className="text-xs uppercase tracking-wider text-zinc-500">Scoring Model</div>
 <div className="mt-1 text-2xl font-bold text-white">0 100 Score</div>
 <p className="mt-1 text-xs text-zinc-400">Compares Fastest vs. Safest corridors with explicit hazard attribution.</p>
 </div>
 <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
 <div className="text-xs uppercase tracking-wider text-zinc-500">Simulation Modes</div>
 <div className="mt-1 text-2xl font-bold text-emerald-400">6 Vehicles</div>
 <p className="mt-1 text-xs text-zinc-400">Car, SUV, motorcycle, bus, truck, and great-circle plane arc comparison.</p>
 </div>
 <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
 <div className="text-xs uppercase tracking-wider text-zinc-500">Data Integrity</div>
 <div className="mt-1 text-2xl font-bold text-white">Honest Labels</div>
 <p className="mt-1 text-xs text-zinc-400">Clearly separates Live DB, Demo Baseline, and Unverified Web Reports.</p>
 </div>
 </div>
 </section>

 {/* Core Features */}
 <section className="border-t border-zinc-800/80 bg-zinc-900/20">
 <div className="mx-auto max-w-6xl px-6 py-16">
 <div className="mb-10 max-w-2xl">
 <h2 className="text-2xl font-bold text-white">Built for real-world corridor decisions</h2>
 <p className="mt-2 text-sm text-zinc-400">
 Every module is designed to give travelers actionable context before hitting the road.
 </p>
 </div>

 <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
 {FEATURES.map((f) => (
 <div key={f.title} className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6">
 <h3 className="text-base font-semibold text-white">{f.title}</h3>
 <p className="mt-2 text-sm leading-relaxed text-zinc-400">{f.description}</p>
 </div>
 ))}
 </div>
 </div>
 </section>

 {/* Sample Corridors */}
 <section className="border-t border-zinc-800/80">
 <div className="mx-auto max-w-6xl px-6 py-16">
 <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
 <div>
 <h2 className="text-2xl font-bold text-white">Featured demo corridors</h2>
 <p className="mt-1 text-sm text-zinc-400">
 Test these intercity pairs directly on the Live Map.
 </p>
 </div>
 <Link href="/map" className="text-xs font-semibold text-emerald-400 hover:text-emerald-300">
 Try on Live Map 
 </Link>
 </div>

 <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
 {CORRIDORS.map((c) => (
 <div key={c.name} className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-5">
 <div className="text-sm font-bold text-white">{c.name}</div>
 <div className="mt-1 text-xs font-medium text-emerald-400">
 {c.distance} {c.eta}
 </div>
 <p className="mt-2 text-xs leading-relaxed text-zinc-400">{c.note}</p>
 </div>
 ))}
 </div>
 </div>
 </section>

 {/* How It Works */}
 <section className="border-t border-zinc-800/80 bg-zinc-900/20">
 <div className="mx-auto max-w-6xl px-6 py-16">
 <h2 className="mb-8 text-2xl font-bold text-white">How SafeRoute works</h2>
 <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
 {STEPS.map((s) => (
 <div key={s.step} className="rounded-2xl border border-zinc-800 bg-zinc-950 p-6">
 <div className="text-xs font-bold tracking-widest text-emerald-400">STEP {s.step}</div>
 <h3 className="mt-2 text-base font-semibold text-white">{s.title}</h3>
 <p className="mt-2 text-sm text-zinc-400">{s.text}</p>
 </div>
 ))}
 </div>
 </div>
 </section>

 {/* Transparency Banner + Footer */}
 <footer className="border-t border-zinc-800/80">
 <div className="mx-auto max-w-6xl px-6 py-10 space-y-6">
 <div className="rounded-xl border border-amber-500/30 bg-amber-950/20 p-4 text-xs leading-relaxed text-amber-200">
 <strong>Transparency note:</strong> When Supabase has no live reports on a corridor, SafeRoute
 displays a labeled <em>Demo Baseline</em> so routes are not falsely presented as zero-risk.
 Condition Tester multipliers are non-live simulation assumptions.
 </div>

 <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-zinc-500">
 <div>SafeRoute Corridor Safety &amp; Community</div>
 <div className="flex items-center gap-4">
 <Link href="/map" className="hover:text-zinc-300">Live Map</Link>
 <Link href="/community" className="hover:text-zinc-300">Community</Link>
 <Link href="/login" className="hover:text-zinc-300">Login</Link>
 </div>
 </div>
 </div>
 </footer>
 </main>
 );
}