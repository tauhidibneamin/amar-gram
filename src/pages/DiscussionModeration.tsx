import { useCallback, useEffect, useState } from "react";
import { db } from "../lib/supabase";
type Pending={id:string;submission_id:string;user_id:string;body:string;created_at:string};
export default function DiscussionModeration(){
 const [rows,setRows]=useState<Pending[]>([]),[message,setMessage]=useState("");
 const load=useCallback(async()=>{const client=db;if(!client)return;const {data,error}=await client.from("comments").select("id,submission_id,user_id,body,created_at").eq("status","pending").order("created_at",{ascending:true}).limit(100);if(error)setMessage("মন্তব্যের তালিকা পাওয়া যায়নি।");else{setRows((data??[]) as Pending[]);setMessage("");}},[]);
 useEffect(()=>{void load()},[load]);
 async function review(id:string,status:"approved"|"rejected"){if(!db)return;const {error}=await db.from("comments").update({status}).eq("id",id);setMessage(error?"পরিবর্তন সংরক্ষণ হয়নি।":"মন্তব্যের অবস্থা হালনাগাদ হয়েছে।");if(!error)await load();}
 return <section className="discussion-moderation"><div className="module-toolbar"><div><h2>মন্তব্য যাচাই</h2><p>প্রকাশের আগে আলোচনা ও উত্তর যাচাই করুন।</p></div><button className="secondary-button" onClick={()=>void load()}>হালনাগাদ</button></div>{message&&<p role="status">{message}</p>}{!rows.length&&<div className="card empty-state">যাচাইয়ের জন্য কোনো মন্তব্য নেই।</div>}{rows.map(r=><article className="card moderation-comment" key={r.id}><p>{r.body}</p><small>{new Date(r.created_at).toLocaleString("bn-BD")} · {r.user_id}</small><div className="review-actions"><a href={"#item/"+r.submission_id}>মূল তথ্য দেখুন</a><button onClick={()=>void review(r.id,"approved")}>অনুমোদন</button><button className="danger-button" onClick={()=>void review(r.id,"rejected")}>বাতিল</button></div></article>)}</section>;
}