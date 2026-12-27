import { useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { db, categories } from "../lib/supabase";
import List from "../pages/List";
import Account from "../pages/Account";
import Submit from "../pages/Submit";
import Calculator from "../pages/Calculator";
import MyItems from "../pages/MyItems";
import AdminDashboard from "../pages/AdminDashboard";
import ItemDetail from "../pages/ItemDetail";
import VillageMap from "../pages/VillageMap";
import Notifications from "../pages/Notifications";
import VillageAdmin from "../pages/VillageAdmin";
import DiscussionModeration from "../pages/DiscussionModeration";
import ReportModeration from "../pages/ReportModeration";

const descriptions: Record<string, string> = {
  agriculture: "চাষাবাদের অভিজ্ঞতা, পরামর্শ ও মাঠের বাস্তব তথ্য",
  seeds: "স্থানীয় বীজের খোঁজ, সংরক্ষণ ও আদান-প্রদান",
  plants: "গ্রামের গাছপালা, জীববৈচিত্র্য ও প্রকৃতির নথি",
  waste: "বর্জ্য ব্যবস্থাপনা ও পরিচ্ছন্ন পরিবেশের উদ্যোগ",
  market: "স্থানীয় বাজারদর, পণ্য ও পুনর্ব্যবহারের তথ্য",
  services: "কৃষিযন্ত্র ভাড়া, কারিগর ও প্রয়োজনীয় স্থানীয় সেবা",
  questions: "শেখা, জানাশোনা ও একে অন্যের প্রশ্নের উত্তর",
  fisheries: "মাছ চাষ, পুকুর ব্যবস্থাপনা ও জলজ সম্পদের তথ্য",
  livestock: "গবাদিপশু, হাঁস-মুরগি ও প্রাণিস্বাস্থ্য বিষয়ে অভিজ্ঞতা",
  education: "পড়াশোনা, বৃত্তি, প্রশিক্ষণ ও দক্ষতা উন্নয়ন",
  jobs: "স্থানীয় কাজ, চাকরি, প্রশিক্ষণ ও উদ্যোক্তা হওয়ার সুযোগ",
  infrastructure: "রাস্তা, সেতু, পানি, বিদ্যুৎ ও জনপরিকাঠামোর তথ্য",
  culture: "স্থানীয় ইতিহাস, উৎসব, লোকজ জ্ঞান ও ঐতিহ্য",
  disaster: "বন্যা, ঘূর্ণিঝড় ও দুর্যোগের প্রস্তুতি ও সহায়তার তথ্য",
  "public-services": "স্থানীয় সরকারি সেবা, স্বাস্থ্যকেন্দ্র ও জরুরি যোগাযোগ",
  "lost-found": "হারানো ও পাওয়া জিনিসের নিরাপদ, যাচাইকৃত বিজ্ঞপ্তি",
  tourism: "গ্রামের দর্শনীয় স্থান, যাতায়াত ও ভ্রমণ-তথ্য",
  travelogues: "স্থানীয় মানুষের ভ্রমণ অভিজ্ঞতা, ছবি ও ভ্লগ"
};
const icons: Record<string, string> = {
  agriculture: "🌾", seeds: "🌱", plants: "🌳", waste: "♻️",
  market: "🧺", services: "🛠️", questions: "📚", fisheries: "🐟",
  livestock: "🐄", education: "🎓", jobs: "💼", infrastructure: "🏗️",
  culture: "🎭", disaster: "🌀", "public-services": "🏥", "lost-found": "🔎", tourism: "🧭", travelogues: "🎥"
};

export default function App() {
  const [route, setRoute] = useState(location.hash.slice(1));
  const [menuOpen, setMenuOpen] = useState(false);
  const [session, setSession] = useState<Session | null>(null);
  const [admin, setAdmin] = useState(false);
  const [canModerate, setCanModerate] = useState(false);
  const [unread, setUnread] = useState(0);
  const [villages, setVillages] = useState<{id:string;name:string;district:string}[]>([]);
  const [selectedVillage, setSelectedVillage] = useState("");
  useEffect(() => {
    const f = () => {
      const nextRoute = location.hash.slice(1);
      setRoute(nextRoute);
      setMenuOpen(false);
      // Keep native in-page anchors working; start new pages at the top.
      // Let React render the destination first. Preserve real in-page anchors;
      // route-only hashes should open the new page at its top.
      window.requestAnimationFrame(() => window.requestAnimationFrame(() => {
        const header = document.querySelector(".site-header") as HTMLElement | null;
        const target = nextRoute ? document.getElementById(nextRoute) : null;
        if (target) {
          const top = target.getBoundingClientRect().top + window.scrollY - (header?.getBoundingClientRect().height ?? 0) - 18;
          window.scrollTo({ top: Math.max(0, top), behavior: "smooth" });
        } else window.scrollTo({ top: 0, behavior: "auto" });
      }));
    };
    addEventListener("hashchange", f);
    db?.auth.getSession().then(({ data }) => setSession(data.session));
    const sub = db?.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => { removeEventListener("hashchange", f); sub?.data.subscription.unsubscribe(); };
  }, []);
  useEffect(() => {
    if (!menuOpen) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setMenuOpen(false);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [menuOpen]);
  useEffect(() => {
    const updateProgress = () => {
      const max = document.documentElement.scrollHeight - window.innerHeight;
      const progress = max > 0 ? window.scrollY / max : 0;
      document.documentElement.style.setProperty("--scroll-progress", String(progress));
      document.body.classList.toggle("has-scrolled", window.scrollY > 360);
    };
    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    return () => window.removeEventListener("scroll", updateProgress);
  }, []);
  useEffect(() => {
    const nodes = document.querySelectorAll(".section-block, .community-band, .recent-section, .inner-page > h1, .inner-page > .page-intro, .inner-page > .card, .inner-page > .account-card");
    if (!("IntersectionObserver" in window) || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      nodes.forEach(node => node.classList.add("is-visible"));
      return;
    }
    const observer = new IntersectionObserver(entries => entries.forEach(entry => {
      if (entry.isIntersecting) { entry.target.classList.add("is-visible"); observer.unobserve(entry.target); }
    }), { threshold: 0.08, rootMargin: "0px 0px -35px 0px" });
    nodes.forEach(node => observer.observe(node));
    return () => observer.disconnect();
  }, [route]);
  useEffect(() => {
    setAdmin(false); setCanModerate(false);
    if (!db || !session) return;
    db.from("profiles").select("role,default_village_id").eq("id", session.user.id).single()
      .then(({ data }) => {
        const globalAdmin = data?.role === "admin";
        setAdmin(globalAdmin);
        const preferredVillage = data?.default_village_id;
        if (preferredVillage) setSelectedVillage(current => current || preferredVillage);
        if (globalAdmin) setCanModerate(true);
        else db?.from("village_members").select("role").eq("user_id", session.user.id).in("role", ["moderator","admin"])
          .then(({ data: memberships }) => setCanModerate((memberships ?? []).length > 0));
      });
  }, [session]);
  useEffect(() => {
    if (!db) return;
    db.from("villages").select("id,name,district").order("name").then(({data}) => setVillages((data ?? []) as {id:string;name:string;district:string}[]));
  }, []);
  useEffect(() => {
    const client = db;
    if (!client || !session) { setUnread(0); return; }
    const loadUnread = () => client.from("notifications").select("id", { count: "exact", head: true }).is("read_at", null)
      .then(({ count }) => setUnread(count ?? 0));
    void loadUnread();
    const channel = client.channel("user-notifications").on("postgres_changes", { event: "*", schema: "public", table: "notifications", filter: "user_id=eq." + session.user.id }, () => void loadUnread()).subscribe();
    return () => { void client.removeChannel(channel); };
  }, [session]);
  const cat = categories.find(c => c[0] === route);
  const home = !route;
  return <div className="site-shell">
    <a className="skip-link" href="#main-content">মূল কনটেন্টে যান</a>
    <div className="scroll-progress" aria-hidden="true" />
    <header className="site-header">
      <a className="brand" href="#" aria-label="আমার গ্রাম হোম">
        <span className="brand-mark">🌿</span><span>আমার গ্রাম<small>গ্রামের তথ্য, মানুষের সহযোগিতা</small></span>
      </a>
      <nav className="header-links" aria-label="প্রধান নেভিগেশন">
        <a className="nav-map-link" href="#map">📍 মানচিত্র</a>
        <a href="#categories">বিভাগসমূহ</a>
        <a href="#calculator">কৃষি হিসাব</a>
        <a href="#account">লগইন</a>
        <a className="nav-register-link" href="#register">নিবন্ধন</a>
        <a className="header-cta" href="#submit">তথ্য যোগ করুন <span>↗</span></a>
      </nav>
      <button className={"menu-toggle "+(menuOpen?"open":"")} type="button" aria-label={menuOpen?"মেনু বন্ধ করুন":"মেনু খুলুন"} aria-expanded={menuOpen} aria-controls="site-menu" onClick={()=>setMenuOpen(v=>!v)}><span></span><span></span><span></span><b>মেনু</b></button>
      {menuOpen && <><button className="menu-backdrop" aria-label="মেনু বন্ধ করুন" onClick={()=>setMenuOpen(false)}></button><nav id="site-menu" className="site-menu" aria-label="সম্পূর্ণ ওয়েবসাইট মেনু" onClick={event => { if ((event.target as HTMLElement).closest("a")) setMenuOpen(false); }}>
        <div className="site-menu-heading"><div><strong>আপনার গ্রামের সব সেবা</strong><small>প্রয়োজনীয় পাতা ও সুবিধা</small></div><button type="button" className="menu-close" onClick={()=>setMenuOpen(false)} aria-label="বন্ধ করুন">×</button></div>
        <div className="site-menu-grid">
          <a href="#">🏡 হোম</a><a href="#map">📍 গ্রামের মানচিত্র</a><a href="#categories">🗂️ সব বিভাগ</a><a href="#calculator">🧮 কৃষি হিসাব</a>
          <a href="#submit">✍️ তথ্য যোগ করুন</a><a href="#lost-found">🔎 হারানো-পাওয়া</a><a href="#tourism">🧭 পর্যটন স্থান</a><a href="#travelogues">🎥 ভ্রমণ ও ভ্লগ</a><a href="#register">🆕 নতুন নিবন্ধন</a><a href="#account">🔐 লগইন</a><a href="#my-items">📚 আমার জমা দেওয়া তথ্য</a>
          <a href="#notifications">🔔 নোটিফিকেশন</a>
          {canModerate && <><a href="#admin">🛡️ তথ্য যাচাই</a><a href="#reports">🚩 রিপোর্ট পর্যালোচনা</a><a href="#discussions">💬 মন্তব্য যাচাই</a></>}
          {admin && <a href="#villages">🏘️ গ্রাম পরিচালনা</a>}
        </div>
        <div className="site-menu-section-label">বিষয়ভিত্তিক বিভাগ</div>
        <div className="site-menu-grid site-menu-categories">{categories.map(([key, name]) => <a key={key} href={"#" + key}><span>{icons[key]}</span>{name.replace(/^\S+\s/, "")}</a>)}</div>
        <div className="site-menu-footer">গ্রামের তথ্য • মানুষের সহযোগিতা</div>
      </nav></>}
    </header>

    <main id="main-content">
    {villages.length > 0 && <div className="mobile-village-filter"><label htmlFor="mobile-village-select">আপনার গ্রামের তথ্য দেখুন</label><select id="mobile-village-select" value={selectedVillage} onChange={e=>setSelectedVillage(e.target.value)}><option value="">সব গ্রামের তথ্য</option>{villages.map(v=><option key={v.id} value={v.id}>{v.name}{v.district?" · "+v.district:""}</option>)}</select></div>}
    {home ? <>
      <section className="hero">
        <div className="hero-copy">
          <span className="eyebrow"><i></i> প্রতিটি গ্রামের জন্য একটি ডিজিটাল ঠিকানা</span>
          <h1>গ্রামের শক্তি,<br/><em>মানুষের সহযোগিতা।</em></h1>
          <p>নিজ গ্রামের তথ্য, অভিজ্ঞতা ও সম্পদ—এক জায়গায়। জানুন, ভাগ করুন, একসঙ্গে এগিয়ে চলুন।</p>
          <div className="hero-actions"><a className="primary-btn" href="#submit">আপনার তথ্য যোগ করুন <span>↗</span></a><a className="text-btn" href="#categories">বিভাগগুলো দেখুন <span>↓</span></a></div>
          <div className="hero-note"><span className="avatar-stack"><b>🌾</b><b>🌱</b><b>🤝</b></span><span>নিজের গ্রামের জন্য, সবার অংশগ্রহণে</span></div>
        </div>
        <div className="hero-art" aria-label="সবুজ ধানক্ষেত ও গ্রামের দৃশ্য">
          <div className="sun"></div><div className="hill hill-back"></div><div className="hill hill-front"></div>
          <div className="field-lines"></div><div className="village-house house-one"><i></i></div><div className="village-house house-two"><i></i></div>
          <div className="tree tree-one">♣</div><div className="tree tree-two">♣</div>
          <div className="art-caption"><span>🌱</span><div><b>আমাদের মাটি, আমাদের সম্পদ</b><small>জ্ঞান • প্রকৃতি • সহযোগিতা</small></div></div>
        </div>
      </section>
      {!db && <div className="notice"><span>ℹ️</span><div><b>ডেটাবেস এখনো যুক্ত হয়নি</b><small>README-এর নির্দেশনা অনুযায়ী .env ফাইলে Supabase-এর Project URL ও anon key যোগ করতে হবে।</small></div></div>}
      <section className="section-block" id="categories">
        <div className="section-heading"><div><span className="eyebrow">একসঙ্গে গড়ে তুলি</span><h2>গ্রামের প্রয়োজনীয় সবকিছু</h2><p>যে তথ্য কাজে লাগে, যে সহযোগিতা পথ দেখায়—খুঁজে নিন আপনার প্রয়োজনের বিভাগ।</p></div><span className="section-count">০১ — ১৫</span></div>
        <div className="category-grid">{categories.map(([k, n], index) => <a className="category-card" key={k} href={"#" + k} style={{animationDelay:`${index*65}ms`}}><span className="category-icon">{icons[k]}</span><span className="category-title">{n.replace(/^\S+\s/, "")}</span><span className="category-desc">{descriptions[k]}</span><span className="card-arrow">↗</span></a>)}</div>
      </section>
      <section className="community-band"><div><span className="eyebrow">আপনার অংশগ্রহণই সবচেয়ে গুরুত্বপূর্ণ</span><h2>আপনার জানা তথ্য<br/>হতে পারে সবার উপকারে।</h2><p>কৃষির অভিজ্ঞতা, বীজের খোঁজ কিংবা স্থানীয় কোনো সেবা—ছোট তথ্যও বড় কাজে আসে।</p><a className="light-btn" href="#submit">তথ্য শেয়ার করুন <span>↗</span></a></div><div className="community-visual"><div className="circle circle-a">🌾</div><div className="circle circle-b">🤝</div><div className="circle circle-c">🌿</div><div className="community-sun"></div></div></section>
      <section className="recent-section"><div className="section-heading"><div><span className="eyebrow">কমিউনিটির নতুন সংযোজন</span><h2>সাম্প্রতিক তথ্য</h2><p>অনুমোদিত তথ্যগুলো এখানে দেখা যাবে।</p></div><a className="text-btn" href="#submit">নতুন তথ্য যোগ করুন ↗</a></div><List key={"home-"+selectedVillage} villageId={selectedVillage || undefined} /></section>
    </> : route === "categories" ? <section className="inner-page">
      <a className="back-link" href="#">← হোমে ফিরুন</a>
      <span className="eyebrow">একসঙ্গে গড়ে তুলি</span>
      <h1>গ্রামের সব বিভাগ</h1>
      <p className="page-intro">কৃষি, শিক্ষা, পরিবেশ, স্থানীয় সেবা ও কমিউনিটির প্রয়োজনীয় তথ্য বিষয়ভিত্তিকভাবে খুঁজুন।</p>
      <div className="category-grid">{categories.map(([k, n], index) => <a className="category-card" key={k} href={"#" + k} style={{animationDelay:`${index*65}ms`}}><span className="category-icon">{icons[k]}</span><span className="category-title">{n.replace(/^\S+\s/, "")}</span><span className="category-desc">{descriptions[k]}</span><span className="card-arrow">↗</span></a>)}</div>
    </section> : (route === "account" || route === "register") ? <section className="inner-page"><a className="back-link" href="#">← হোমে ফিরুন</a><span className="eyebrow">কমিউনিটির সঙ্গে যুক্ত হোন</span><h1>আপনার অ্যাকাউন্ট</h1><p className="page-intro">লগইন করে গ্রামের তথ্য যোগ করুন ও নিজের অবদান পরিচালনা করুন।</p><Account session={session} initialMode={route === "register" ? "signup" : "login"} /></section>
      : route === "my-items" ? <section className="inner-page"><a className="back-link" href="#">← হোমে ফিরুন</a><span className="eyebrow">আপনার অবদান</span><h1>আমার জমা দেওয়া তথ্য</h1><p className="page-intro">আপনার জমা দেওয়া তথ্যের অবস্থা দেখুন। অপেক্ষমাণ তথ্য সম্পাদনা বা মুছে ফেলতে পারবেন।</p><MyItems session={session} /></section>
      : route === "map" ? <section className="inner-page"><a className="back-link" href="#">← হোমে ফিরুন</a><span className="eyebrow">স্থানভিত্তিক তথ্য</span><h1>গ্রামের মানচিত্র</h1><VillageMap villageId={selectedVillage || undefined} /></section>
      : route === "notifications" ? <section className="inner-page"><a className="back-link" href="#">← হোমে ফিরুন</a><span className="eyebrow">আপনার আপডেট</span><h1>নোটিফিকেশন</h1><Notifications session={session} /></section>
      : route === "reports" && canModerate ? <section className="inner-page"><a className="back-link" href="#admin">← যাচাইয়ে ফিরুন</a><span className="eyebrow">কমিউনিটি নিরাপত্তা</span><h1>রিপোর্ট পর্যালোচনা</h1><ReportModeration /></section>
      : route === "discussions" && canModerate ? <section className="inner-page"><a className="back-link" href="#admin">← যাচাইয়ে ফিরুন</a><span className="eyebrow">কমিউনিটি আলোচনা</span><h1>মন্তব্য যাচাই</h1><DiscussionModeration /></section>
      : route === "villages" && admin ? <section className="inner-page"><a className="back-link" href="#admin">← অ্যাডমিনে ফিরুন</a><span className="eyebrow">কমিউনিটি সেটআপ</span><h1>গ্রাম পরিচালনা</h1><VillageAdmin /></section>
      : route === "calculator" ? <section className="inner-page"><a className="back-link" href="#">← হোমে ফিরুন</a><span className="eyebrow">ফসলের খরচ ও সম্ভাব্য আয়</span><h1>কৃষি হিসাব</h1><p className="page-intro">জমির পরিমাণ, উৎপাদন ও খরচ লিখে সম্ভাব্য লাভ-ক্ষতি হিসাব করুন। এটি আনুমানিক হিসাব—স্থানীয় বাজারদর ও বাস্তব খরচ অনুযায়ী তথ্য দিন।</p><Calculator /></section>
      : route === "submit" ? <section className="inner-page"><a className="back-link" href="#">← হোমে ফিরুন</a><span className="eyebrow">জ্ঞান ভাগ করে নিন</span><h1>নতুন তথ্য যোগ করুন</h1><p className="page-intro">আপনার জানা তথ্য লিখুন। যাচাইয়ের পর তা সবার জন্য প্রকাশিত হবে।</p><Submit session={session} /></section>
      : route === "admin" && canModerate ? <section className="inner-page"><a className="back-link" href="#">← হোমে ফিরুন</a><span className="eyebrow">পরিচালনা</span><h1>তথ্য যাচাই ও পরিচালনা</h1><p className="page-intro">আপনার দায়িত্বাধীন গ্রামের জমা দেওয়া তথ্য যাচাই করুন।</p>{admin && <AdminDashboard />}<List key={"admin-"+selectedVillage} admin villageId={selectedVillage || undefined} /></section>
      : route.startsWith("item/") ? <section className="inner-page"><ItemDetail id={route.slice(5)} session={session} /></section>
      : cat ? <section className="inner-page"><a className="back-link" href="#">← সব বিভাগ</a><span className="eyebrow">আমাদের গ্রামের তথ্যভান্ডার</span><h1><span>{icons[cat[0]]}</span> {cat[1].replace(/^\S+\s/, "")}</h1><p className="page-intro">{descriptions[cat[0]]}</p><List key={cat[0]+"-"+selectedVillage} category={cat[0]} villageId={selectedVillage || undefined} /></section>
      : <section className="inner-page"><a className="back-link" href="#">← হোমে ফিরুন</a><h1>পাতাটি পাওয়া যায়নি</h1></section>}

    </main>
    <footer className="site-footer"><a className="footer-brand" href="#">🌿 আমার গ্রাম</a><p>গ্রামের তথ্য, মানুষের সহযোগিতা</p><div><a href="#submit">তথ্য যোগ</a><a href="#account">অ্যাকাউন্ট</a><a href="#questions">প্রশ্ন ও শিক্ষা</a><a href="#calculator">কৃষি হিসাব</a><a href="#map">মানচিত্র</a><a href="#notifications">নোটিফিকেশন</a><a href="#my-items">আমার তথ্য</a></div><small>© {new Date().getFullYear()} আমার গ্রাম · গ্রামের তথ্য, মানুষের সহযোগিতা</small></footer>
    <button className="back-to-top" aria-label="উপরে যান" onClick={() => window.scrollTo({top:0,behavior:"smooth"})}>↑</button>
    <nav className="mobile-nav"><a href="#" className={home ? "active" : ""}><span>⌂</span>হোম</a><a href="#submit" className={route==="submit" ? "active" : ""}><span>＋</span>তথ্য যোগ</a><a href="#register" className={route==="register" || route==="account" ? "active" : ""}><span>◉</span>অ্যাকাউন্ট</a><a href="#calculator" className={route==="calculator" ? "active" : ""}><span>৳</span>হিসাব</a><a href="#map" className={route==="map" ? "active" : ""}><span>⌖</span>মানচিত্র</a>{canModerate && <a href="#admin"><span>✓</span>যাচাই</a>}</nav>
  </div>;
}
