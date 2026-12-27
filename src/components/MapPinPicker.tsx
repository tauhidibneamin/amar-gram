import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";

declare global { interface Window { L?: any; __amarGramLeaflet?: Promise<void>; } }
type Props = { latitude: number | null; longitude: number | null; onChange: (latitude: number, longitude: number) => void };
type SearchResult = { place_id:number; display_name:string; lat:string; lon:string };

function loadLeaflet(): Promise<void> {
  if (window.L) return Promise.resolve();
  if (window.__amarGramLeaflet) return window.__amarGramLeaflet;
  window.__amarGramLeaflet = new Promise((resolve, reject) => {
    if (!document.querySelector('link[data-amar-leaflet]')) {
      const link = document.createElement("link"); link.rel = "stylesheet";
      link.href = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"; link.dataset.amarLeaflet = "true";
      document.head.appendChild(link);
    }
    const script = document.createElement("script"); script.src = "https://unpkg.com/leaflet@1.9.4/dist/leaflet.js";
    script.async = true; script.onload = () => resolve(); script.onerror = () => reject(new Error("Map library could not be loaded"));
    document.head.appendChild(script);
  });
  return window.__amarGramLeaflet;
}

export default function MapPinPicker({ latitude, longitude, onChange }: Props) {
  const host = useRef<HTMLDivElement>(null), map = useRef<any>(null), marker = useRef<any>(null);
  const baseLayer = useRef<any>(null), labelsLayer = useRef<any>(null), onChangeRef = useRef(onChange);
  const [status, setStatus] = useState("মানচিত্র প্রস্তুত হচ্ছে…");
  const [satellite, setSatellite] = useState(false), [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchResult[]>([]), [searching, setSearching] = useState(false);
  onChangeRef.current = onChange;

  function placePin(lat:number, lon:number, zoom=16) {
    const L=window.L;if(!L||!map.current)return;
    if(!marker.current) marker.current=L.marker([lat,lon],{draggable:true}).addTo(map.current);
    else marker.current.setLatLng([lat,lon]);
    marker.current.off("dragend");
    marker.current.on("dragend",()=>{const p=marker.current.getLatLng();onChangeRef.current(p.lat,p.lng);setStatus("পিনটি সরানো হয়েছে। নির্বাচিত স্থান সংরক্ষিত হয়েছে।");});
    map.current.setView([lat,lon],zoom,{animate:true});onChangeRef.current(lat,lon);
    setStatus("নির্বাচিত স্থান: "+lat.toFixed(6)+", "+lon.toFixed(6)+" · পিন টেনে সরাতে পারবেন।");
  }

  useEffect(() => {
    let alive = true;
    loadLeaflet().then(() => {
      if (!alive || !host.current || map.current || !window.L) return;
      const L=window.L,start:[number,number]=latitude!==null&&longitude!==null?[latitude,longitude]:[23.685,90.3563];
      const instance=L.map(host.current,{scrollWheelZoom:false,zoomControl:true}).setView(start,latitude!==null?16:8);
      baseLayer.current=L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(instance);
      map.current=instance;
      if(latitude!==null&&longitude!==null)placePin(latitude,longitude,16);
      else setStatus("মানচিত্রে ক্লিক করে বা জায়গার নাম খুঁজে পিন বসান।");
      instance.on("click",(event:any)=>placePin(event.latlng.lat,event.latlng.lng));
      window.setTimeout(()=>instance.invalidateSize(),180);
    }).catch(()=>setStatus("মানচিত্র লোড হয়নি। ইন্টারনেট সংযোগ পরীক্ষা করুন।"));
    return()=>{alive=false;if(map.current){map.current.remove();map.current=null;marker.current=null;baseLayer.current=null;labelsLayer.current=null;}};
  },[]);

  useEffect(()=>{
    if(!map.current||!window.L)return;const L=window.L;
    if(baseLayer.current)map.current.removeLayer(baseLayer.current);
    if(labelsLayer.current){map.current.removeLayer(labelsLayer.current);labelsLayer.current=null;}
    if(satellite){
      baseLayer.current=L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}",{maxZoom:19,attribution:"Tiles &copy; Esri, Maxar, Earthstar Geographics, and the GIS User Community"}).addTo(map.current);
      labelsLayer.current=L.tileLayer("https://server.arcgisonline.com/ArcGIS/rest/services/Reference/World_Boundaries_and_Places/MapServer/tile/{z}/{y}/{x}",{maxZoom:19,attribution:"Place labels &copy; Esri"}).addTo(map.current);
    }else baseLayer.current=L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'}).addTo(map.current);
  },[satellite]);

  useEffect(()=>{
    if(!map.current)return;
    if(latitude===null||longitude===null){if(marker.current){map.current.removeLayer(marker.current);marker.current=null;}setStatus("কোনো স্থান নির্বাচন করা হয়নি। মানচিত্রে ক্লিক করে পিন বসান।");return;}
    if(marker.current)marker.current.setLatLng([latitude,longitude]);
    map.current.setView([latitude,longitude],Math.max(map.current.getZoom(),15));
  },[latitude,longitude]);

  async function searchPlace(e?:FormEvent){
    e?.preventDefault();const term=query.trim();if(term.length<2){setStatus("কমপক্ষে ২টি অক্ষর লিখে স্থান খুঁজুন।");return;}
    setSearching(true);setStatus("স্থান খোঁজা হচ্ছে…");setResults([]);
    try{const response=await fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&limit=6&countrycodes=bd&q="+encodeURIComponent(term),{headers:{Accept:"application/json"}});
      if(!response.ok)throw new Error("search failed");const data=(await response.json()) as SearchResult[];setResults(data);
      setStatus(data.length?"তালিকা থেকে সঠিক জায়গাটি নির্বাচন করুন।":"স্থান পাওয়া যায়নি। কাছের বাজার/ইউনিয়ন/উপজেলার নাম দিয়ে চেষ্টা করুন।");
    }catch{setStatus("এখন স্থান খোঁজা যাচ্ছে না। কিছুক্ষণ পর আবার চেষ্টা করুন।");}finally{setSearching(false);}
  }
  function choose(result:SearchResult){placePin(Number(result.lat),Number(result.lon),17);setQuery(result.display_name);setResults([]);}

  return <section className="map-pin-picker" aria-label="মানচিত্রে স্থান নির্বাচন">
    <div className="map-pin-heading"><strong>📍 সঠিক জায়গায় পিন বসান</strong><span>স্যাটেলাইটে বাড়ি, রাস্তা বা জমি দেখে পিন দিন। জায়গার নাম লিখে খুঁজেও পিন বসাতে পারবেন।</span></div>
    <form className="pin-search" onSubmit={searchPlace}><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="গ্রাম, বাজার, স্কুল, মসজিদ বা এলাকার নাম লিখুন" aria-label="মানচিত্রে স্থান খুঁজুন"/><button type="submit" disabled={searching}>{searching?"খোঁজা হচ্ছে…":"স্থান খুঁজুন"}</button></form>
    {results.length>0&&<div className="pin-search-results" role="listbox" aria-label="স্থান অনুসন্ধানের ফলাফল">{results.map(result=><button type="button" key={result.place_id} onClick={()=>choose(result)}>📍 {result.display_name}</button>)}</div>}
    <div className="pin-map-toolbar"><span className="pin-map-hint">{satellite?"🛰️ স্যাটেলাইট ও স্থানের নাম":"🗺️ সাধারণ মানচিত্র"}</span><button type="button" className="pin-layer-toggle" onClick={()=>setSatellite(v=>!v)} aria-pressed={satellite}>{satellite?"সাধারণ মানচিত্র":"স্যাটেলাইট + নাম"}</button></div>
    <div ref={host} className="map-pin-canvas" />
    <p className="map-pin-status" role="status">{status}</p>
    <small className="pin-map-attribution">মানচিত্র: OpenStreetMap · স্যাটেলাইট ও নাম: Esri · স্থান অনুসন্ধান: OpenStreetMap</small>
  </section>;
}
