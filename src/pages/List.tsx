import { useCallback, useEffect, useState } from "react";
import { db, Item } from "../lib/supabase";

export default function List({ category, admin }: { category?: string; admin?: boolean }) {\n  const [adminStatus, setAdminStatus] = useState<"pending" | "approved" | "rejected">("pending");
  const [items, setItems] = useState<Item[]>([]);
  const [q, setQ] = useState("");
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    if (!db) return;
    let query = db.from("submissions").select("*").eq("status", admin ? adminStatus : "approved").order("created_at", { ascending: false }).limit(100);
    if (category) query = query.eq("category", category);
    const { data, error } = await query;
    setError(error ? "তথ্য আনা যায়নি।" : "");
    setItems(data ?? []);
  }, [category, admin, adminStatus]);
  useEffect(() => { load(); }, [load]);
  async function review(id: string, status: string) {
    const { error } = await db!.from("submissions").update({ status }).eq("id", id);
    if (error) setError("সংরক্ষণ হয়নি।"); else load();
  }
  const shown = items.filter(i => (i.title + i.body + i.village).toLowerCase().includes(q.toLowerCase()));
  return <>
    <input type="search" aria-label="খুঁজুন" placeholder="খুঁজুন" value={q} onChange={e => setQ(e.target.value)} />
    {error && <p role="alert">{error}</p>}
    {shown.map(i => <article className="card" key={i.id}>
      <h3>{i.title}</h3><p>{i.body}</p>
      <small>{i.village} • {new Date(i.created_at).toLocaleDateString("bn-BD")}</small>
      {i.contact && i.contact_public_consent && <p><a href={"tel:" + i.contact}>📞 {i.contact}</a></p>}
      {admin && <p className="review-actions">{i.status === "pending" ? <><button onClick={() => review(i.id, "approved")}>অনুমোদন</button> <button className="danger-button" onClick={() => review(i.id, "rejected")}>বাতিল</button></> : <button onClick={() => review(i.id, "pending")}>আবার অপেক্ষমাণ করুন</button>}</p>}
    </article>)}
    {!shown.length && <p>এখনো কোনো তথ্য নেই।</p>}
  </>;
}
