"use client";

import { useEffect, useRef } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Hazard, RouteOption } from "../lib/safety";

interface SafeMapProps {
 routes: RouteOption[];
 hazards: Hazard[];
 selectedRouteIndex: number;
}

const SEVERITY_COLOR: Record<number, string> = {
 5: "#ef4444",
 4: "#f97316",
 3: "#eab308",
 2: "#3b82f6",
 1: "#22c55e",
};

export default function SafeMap({ routes, hazards, selectedRouteIndex }: SafeMapProps) {
 const mapContainerRef = useRef<HTMLDivElement | null>(null);
 const mapRef = useRef<L.Map | null>(null);
 const layerGroupRef = useRef<L.LayerGroup | null>(null);

 useEffect(() => {
 if (!mapContainerRef.current || mapRef.current) return;

 const map = L.map(mapContainerRef.current, {
 center: [6.45, 5.1],
 zoom: 7,
 zoomControl: false,
 });

 L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
 attribution: "&copy; OpenStreetMap contributors",
 maxZoom: 19,
 }).addTo(map);

 L.control.zoom({ position: "bottomright" }).addTo(map);

 layerGroupRef.current = L.layerGroup().addTo(map);
 mapRef.current = map;

 return () => {
 map.remove();
 mapRef.current = null;
 };
 }, []);

 useEffect(() => {
 if (!mapRef.current || !layerGroupRef.current) return;
 const group = layerGroupRef.current;
 group.clearLayers();

 // Draw unselected routes first (behind)
 routes.forEach((route, idx) => {
 if (idx === selectedRouteIndex) return;
 L.polyline(route.coordinates, {
 color: "#64748b",
 weight: 4,
 opacity: 0.55,
 dashArray: "8 8",
 }).addTo(group);
 });

 // Draw selected route on top (bright emerald)
 const activeRoute = routes[selectedRouteIndex];
 if (activeRoute) {
 const polyline = L.polyline(activeRoute.coordinates, {
 color: "#10b981",
 weight: 6,
 opacity: 0.95,
 }).addTo(group);
 mapRef.current.fitBounds(polyline.getBounds(), { padding: [60, 60] });
 }

 // Draw hazard pins
 hazards.forEach((h) => {
 const color = SEVERITY_COLOR[h.severity] || "#f97316";
 const marker = L.circleMarker([h.lat, h.lng], {
 radius: 6 + h.severity,
 fillColor: color,
 color: "#09090b",
 weight: 2,
 fillOpacity: 0.9,
 }).addTo(group);

 marker.bindPopup(`
 <div style="min-width:180px;font-family:sans-serif;">
 <strong style="font-size:13px;">${h.title}</strong><br/>
 <span style="font-size:11px;text-transform:uppercase;color:${color};font-weight:700;">
 ${h.type.replace("_", " ")} Severity ${h.severity}/5
 </span>
 <p style="margin:6px 0 0;font-size:12px;">${h.description || ""}</p>
 </div>
 `);
 });
 }, [routes, hazards, selectedRouteIndex]);

 return <div ref={mapContainerRef} className="w-full h-screen" />;
}