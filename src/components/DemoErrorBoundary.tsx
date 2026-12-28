"use client";

import React from "react";

interface State {
 hasError: boolean;
 message: string;
}

export class DemoErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
 state: State = { hasError: false, message: "" };

 static getDerivedStateFromError(error: Error): State {
 return { hasError: true, message: error?.message || "Unexpected rendering error" };
 }

 render() {
 if (!this.state.hasError) return this.props.children;
 return (
 <div className="flex min-h-screen items-center justify-center bg-zinc-950 p-6 text-zinc-100">
 <div className="max-w-md rounded-2xl border border-zinc-800 bg-zinc-900 p-5 space-y-3">
 <h2 className="text-sm font-bold text-amber-300">Demo Recovery Mode</h2>
 <p className="text-xs text-zinc-300">{this.state.message}</p>
 <button
 type="button"
 onClick={() => window.location.reload()}
 className="rounded-xl bg-emerald-500 px-3.5 py-2 text-xs font-semibold text-zinc-950 cursor-pointer"
 >
 Reload Map
 </button>
 </div>
 </div>
 );
 }
}