import { useCallback, useEffect, useState, type FormEvent } from "react";
import type { Session } from "@supabase/supabase-js";
import { db, categories, type Item } from "../lib/supabase";

export default function MyItems({ session }: { session: Session | null }) {
  const [items, setItems] = useState<Item[]>([]);
  const [editing, setEditing] = useState<string | null>(null);
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const userId = session?.user.id;
  const load = useCallback(async () => {
    if (!db || !userId) return;
    const { data, error } = await db.from("submissions").select("*")
      .eq("user_id", userId).order("created_at", { ascending: false }).limit(100);
    if (error) setMessage("আপনার তথ্য আনা যায়নি। আবার চেষ্টা করুন।");
    else setItems((data ?? []) as Item[]);
  }, [userId]);
  useEffect(() => { void load(); }, [load]);
  if (!session) return <div className="card">নিজের জমা দেওয়া তথ্য দেখতে <a href="#account">লগইন</a> করুন।</div>;

  async function save(event: FormEvent<HTMLFormElement>, id: string) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const category = String(form.get("category") || "");
    const village = String(form.get("village") || "").trim();
    const title = String(form.get("title") || "").trim();
    const body = String(form.get("body") || "").trim();
    if (!village || !title || !body) return setMessage("সব প্রয়োজনীয় ঘর পূরণ করুন।");
    setBusy(true); setMessage("");
    const { error } = await db!.from("submissions").update({category,village,title,body})
      .eq("id", id).eq("user_id", userId!).eq("status", "pending");
    setBusy(false);
    if (error) setMessage("সম্পাদনা সংরক্ষণ হয়নি। শুধু অপেক্ষমাণ তথ্য সম্পাদনা করা যায়।");
    else { setEditing(null); setMessage("পরিবর্তন সংরক্ষিত হয়েছে।"); await load(); }
  }

  async function remove(id: string) {
    if (!window.confirm("এই তথ্যটি স্থায়ীভাবে মুছে ফেলবেন?")) return;
    const existing = items.find(item => item.id === id);\n    if (existing?.image_path) await db!.storage.from("submission-media").remove([existing.image_path]);\n    const { error } = await db!.from("submissions").delete().eq("id", id).eq("user_id", session!.user.id);
    if (error) setMessage("তথ্য মুছে ফেলা যায়নি।");
    else { setMessage("তথ্য মুছে ফেলা হয়েছে।"); await load(); }
  }

  return <div className="my-items-list">
    {message && <p className="form-message" role="status">{message}</p>}
    {!items.length && <div className="card empty-state"><span>🌱</span><h2>এখনো কোনো তথ্য জমা দেননি</h2><p>আপনার গ্রামের কাজে লাগে এমন তথ্য ভাগ করে নিন।</p><a className="primary-btn" href="#submit">তথ্য যোগ করুন ↗</a></div>}
    {items.map(item => <article className="card my-item-card" key={item.id}>
      <div className="my-item-top"><span className={"status-pill status-"+item.status}>{item.status==="pending" ? "যাচাই চলছে" : item.status==="approved" ? "প্রকাশিত" : "বাতিল"}</span><small>{new Date(item.created_at).toLocaleDateString("bn-BD")}</small></div>
      {editing === item.id ? <form onSubmit={e => void save(e,item.id)}>
        <select name="category" defaultValue={item.category}>{categories.map(([key,label])=><option key={key} value={key}>{label}</option>)}</select>
        <input name="village" defaultValue={item.village} maxLength={80} required aria-label="গ্রাম"/>
        <input name="title" defaultValue={item.title} maxLength={120} required aria-label="শিরোনাম"/>
        <textarea name="body" defaultValue={item.body} maxLength={3000} required aria-label="বিবরণ"/>
        <div className="review-actions"><button disabled={busy}>{busy ? "সংরক্ষণ হচ্ছে…" : "পরিবর্তন সংরক্ষণ"}</button><button type="button" className="secondary-button" onClick={()=>setEditing(null)}>বাতিল</button></div>
      </form> : <>
        <h3>{item.title}</h3><p>{item.body}</p><small>{item.village} · {categories.find(([key])=>key===item.category)?.[1] ?? item.category}</small>
        <div className="review-actions">{item.status==="pending" && <button onClick={()=>setEditing(item.id)}>সম্পাদনা</button>}<button className="danger-button" onClick={()=>void remove(item.id)}>মুছে ফেলুন</button></div>
      </>}
    </article>)}
  </div>;
}
