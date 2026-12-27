import { useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { db } from "../lib/supabase";

export default function Account({ session }: { session: Session | null }) {
  const [mode, setMode] = useState<"login" | "signup" | "reset">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  if (session) return <div className="account-card"><div className="account-symbol">✓</div><h2>আপনি অ্যাকাউন্টে প্রবেশ করেছেন</h2><p className="account-email">{session.user.email}</p><p>এখন আপনি গ্রামের তথ্য জমা দিতে পারবেন এবং নিজের অবদান পরিচালনা করতে পারবেন।</p><button className="form-submit" onClick={() => db?.auth.signOut()}>লগআউট করুন</button></div>;
  async function run() {
    if (!db) { setMessage("ডেটাবেস এখনো যুক্ত করা হয়নি। আগে Supabase সেটআপ প্রয়োজন।"); return; }
    if (!email.trim()) { setMessage("আপনার ইমেইল ঠিকানা লিখুন।"); return; }
    if (mode !== "reset" && password.length < 6) { setMessage("পাসওয়ার্ড কমপক্ষে ৬ অক্ষরের হতে হবে।"); return; }
    setBusy(true); setMessage("");
    const result = mode === "signup" ? await db.auth.signUp({ email: email.trim(), password }) : mode === "reset" ? await db.auth.resetPasswordForEmail(email.trim()) : await db.auth.signInWithPassword({ email: email.trim(), password });
    setBusy(false);
    setMessage(result.error ? result.error.message : mode === "signup" ? "নিবন্ধনের অনুরোধ সফল হয়েছে। ইমেইল যাচাই করতে ইনবক্স দেখুন।" : mode === "reset" ? "পাসওয়ার্ড রিসেটের নির্দেশনা ইমেইলে পাঠানো হয়েছে (যদি অ্যাকাউন্টটি থাকে)।" : "লগইন সফল হয়েছে।");
  }
  return <div className="account-card"><div className="account-symbol">♙</div><h2>{mode === "login" ? "আবার স্বাগতম" : mode === "signup" ? "নতুন অ্যাকাউন্ট তৈরি করুন" : "পাসওয়ার্ড পুনরুদ্ধার"}</h2><p>{mode === "login" ? "আপনার অ্যাকাউন্টে প্রবেশ করুন।" : mode === "signup" ? "আমাদের গ্রামের তথ্যভান্ডারে অবদান রাখতে যুক্ত হোন।" : "আপনার অ্যাকাউন্টের ইমেইল দিন।"}</p><label>ইমেইল ঠিকানা</label><input type="email" autoComplete="email" placeholder="name@example.com" value={email} onChange={e => setEmail(e.target.value)} />{mode !== "reset" && <><label>পাসওয়ার্ড</label><input type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} placeholder="কমপক্ষে ৬ অক্ষর" value={password} onChange={e => setPassword(e.target.value)} /></>}<button className="form-submit" disabled={busy} onClick={run}>{busy ? "অপেক্ষা করুন…" : mode === "login" ? "লগইন করুন" : mode === "signup" ? "অ্যাকাউন্ট তৈরি করুন" : "রিসেট লিংক পাঠান"}</button>{message && <p className="form-message" role="status">{message}</p>}<div className="account-switch">{mode !== "login" && <button onClick={() => {setMode("login");setMessage("");}}>লগইন</button>}{mode !== "signup" && <button onClick={() => {setMode("signup");setMessage("");}}>নতুন অ্যাকাউন্ট</button>}{mode !== "reset" && <button onClick={() => {setMode("reset");setMessage("");}}>পাসওয়ার্ড ভুলে গেছেন?</button>}</div></div>;
}
