import { createClient } from "@supabase/supabase-js";
const url = import.meta.env.VITE_SUPABASE_URL;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY; // শুধু anon key, service_role কখনো নয়
export const db = url && key ? createClient(url, key) : null;
export type Item = { id: string; category: string; village: string; title: string; body: string; contact: string | null; contact_public_consent?: boolean; status: string; created_at: string; village_id?: string | null; latitude?: number | null; longitude?: number | null; image_path?: string | null; location_public_consent?: boolean; image_public_consent?: boolean };
export const categories: [string, string][] = [["agriculture","🌾 কৃষকের অভিজ্ঞতা"],["seeds","🌱 বীজ ব্যাংক"],["plants","🌿 গাছ ও প্রকৃতি"],["waste","♻️ বর্জ্য ও পরিবেশ"],["market","🥬 বাজার ও ভাঙারি"],["services","🚜 যন্ত্র ও সেবা"],["questions","❓ প্রশ্ন ও শিক্ষা"]];
