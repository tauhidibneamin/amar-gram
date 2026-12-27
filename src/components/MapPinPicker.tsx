import { useEffect, useRef, useState } from "react";

declare global {
  interface Window { L?: any; __amarGramLeaflet?: Promise<void>; }
}
type Props = { latitude: number | null; longitude: number | null; onChange: (latitude: number, longitude: number) => void };

function loadLeaflet(): Promise<void> {
  if (window.L) return Promise.resolve();
  if (window.__amarGramLeaflet) return window.__amarGramLeaflet;
  window.__amarGramLeaflet = new Promise((resolve, reject) => {
    if (!document.querySelector('link[data-amar-leaflet]')) {
      const link = document.createElement("link");
      link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css";
      link.dataset.amarLeaflet = "true";
      document.head.appendChild(link);
    }
    const script = document.createElement("script");
    script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => reject(new Error("Map library could not be loaded"));
    document.head.appendChild(script);
  });
  return window.__amarGramLeaflet;
}

export default function MapPinPicker({ latitude, longitude, onChange }: Props) {
  const host = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);
  const marker = useRef<any>(null);
  const onChangeRef = useRef(onChange);
  const [status, setStatus] = useState("মানচিত্র প্রস্তুত হচ্ছে…");
  onChangeRef.current = onChange;

  useEffect(() => {
    let alive = true;
    loadLeaflet().then(() => {
      if (!alive || !host.current || map.current || !window.L) return;
      const L = window.L;
      const start: [number, number] = latitude !== null && longitude !== null
        ? [latitude, longitude] : [23.685, 90.3563];
      const instance = L.map(host.current, { scrollWheelZoom: false }).setView(start, latitude !== null ? 16 : 7);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      }).addTo(instance);
      map.current = instance;
      const placePin = (lat: number, lon: number) => {
        if (!marker.current) marker.current = L.marker([lat, lon], { draggable: true }).addTo(instance);
        else marker.current.setLatLng([lat, lon]);
        marker.current.off("dragend");
        marker.current.on("dragend", () => {
          const p = marker.current.getLatLng();
          onChangeRef.current(p.lat, p.lng);
        });
        onChangeRef.current(lat, lon);
        setStatus("নির্বাচিত স্থান: " + lat.toFixed(6) + ", " + lon.toFixed(6));
      };
      if (latitude !== null && longitude !== null) {
        marker.current = L.marker(start, { draggable: true }).addTo(instance);
        marker.current.on("dragend", () => { const p = marker.current.getLatLng(); onChangeRef.current(p.lat, p.lng); });
        setStatus("নির্বাচিত পিনটি টেনে সরাতে পারেন।");
      } else setStatus("মানচিত্রে ট্যাপ/ক্লিক করে জায়গায় পিন দিন।");
      instance.on("click", (event: any) => placePin(event.latlng.lat, event.latlng.lng));
      window.setTimeout(() => instance.invalidateSize(), 100);
    }).catch(() => { if (alive) setStatus("মানচিত্র লোড হয়নি। ইন্টারনেট সংযোগ পরীক্ষা করে আবার চেষ্টা করুন।"); });
    return () => { alive = false; if (map.current) { map.current.remove(); map.current = null; marker.current = null; } };
  }, []);

  useEffect(() => {
    if (!map.current) return;
    if (latitude === null || longitude === null) {
      if (marker.current) {
        map.current.removeLayer(marker.current);
        marker.current = null;
      }
      setStatus("কোনো স্থান নির্বাচন করা হয়নি। মানচিত্রে ক্লিক করে পিন বসান।");
      return;
    }
    map.current.setView([latitude, longitude], Math.max(map.current.getZoom(), 15));
    if (marker.current) marker.current.setLatLng([latitude, longitude]);
  }, [latitude, longitude]);

  return <section className="map-pin-picker" aria-label="মানচিত্রে স্থান নির্বাচন">
    <div className="map-pin-heading"><strong>মানচিত্রে পিন বসান</strong><span>যে জায়গাটি দেখাতে চান, মানচিত্রে সেখানে ক্লিক করুন। পিনটি টেনেও সরাতে পারবেন।</span></div>
    <div ref={host} className="map-pin-canvas" />
    <p className="map-pin-status" role="status">{status}</p>
  </section>;
}
