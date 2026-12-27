import { FormEvent, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { db, categories } from "../lib/supabase";

export default function Submit({ session }: { session: Session | null }) {
  const [msg, setMsg] = useState("");
  const [category, setCategory] = useState(categories[0][0]);
  const guidance: Record<string, string> = {
    agriculture: "ফসলের নাম, জমির পরিমাণ, চাষের সময়, খরচ বা ফলনের অভিজ্ঞতা লিখুন।",
    seeds: "বীজের নাম/জাত, পরিমাণ, সংগ্রহের স্থান, মৌসুম ও বিনিময় বা বিক্রির তথ্য দিন।",
    plants: "গাছের স্থানীয় নাম, কোথায় দেখা যায়, ফুল-ফল বা পরিবেশগত গুরুত্ব লিখুন।",
    waste: "বর্জ্যের ধরন, সমস্যার স্থান, পরিমাণ এবং নিরাপদ ব্যবস্থাপনার উপায় লিখুন।",
    market: "পণ্য, একক, দাম, বাজার/এলাকা এবং দাম জানানোর তারিখ উল্লেখ করুন।",
    services: "সেবা বা যন্ত্রের নাম, এলাকা, ভাড়া/খরচ, সময় ও যোগাযোগের উপায় লিখুন।",
    questions: "প্রশ্নটি স্পষ্ট করে লিখুন; সম্ভব হলে বিষয়, শ্রেণি বা প্রয়োজনীয় প্রেক্ষাপট দিন।"
  };
  const [busy, setBusy] = useState(false);
  if (!session) return <p className="card">তথ্য দিতে আগে <a href="#account">লগইন</a> করুন।</p>;
  async function send(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = e.currentTarget, f = new FormData(form);
    const get = (k: string) => String(f.get(k) ?? "").trim();
    if (get("contact") && !f.get("consent")) return setMsg("নম্বর প্রকাশের অনুমতিতে টিক দিন।");
    setBusy(true);
    const { error } = await db!.from("submissions").insert({ category: get("category"), village: get("village"), title: get("title"), body: get("body"), contact: get("contact") || null, contact_public_consent: Boolean(f.get("consent")) });
    setBusy(false);
    if (error) return setMsg("জমা হয়নি। সব ঘর ঠিক আছে কিনা দেখুন।");
    form.reset(); setMsg("জমা হয়েছে। যাচাইয়ের পর দেখা যাবে।");
  }
  return <form className="card submit-card" onSubmit={send}>
    <p className="form-hint">{guidance[category]} সঠিক ও যাচাইযোগ্য তথ্য দিন; অনুমোদনের পর প্রকাশিত হবে।</p>
    <select name="category" aria-label="বিভাগ" value={category} onChange={e => setCategory(e.target.value)}>{categories.map(([k, n]) => <option key={k} value={k}>{n}</option>)}</select>
    <input name="village" aria-label="গ্রাম" placeholder="গ্রামের নাম লিখুন" required maxLength={100} />
    <input name="title" placeholder="শিরোনাম" aria-label="শিরোনাম" required maxLength={120} />
    <textarea name="body" placeholder="বিবরণ" aria-label="বিবরণ" required maxLength={3000} />
    <input name="contact" type="tel" placeholder="ফোন (ঐচ্ছিক)" aria-label="ফোন" maxLength={20} />
    <label><input type="checkbox" name="consent" /> আমার দেওয়া ফোন নম্বরটি প্রকাশ্যে দেখানোর অনুমতি দিচ্ছি।</label>
    <button className="form-submit" disabled={busy}>{busy ? "জমা হচ্ছে…" : "তথ্য জমা দিন"}</button><p role="status">{msg}</p>
  </form>;
}
