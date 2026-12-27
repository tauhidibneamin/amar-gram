import { useCallback, useEffect, useState } from "react";
import { db } from "../lib/supabase";

type Counts = { total: number; pending: number; approved: number; rejected: number };

export default function AdminDashboard() {
  const [counts, setCounts] = useState<Counts>({ total: 0, pending: 0, approved: 0, rejected: 0 });
  const [villages, setVillages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  const refresh = useCallback(async () => {
    const client = db;
    if (!client) { setMessage("ডেটাবেস সংযোগ পাওয়া যায়নি।"); setLoading(false); return; }
    setLoading(true);
    const statuses = ["pending", "approved", "rejected"] as const;
    const results = await Promise.all(statuses.map(status =>
      client.from("submissions").select("id", { count: "exact", head: true }).eq("status", status)
    ));
    const failed = results.some(result => result.error);
    if (failed) setMessage("পরিসংখ্যান আনা যায়নি। ডেটাবেস নীতি ও সংযোগ পরীক্ষা করুন।");
    else {
      const pending = results[0].count ?? 0;
      const approved = results[1].count ?? 0;
      const rejected = results[2].count ?? 0;
      setCounts({ total: pending + approved + rejected, pending, approved, rejected });
      const { data } = await client.from("submissions").select("village").limit(1000);
      setVillages(new Set((data ?? []).map(row => String(row.village).trim().toLocaleLowerCase()).filter(Boolean)).size);
      setMessage("");
    }
    setLoading(false);
  }, []);

  useEffect(() => { void refresh(); }, [refresh]);

  const cards: [string, number, string][] = [
    ["মোট জমা", counts.total, "admin-stat-total"],
    ["অপেক্ষমাণ", counts.pending, "admin-stat-pending"],
    ["প্রকাশিত", counts.approved, "admin-stat-approved"],
    ["বাতিল", counts.rejected, "admin-stat-rejected"]
  ];

  return <section className="admin-dashboard" aria-label="প্রশাসনিক সারসংক্ষেপ">
    <div className="admin-dashboard-heading">
      <div><h2>কমিউনিটির সারসংক্ষেপ</h2><p>তথ্য জমা ও যাচাইয়ের বর্তমান অবস্থা</p></div>
      <button type="button" className="secondary-button" onClick={() => void refresh()} disabled={loading}>{loading ? "হালনাগাদ হচ্ছে…" : "↻ হালনাগাদ"}</button>
    </div>
    {message && <p className="form-message" role="status">{message}</p>}
    <div className="admin-stat-grid">
      {cards.map(([label, value, className]) => <article className={"admin-stat-card "+className} key={label}>
        <span>{label}</span><strong>{loading ? "—" : value.toLocaleString("bn-BD")}</strong>
      </article>)}
    </div>
    <div className="admin-overview-note"><span>🏡</span><p><strong>{loading ? "—" : villages.toLocaleString("bn-BD")}টি</strong> গ্রামের তথ্য পাওয়া গেছে (সর্বোচ্চ ১,০০০টি সাম্প্রতিক রেকর্ড থেকে গণনা)।</p></div>
    <div className="admin-shortcuts">
      <a href="#admin">তথ্য যাচাই করুন <span>↓</span></a>
      <a href="#agriculture">প্রকাশিত তথ্য দেখুন <span>↗</span></a>
      <a href="#submit">নতুন তথ্য যোগের পাতা <span>↗</span></a>
    </div>
  </section>;
}
