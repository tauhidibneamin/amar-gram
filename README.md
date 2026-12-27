# আমার গ্রাম — গ্রামের তথ্য, মানুষের সহযোগিতা

প্রতিটি গ্রামের তথ্য, অভিজ্ঞতা, স্থানীয় সম্পদ ও পারস্পরিক সহযোগিতার জন্য মোবাইল-প্রথম ওয়েব প্ল্যাটফর্ম। এটি কোনো নির্দিষ্ট গ্রাম বা উপজেলার মধ্যে সীমাবদ্ধ নয়।

## চালু করার নিয়ম (Windows)

1. Node.js LTS এবং Git for Windows ইনস্টল থাকতে হবে।
2. প্রথমবার `start.bat` ডাবল-ক্লিক করুন। প্রয়োজন হলে এটি নিজে থেকেই package install করবে।
3. ব্রাউজারে টার্মিনালে দেখানো ঠিকানা খুলুন (সাধারণত `http://localhost:5173`)।
4. পরবর্তী সংস্করণ নিতে `update.bat` ডাবল-ক্লিক করুন, তারপর `start.bat` চালান।

এই ফোল্ডারটি GitHub repository-র সঙ্গে একবার সংযুক্ত না থাকলে `connect-update.bat` চালিয়ে খালি GitHub repository-র HTTPS URL দিতে হবে। আপনার বর্তমান ফোল্ডারটি ইতিমধ্যে `tauhidibneamin/amar-gram` repository-র সঙ্গে যুক্ত থাকলে নতুন করে সংযোগ করবেন না।

## Supabase ডেটাবেস (একবারের সেটআপ)

1. Supabase project তৈরি করুন।
2. SQL Editor-এ `supabase/migrations/001_init.sql` একবার চালান।
3. `.env.example` কপি করে `.env` বানিয়ে Project URL ও anon/public key বসান:
   - `VITE_SUPABASE_URL=...`
   - `VITE_SUPABASE_ANON_KEY=...`
4. SQL Editor-এ `supabase/SETUP_AFTER_001.sql`-এর সম্পূর্ণ SQL একবার চালান। এটি 002–011-এর কমিউনিটি মডিউল, RLS, storage, notifications, discussion ও reporting schema তৈরি করে।
5. নিজের account তৈরি করে Global Admin role দিন:
   `update public.profiles set role='admin' where id=(select id from auth.users where email='YOUR_EMAIL');`

**গুরুত্বপূর্ণ:** `SETUP_AFTER_001.sql` সফলভাবে চালানো হয়ে থাকলে এটি আবার চালাবেন না। অতিরিক্ত ১৫টি বিভাগের জন্য আলাদা করে `supabase/migrations/012_expand_categories.sql` একবার চালাতে হবে। পুরোনো ডেটা মুছে না দিয়ে এটি category validation হালনাগাদ করে।

কখনো Supabase `service_role` key বা database password frontend `.env`-এ রাখবেন না বা কারও সঙ্গে শেয়ার করবেন না। শুধু anon/public key ব্যবহার করুন।

## এই সংস্করণের সুবিধা

- Responsive home page, animated sections, mobile navigation ও reduced-motion support
- ১৫টি বিষয়ভিত্তিক বিভাগ, সার্চ, village filter ও অনুমোদিত তথ্যের তালিকা
- Email signup, login, password reset ও profile preferences
- নিজের জমা দেওয়া তথ্য দেখা, অপেক্ষমাণ তথ্য সম্পাদনা এবং নিজের তথ্য মুছে ফেলা
- Moderator/Admin review queue, village-specific moderation ও global admin dashboard
- কৃষি খরচ, সম্ভাব্য আয়, লাভ-ক্ষতি ও break-even calculator
- বহু-গ্রামের directory, village membership ও moderator assignment
- মানচিত্রে ক্লিক/ট্যাপ করে পিন বসানো, পিন টেনে সরানো, GPS location এবং manual coordinates
- অনুমোদিত ও অবস্থান প্রকাশে সম্মত সব তথ্যের interactive multi-marker map
- Private image storage, image resizing ও metadata stripping; প্রকাশের আগে আলাদা consent
- In-app notifications, moderated discussion/Q&A ও content reporting
- PWA manifest/service-worker app shell

## প্রকাশ ও নিরাপত্তা সংক্রান্ত নোট

- GitHub Actions-এ TypeScript check ও production build চালানো হয়।
- এটি এখনো কোনো public hosting provider-এ deploy করা হয়নি। Production URL, domain, hosting configuration এবং Supabase Auth redirect URLs আলাদাভাবে সেট করতে হবে।
- মানচিত্র ও map tiles OpenStreetMap থেকে আসে; Leaflet library CDN থেকে লোড হয়। মানচিত্র ব্যবহারে internet connection প্রয়োজন।
- Browser push notification (VAPID/server-side delivery), advanced GIS layers, live analytics ও formal security review এখনো অন্তর্ভুক্ত নয়।
- Supabase-এর live project-এ সরাসরি প্রবেশ করে এই repository থেকে database operation পরীক্ষা করা হয়নি। SQL migration সফলভাবে চালানো এবং Auth redirect URL যাচাই করা project owner-এর প্রয়োজনীয় setup।
- Supabase project-এ backup/export রেখে migration চালানো উত্তম।
