import { Suspense } from "react";
import NavigateClient from "@/components/NavigateClient";

async function NavigateContent({
 searchParams,
}: {
 searchParams: Promise<{ origin?: string; destination?: string }>;
}) {
 const params = await searchParams;
 return (
 <NavigateClient
 initialOrigin={params.origin || "Onitsha, Nigeria"}
 initialDestination={params.destination || "Abuja, Nigeria"}
 />
 );
}

export default function NavigatePage({
 searchParams,
}: {
 searchParams: Promise<{ origin?: string; destination?: string }>;
}) {
 return (
 <Suspense
 fallback={
 <div className="min-h-screen bg-zinc-950 text-zinc-300 flex items-center justify-center text-sm">
 Loading turn-by-turn navigation...
 </div>
 }
 >
 <NavigateContent searchParams={searchParams} />
 </Suspense>
 );
}