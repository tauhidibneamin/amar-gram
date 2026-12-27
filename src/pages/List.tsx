import { useCallback, useEffect, useState } from "react";
import { db, Item } from "../lib/supabase";

export default function List({ category, admin, villageId }: { category?: string; admin?: boolean; villageId?: string }) {
  const [adminStatus, setAdminStatus] = useState<"pending" | "approved" | "rejected">("pending");
  const [items, setItems] = useState<Item[]>([]);
  const [q, setQ] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    if (!db) { setError("ডেটাবেস সংযোগ পাওয়া যায়নি। .env সেটআপ পরীক্ষা করুন।"); setItems([]); setLoading(false); return; }
    setLoading(true);
    let query = db.from("submissions").select("*").eq("status", admin ? adminStatus : "approved").order("created_at", { ascending: false }).limit(100);
    if (category) query = query.eq("category", category);\n    if (villageId) query = query.eq("village_id", villageId);
    const { data, error } = await query;
    setError(error ? "তথ্য আনা যায়নি। সংযোগ বা অনুমতি পরীক্ষা করে আবার চেষ্টা করুন।" : "");
    setItems(data ?? []);
    setLoading(false);
  }, [category, admin, adminStatus, villageId]);
  useEffect(() => { load(); }, [load]);
  async function review(id: string, status: "pending" | "approved" | "rejected") {
    const { error } = await db!.from("submissions").update({ status }).eq("id", id);
    if (error) setError("সংরক্ষণ হয়নি।"); else load();
  }
  const shown = items.filter(i => (i.title + i.body + i.village).toLowerCase().includes(q.toLowerCase()));
  return <>
    <input type="search" aria-label="খুঁজুন" placeholder="খুঁজুন" value={q} onChange={e => setQ(e.target.value)} />
    {admin && <div className="admin-status-tabs" role="group" aria-label="তথ্যের অবস্থা">{(["pending","approved","rejected"] as const).map(status => <button type="button" key={status} className={adminStatus===status ? "selected" : ""} aria-pressed={adminStatus===status} onClick={()=>setAdminStatus(status)}>{status==="pending" ? "অপেক্ষমাণ" : status==="approved" ? "অনুমোদিত" : "বাতিল"}</button>)}</div>}
    {error && <p role="alert">{error}</p>}
    {loading && <p className="empty-state" role="status">তথ্য লোড হচ্ছে…</p>}
    {!loading && !error && shown.map(i => <article className="card" key={i.id}>
      <h3><a className="item-title-link" href={"#item/"+i.id}>{i.title}</a></h3><p>{i.body}</p>
      <small>{i.village} • {new Date(i.created_at).toLocaleDateString("bn-BD")}</small>
      {i.contact && i.contact_public_consent && <p><a href={"tel:" + i.contact}>📞 {i.contact}</a></p>}
      {admin && <p className="review-actions">{i.status === "pending" ? <><button onClick={() => review(i.id, "approved")}>অনুমোদন</button> <button className="danger-button" onClick={() => review(i.id, "rejected")}>বাতিল</button></> : <button onClick={() => review(i.id, "pending")}>আবার অপেক্ষমাণ করুন</button>}</p>}
    </article>)}
    {!loading && !error && !shown.length && <p className="empty-state">{admin ? "এই অবস্থায় কোনো তথ্য নেই।" : "এখনো কোনো তথ্য নেই।"}</p>}
  </>;
}
