import { useEffect, useState } from "react";
import { db, categories, type Item } from "../lib/supabase";

export default function ItemDetail({ id }: { id: string }) {
  const [item, setItem] = useState<Item | null>(null);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    async function load() {
      if (!db) { setMessage("ডেটাবেস সংযোগ পাওয়া যায়নি।"); setLoading(false); return; }
      const { data, error } = await db.from("submissions").select("*").eq("id", id).maybeSingle();
      if (!active) return;
      if (error || !data) setMessage("তথ্যটি পাওয়া যায়নি, অথবা এটি প্রকাশের অনুমতি নেই।");
      else setItem(data as Item);
      setLoading(false);
    }
    void load();
    return () => { active = false; };
  }, [id]);

  if (loading) return <div className="card detail-state" role="status">তথ্য লোড হচ্ছে…</div>;
  if (!item) return <div className="card detail-state"><h2>তথ্য পাওয়া যায়নি</h2><p>{message}</p><a className="primary-btn" href="#">হোমে ফিরুন</a></div>;

  const category = categories.find(([key]) => key === item.category)?.[1] ?? item.category;
  return <article className="card item-detail">
    <a className="back-link" href={"#"+item.category}>← {category.replace(/^\S+\s/, "")} বিভাগে ফিরুন</a>
    <span className="eyebrow">{category}</span>
    <h1>{item.title}</h1>
    <div className="detail-meta"><span>📍 {item.village}</span><span>🗓️ {new Date(item.created_at).toLocaleDateString("bn-BD")}</span></div>
    <div className="detail-body">{item.body}</div>
    {item.contact && item.contact_public_consent && <a className="detail-contact" href={"tel:"+item.contact}>📞 যোগাযোগ করুন: {item.contact}</a>}
    <div className="detail-footer"><a href="#submit">এ ধরনের তথ্য যোগ করুন ↗</a><a href="#my-items">আমার জমা দেওয়া তথ্য</a></div>
  </article>;
}
