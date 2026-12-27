import { useEffect, useRef, useState } from "react";
import { db } from "../lib/supabase";
import "../styles/map.css";

declare global {
  interface Window { L?: any; __amarGramLeaflet?: Promise<void>; }
}
type Place = { id: string; title: string; village: string; category: string; latitude: number; longitude: number; body: string };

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

export default function VillageMap({ villageId }: { villageId?: string }) {
  const [places, setPlaces] = useState<Place[]>([]);
  const [selected, setSelected] = useState<Place | null>(null);
  const [message, setMessage] = useState("");
  const [village, setVillage] = useState("");
  const [loading, setLoading] = useState(true);
  const [mapReady, setMapReady] = useState(false);
  const [satellite, setSatellite] = useState(false);
  const host = useRef<HTMLDivElement>(null);
  const map = useRef<any>(null);
  const markers = useRef<any>(null);
  const baseLayer = useRef<any>(null);

  useEffect(() => {
    let live = true;
    async function load() {
      if (!db) { setMessage("ডেটাবেস সংযোগ নেই।"); setLoading(false); return; }
      setLoading(true);
      let query = db.from("submissions")
        .select("id,title,village,category,latitude,longitude,body")
        .eq("status", "approved")
        .eq("location_public_consent", true)
        .not("latitude", "is", null)
        .not("longitude", "is", null)
        .order("created_at", { ascending: false })
        .limit(500);
      if (villageId) query = query.eq("village_id", villageId);
      if (village.trim()) query = query.ilike("village", "%" + village.trim() + "%");
      const { data, error } = await query;
      if (!live) return;
      if (error) setMessage("মানচিত্রের তথ্য পাওয়া যায়নি। ডেটাবেজ migration ও অনুমতি পরীক্ষা করুন।");
      else {
        const next = (data ?? []) as Place[];
        setPlaces(next);
        setSelected(current => current && next.some(place => place.id === current.id) ? current : next[0] ?? null);
        setMessage("");
      }
      setLoading(false);
    }
    void load();
    return () => { live = false; };
  }, [village, villageId]);

  useEffect(() => {
    let alive = true;
    loadLeaflet().then(() => {
      if (!alive || !host.current || map.current || !window.L) return;
      const L = window.L;
      const instance = L.map(host.current, { scrollWheelZoom: false, preferCanvas: true }).setView([23.685, 90.3563], 7);
      baseLayer.current = L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
      }).addTo(instance);
      map.current = instance;
      markers.current = L.featureGroup().addTo(instance);
      setMapReady(true);
      window.setTimeout(() => instance.invalidateSize(), 120);
    }).catch(() => { if (alive) setMessage("মানচিত্র লোড হয়নি। ইন্টারনেট সংযোগ পরীক্ষা করুন; নিচের স্থানতালিকা ব্যবহার করতে পারবেন।"); });
    return () => {
      alive = false;
      if (map.current) { map.current.remove(); map.current = null; markers.current = null; baseLayer.current = null; }
      setMapReady(false);
    };
  }, [places.length > 0]);

  useEffect(() => {
    if (!mapReady || !map.current || !window.L) return;
    const L = window.L;
    if (baseLayer.current) map.current.removeLayer(baseLayer.current);
    baseLayer.current = satellite
      ? L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}", {
          maxZoom: 19,
          attribution: "Tiles &copy; Esri — Source: Esri, Maxar, Earthstar Geographics, and the GIS User Community"
        })
      : L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
          maxZoom: 19,
          attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        });
    baseLayer.current.addTo(map.current);
  }, [satellite, mapReady]);

  useEffect(() => {
    if (!mapReady || !map.current || !markers.current || !window.L) return;
    const L = window.L;
    markers.current.clearLayers();
    places.forEach(place => {
      const marker = L.marker([place.latitude, place.longitude]).addTo(markers.current);
      const title = document.createElement("strong");
      title.textContent = place.title;
      const detail = document.createElement("div");
      detail.textContent = place.village + " · " + place.category;
      const link = document.createElement("a");
      link.href = "#item/" + encodeURIComponent(place.id);
      link.textContent = "বিস্তারিত দেখুন";
      const popup = document.createElement("div");
      popup.append(title, detail, link);
      marker.bindPopup(popup);
      marker.on("click", () => setSelected(place));
    });
    if (places.length > 1) map.current.fitBounds(markers.current.getBounds().pad(0.16), { maxZoom: 15 });
    else if (places.length === 1) map.current.setView([places[0].latitude, places[0].longitude], 15);
  }, [places, mapReady]);

  useEffect(() => {
    if (!map.current || !selected) return;
    map.current.panTo([selected.latitude, selected.longitude], { animate: true });
  }, [selected]);

  const active = selected && places.some(place => place.id === selected.id) ? selected : places[0] ?? null;

  return <div className="map-module">
    <div className="module-toolbar map-toolbar">
      <div><h2>গ্রামের মানচিত্র</h2><p>শুধু অনুমোদিত এবং অবস্থান প্রকাশে সম্মত তথ্যের পিন এখানে দেখা যায়।</p></div>
      <div className="map-toolbar-actions"><input aria-label="গ্রাম খুঁজুন" placeholder="গ্রামের নাম দিয়ে ফিল্টার" value={village} onChange={event => setVillage(event.target.value)} /><button type="button" className="map-layer-toggle" onClick={() => setSatellite(value => !value)} disabled={!mapReady} aria-pressed={satellite}><span aria-hidden="true">{satellite ? "🗺️" : "🛰️"}</span>{satellite ? "সাধারণ মানচিত্র" : "স্যাটেলাইট"}</button></div>
    </div>
    {message && <p role="status">{message}</p>}
    {loading ? <p>মানচিত্রের তথ্য লোড হচ্ছে…</p> : !places.length ?
      <div className="card empty-state"><span>📍</span><h2>এখনো মানচিত্রে কোনো স্থান নেই</h2><p>তথ্য জমা দেওয়ার সময় মানচিত্রে পিন বসিয়ে অবস্থান প্রকাশের সম্মতি দিলে অনুমোদনের পর এখানে দেখা যাবে।</p><a className="primary-btn" href="#submit">স্থান-সহ তথ্য যোগ করুন</a></div>
      : <>
        <div className="community-map-canvas" ref={host} role="application" aria-label="অনুমোদিত কমিউনিটি স্থানের ইন্টার‌্যাকটিভ মানচিত্র" />
        <div className="map-layout">
          <div className="map-place-list"><h3>চিহ্নিত স্থান ({places.length})</h3>{places.map(place =>
            <button type="button" className={"map-place " + (active?.id === place.id ? "active" : "")} key={place.id} onClick={() => setSelected(place)}>
              <strong>{place.title}</strong><span>{place.village} · {place.category}</span>
            </button>
          )}</div>
          {active && <article className="card map-selected"><h3>{active.title}</h3><p>{active.body}</p><small>{active.village} · {active.latitude.toFixed(5)}, {active.longitude.toFixed(5)}</small><a href={"#item/" + active.id}>বিস্তারিত দেখুন ↗</a><a href={"https://www.openstreetmap.org/?mlat=" + active.latitude + "&mlon=" + active.longitude + "#map=16/" + active.latitude + "/" + active.longitude} target="_blank" rel="noreferrer">OpenStreetMap-এ খুলুন ↗</a></article>}
        </div>
      </>}
  </div>;
}
