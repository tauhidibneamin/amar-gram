import { FormEvent, useEffect, useState } from "react";
import type { Session } from "@supabase/supabase-js";
import { db, categories } from "../lib/supabase";
import MapPinPicker from "../components/MapPinPicker";
type Village={id:string;name:string;district:string;upazila:string};
async function sanitizeImage(file:File):Promise<Blob>{
 const bitmap=await createImageBitmap(file);
 try{
  const scale=Math.min(1,1600/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement("canvas");
  canvas.width=Math.max(1,Math.round(bitmap.width*scale));canvas.height=Math.max(1,Math.round(bitmap.height*scale));
  const context=canvas.getContext("2d");if(!context)throw new Error("Canvas unavailable");
  context.drawImage(bitmap,0,0,canvas.width,canvas.height);
  return await new Promise<Blob>((resolve,reject)=>canvas.toBlob(blob=>blob?resolve(blob):reject(new Error("Image conversion failed")),"image/webp",0.82));
 }finally{bitmap.close();}
}
export default function Submit({ session }: { session: Session | null }) {
 const [msg,setMsg]=useState(""),[category,setCategory]=useState(categories[0][0]),[busy,setBusy]=useState(false),[villages,setVillages]=useState<Village[]>([]),[villageId,setVillageId]=useState(""),[file,setFile]=useState<File|null>(null);
 const [latitude,setLatitude]=useState<number|null>(null),[longitude,setLongitude]=useState<number|null>(null);
 function locate(){if(!navigator.geolocation){setMsg("এই ব্রাউজারে অবস্থান সেবা নেই।");return;}setMsg("আপনার অবস্থান নেওয়া হচ্ছে…");navigator.geolocation.getCurrentPosition(position=>{setLatitude(position.coords.latitude);setLongitude(position.coords.longitude);setMsg("অবস্থান যুক্ত হয়েছে। মানচিত্রে পিনটি দেখে নিন।");},()=>setMsg("অবস্থান পাওয়া যায়নি। ব্রাউজারে Location permission দিন অথবা মানচিত্রে জায়গা নির্বাচন করুন।"),{enableHighAccuracy:true,timeout:12000,maximumAge:60000});}
 const guidance:Record<string,string>={
  agriculture:"ফসলের নাম, জমির পরিমাণ, চাষের সময়, খরচ বা ফলনের অভিজ্ঞতা লিখুন।",
  seeds:"বীজের নাম/জাত, পরিমাণ, সংগ্রহের স্থান, মৌসুম ও বিনিময় বা বিক্রির তথ্য দিন।",
  plants:"গাছের স্থানীয় নাম, কোথায় দেখা যায়, ফুল-ফল বা পরিবেশগত গুরুত্ব লিখুন।",
  waste:"বর্জ্যের ধরন, সমস্যার স্থান, পরিমাণ এবং নিরাপদ ব্যবস্থাপনার উপায় লিখুন।",
  market:"পণ্য, একক, দাম, বাজার/এলাকা এবং দাম জানানোর তারিখ উল্লেখ করুন।",
  services:"সেবা বা যন্ত্রের নাম, এলাকা, ভাড়া/খরচ, সময় ও যোগাযোগের উপায় লিখুন।",
  questions:"প্রশ্নটি স্পষ্ট করে লিখুন; সম্ভব হলে বিষয়, শ্রেণি বা প্রয়োজনীয় প্রেক্ষাপট দিন।",
  fisheries:"মাছের প্রজাতি, পুকুর/জলাশয়ের ধরন, চাষের সময়, খাবার, রোগ বা উৎপাদনের অভিজ্ঞতা লিখুন।",
  livestock:"পশু বা পাখির প্রজাতি, পালনপদ্ধতি, খাবার, সাধারণ সমস্যা ও অভিজ্ঞতা লিখুন; চিকিৎসার ক্ষেত্রে বিশেষজ্ঞের পরামর্শ উল্লেখ করুন।",
  education:"শিক্ষাপ্রতিষ্ঠান, শ্রেণি, বৃত্তি, প্রশিক্ষণ বা শেখার সুযোগের যোগ্যতা ও যোগাযোগের তথ্য দিন।",
  jobs:"কাজের ধরন, কর্মস্থল, যোগ্যতা, পারিশ্রমিক, আবেদনের সময়সীমা ও যাচাইযোগ্য যোগাযোগ দিন।",
  infrastructure:"সমস্যা বা স্থাপনার সুনির্দিষ্ট এলাকা, বর্তমান অবস্থা, প্রয়োজনীয় মেরামত ও প্রাসঙ্গিক তথ্য লিখুন।",
  culture:"স্থানীয় ইতিহাস, উৎসব, লোকজ জ্ঞান বা ঐতিহ্যের বিবরণ, সময়, স্থান এবং তথ্যের উৎস উল্লেখ করুন।",
  disaster:"দুর্যোগের ধরন, নিরাপদ আশ্রয়, প্রস্তুতি, সহায়তার স্থান ও যাচাইকৃত জরুরি যোগাযোগ দিন।",
  "public-services":"সেবার নাম, দায়িত্বপ্রাপ্ত দপ্তর, ঠিকানা, সময়সূচি, প্রয়োজনীয় কাগজপত্র ও যাচাইকৃত যোগাযোগ দিন.",
  "lost-found":"কী হারিয়েছে/পাওয়া গেছে, আনুমানিক এলাকা ও সময় লিখুন। পরিচয়পত্র নম্বর, পূর্ণ ঠিকানা, ব্যক্তিগত ফোন, ব্যাংক/বিকাশ তথ্য বা সংবেদনশীল ছবি দেবেন না। মালিকানা যাচাইয়ের জন্য কিছু শনাক্তকারী বিবরণ প্রকাশ না করে নিজের কাছে রাখুন।",
  tourism:"স্থানের নাম, যাওয়ার পথ, উপযুক্ত মৌসুম, পরিবেশ ও নিরাপত্তা, প্রবেশ/অনুমতির নিয়ম এবং স্থানীয়ভাবে যাচাই করা তথ্য লিখুন।",
  travelogues:"নিজের ভ্রমণ অভিজ্ঞতা, যাতায়াত, খরচের আনুমানিক হিসাব, পরিবেশ ও দায়িত্বশীল ভ্রমণের পরামর্শ লিখুন। অন্যের ছবি/ভিডিও অনুমতি ছাড়া দেবেন না।"
 };
 useEffect(()=>{let live=true;const client=db;async function load(){if(!client)return;const {data}=await client.from("villages").select("id,name,district,upazila").order("name");if(live)setVillages((data??[]) as Village[]);}void load();return()=>{live=false}},[]);
 if(!session)return <div className="card submit-auth-prompt"><span className="category-icon">🔐</span><h2>তথ্য যোগ করতে অ্যাকাউন্ট প্রয়োজন</h2><p>আপনার অবদান নিরাপদে সংরক্ষণ ও পরে সম্পাদনা করতে আগে লগইন করুন অথবা নতুন অ্যাকাউন্ট তৈরি করুন।</p><div className="submit-auth-actions"><a className="primary-btn" href="#register">নতুন অ্যাকাউন্ট তৈরি করুন ↗</a><a className="text-btn" href="#account">আগে থেকেই অ্যাকাউন্ট আছে? লগইন</a></div></div>;
 const userId=session.user.id;
 async function send(e:FormEvent<HTMLFormElement>){e.preventDefault();const client=db;if(!client)return;const form=e.currentTarget,f=new FormData(form),get=(k:string)=>String(f.get(k)??"").trim();if(get("contact")&&!f.get("consent")){setMsg("নম্বর প্রকাশের অনুমতিতে টিক দিন।");return;}if(category==="lost-found" && (/(?:\+?\d[\d\s-]{7,}\d|https?:\/\/|www\.)/i.test(get("body")) || /\b(?:nid|জাতীয় পরিচয়|ব্যাংক|বিকাশ|নগদ|পিন নম্বর|ওটিপি)\b/i.test(get("body")))){setMsg("নিরাপত্তার জন্য হারানো-পাওয়ার বিবরণে ফোন নম্বর, লিংক, পরিচয়পত্র/ব্যাংক/মোবাইল ব্যাংকিং তথ্য দেবেন না।");return;}if(file&&!f.get("image_consent")){setMsg("ছবিটি প্রকাশের অনুমতি দিতে টিক দিন।");return;}if(file&&(file.size>5*1024*1024||!["image/jpeg","image/png","image/webp"].includes(file.type))){setMsg("ছবি JPG, PNG বা WebP হতে হবে এবং সর্বোচ্চ ৫ MB।");return;}const village=villages.find(v=>v.id===villageId);if(!village&&!get("village")){setMsg("গ্রামের নাম লিখুন অথবা তালিকা থেকে নির্বাচন করুন।");return;}const lat=latitude,lon=longitude;if((lat===null)!==(lon===null)){setMsg("মানচিত্রের জন্য অক্ষাংশ ও দ্রাঘিমাংশ দুটিই দিতে হবে।");return;}if(lat!==null&&!f.get("location_consent")){setMsg("মানচিত্রে অবস্থান প্রকাশের অনুমতি দিতে টিক দিন।");return;}if((lat!==null&&(!Number.isFinite(lat)||lat < -90||lat>90))||(lon!==null&&(!Number.isFinite(lon)||lon < -180||lon>180))){setMsg("অক্ষাংশ বা দ্রাঘিমাংশ সঠিক নয়।");return;}
 setBusy(true);setMsg("");let imagePath:string|null=null;
 if(file){try{const safeImage=await sanitizeImage(file);if(safeImage.size>5*1024*1024)throw new Error("Image too large");imagePath=userId+"/"+crypto.randomUUID()+".webp";const {error:uploadError}=await client.storage.from("submission-media").upload(imagePath,safeImage,{contentType:"image/webp",upsert:false});if(uploadError)throw uploadError;}catch{setBusy(false);setMsg("ছবি প্রস্তুত বা আপলোড হয়নি। অন্য ছবি চেষ্টা করুন।");return;}}
 const {error}=await client.from("submissions").insert({category:get("category"),village:village?.name??get("village"),village_id:village?.id??null,title:get("title"),body:get("body"),contact:get("contact")||null,contact_public_consent:Boolean(f.get("consent")),latitude:lat,longitude:lon,location_public_consent:Boolean(f.get("location_consent")),image_path:imagePath,image_public_consent:Boolean(f.get("image_consent"))});
 if(error&&imagePath)await client.storage.from("submission-media").remove([imagePath]);setBusy(false);if(error){setMsg("জমা হয়নি। প্রয়োজনীয় ঘর ও ডেটাবেজ migration পরীক্ষা করুন।");return;}form.reset();setCategory(categories[0][0]);setVillageId("");setFile(null);setLatitude(null);setLongitude(null);setMsg("তথ্য জমা হয়েছে। যাচাইয়ের পর প্রকাশিত হবে।");
 }
 return <form className="card submit-card" onSubmit={send}>
 <p className="form-hint">{guidance[category]} সঠিক ও যাচাইযোগ্য তথ্য দিন; অনুমোদনের পর প্রকাশিত হবে।</p>
 <select name="category" aria-label="বিভাগ" value={category} onChange={e=>setCategory(e.target.value)}>{categories.map(([k,n])=><option key={k} value={k}>{n}</option>)}</select>
 {villages.length>0&&<label>কমিউনিটি / গ্রাম<select value={villageId} onChange={e=>setVillageId(e.target.value)}><option value="">তালিকায় নেই—নিচে নাম লিখব</option>{villages.map(v=><option key={v.id} value={v.id}>{v.name}{v.upazila?" · "+v.upazila:""}{v.district?" · "+v.district:""}</option>)}</select></label>}
 <input name="village" aria-label="গ্রাম" placeholder="গ্রামের নাম লিখুন (তালিকায় না থাকলে)" maxLength={100} required={!villageId} disabled={!!villageId}/>
 <input name="title" placeholder="শিরোনাম" aria-label="শিরোনাম" required maxLength={120}/>
 <textarea name="body" placeholder="বিস্তারিত বিবরণ" aria-label="বিবরণ" required maxLength={3000}/>
 <MapPinPicker latitude={latitude} longitude={longitude} onChange={(lat,lon)=>{setLatitude(lat);setLongitude(lon);}}/><div className="location-inputs"><label>অক্ষাংশ<input name="latitude" type="number" value={latitude??""} onChange={e=>setLatitude(e.target.value===""?null:Number(e.target.value))} min="-90" max="90" step="any" placeholder="মানচিত্রে পিন দিলে আসবে"/></label><label>দ্রাঘিমাংশ<input name="longitude" type="number" value={longitude??""} onChange={e=>setLongitude(e.target.value===""?null:Number(e.target.value))} min="-180" max="180" step="any" placeholder="মানচিত্রে পিন দিলে আসবে"/></label></div><button type="button" className="secondary-button" onClick={locate}>⌖ আমার বর্তমান অবস্থান নিন</button><button type="button" className="text-btn" onClick={()=>{setLatitude(null);setLongitude(null);}}>পিন সরিয়ে ফেলুন</button><label><input type="checkbox" name="location_consent"/> আমার দেওয়া অবস্থান মানচিত্রে সবার জন্য প্রকাশ করতে সম্মতি দিচ্ছি।</label>
 <label className="upload-field">ছবি যোগ করুন (ঐচ্ছিক, সর্বোচ্চ ৫ MB)<input type="file" accept="image/jpeg,image/png,image/webp" onChange={e=>setFile(e.target.files?.[0]??null)}/>{file&&<small>{file.name} · {(file.size/1024/1024).toFixed(2)} MB</small>}</label><label><input type="checkbox" name="image_consent"/> ছবিটি প্রকাশের অধিকার আমার আছে এবং এটি সবার জন্য দেখাতে সম্মতি দিচ্ছি।</label>
 {category!=="lost-found" && <><input name="contact" type="tel" placeholder="ফোন (ঐচ্ছিক)" aria-label="ফোন" maxLength={20}/><label><input type="checkbox" name="consent"/> আমার দেওয়া ফোন নম্বরটি প্রকাশ্যে দেখানোর অনুমতি দিচ্ছি।</label></>}{category==="lost-found" && <div className="safety-notice" role="note"><strong>🔐 নিরাপত্তা নির্দেশনা</strong><p>প্রতিটি বিজ্ঞপ্তি প্রকাশের আগে যাচাই করা হবে। কোনো টাকা/পুরস্কার অগ্রিম পাঠাবেন না, OTP/PIN দেবেন না, একা দেখা করতে যাবেন না। মালিকানা যাচাইয়ের জন্য বিজ্ঞপ্তিতে সব শনাক্তকারী তথ্য প্রকাশ করবেন না। জরুরি বা সন্দেহজনক ঘটনায় স্থানীয় আইনশৃঙ্খলা বাহিনীর সহায়তা নিন।</p></div>}
 <button className="form-submit" disabled={busy}>{busy?"জমা হচ্ছে…":"তথ্য জমা দিন"}</button><p role="status">{msg}</p>
 </form>;
}