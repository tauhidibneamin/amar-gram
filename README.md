# আমার গ্রাম — গ্রামের তথ্য, মানুষের সহযোগিতা

প্রতিটি গ্রামের তথ্য, অভিজ্ঞতা, স্থানীয় সম্পদ ও পারস্পরিক সহযোগিতার জন্য একটি মোবাইল-প্রথম ওয়েব প্ল্যাটফর্ম। কোনো নির্দিষ্ট গ্রাম/ইউনিয়ন/উপজেলার নামে এটি সীমাবদ্ধ নয়। তথ্য জমা দেওয়ার সময় ব্যবহারকারী নিজের গ্রামের নাম লিখবেন।

## একবারের স্থানীয় সেটআপ

1. Windows-এ Node.js LTS এবং Git for Windows ইনস্টল থাকতে হবে।
2. এই ফোল্ডারে Command Prompt খুলে `npm install` চালান।
3. `start.bat` ডাবল-ক্লিক করুন, অথবা Command Prompt-এ `npm run dev` লিখুন।
4. টার্মিনালে দেখানো `http://localhost:...` ঠিকানাটি ব্রাউজারে খুলুন।

## ভবিষ্যতে আপডেট — ZIP ছাড়াই

একবার GitHub repository-র সঙ্গে এই ফোল্ডার যুক্ত হয়ে গেলে পরবর্তী আপডেটের জন্য শুধু `update.bat` চালাতে হবে। এটি সর্বশেষ কোড নামাবে এবং প্রয়োজনীয় package install করবে।

প্রথমবার সংযোগের জন্য:

1. GitHub-এ একটি **খালি (empty)** repository তৈরি করুন; README, license বা .gitignore দিয়ে initialize করবেন না।
2. `connect-update.bat` চালান এবং GitHub repository-র HTTPS URL দিন, যেমন `https://github.com/USERNAME/amar-gram.git`।
3. GitHub sign-in/credential prompt এলে নিজের GitHub account দিয়ে অনুমোদন করুন।
4. এরপর থেকে `update.bat`-ই যথেষ্ট।

এই সংযোগ একবারই করতে হবে। GitHub repository-তে নতুন সংস্করণ প্রকাশ করা হলে আপনার কম্পিউটারে `update.bat` চালিয়ে তা পাওয়া যাবে। Git ইনস্টল না থাকলে: https://git-scm.com/download/win

## Supabase ডেটাবেস যুক্ত করা (একবার)

1. Supabase-এ একটি project তৈরি করুন।
2. SQL Editor-এ `supabase/migrations/001_init.sql`-এর সম্পূর্ণ SQL একবার চালান।
3. `.env.example` কপি করে একই ফোল্ডারে `.env` নামে রাখুন।
4. `.env`-এ Supabase Project URL ও anon/public key বসান:
   - `VITE_SUPABASE_URL=...`
   - `VITE_SUPABASE_ANON_KEY=...`
5. Development server বন্ধ করে আবার `start.bat` চালান।
6. নিজের account তৈরি করার পর SQL Editor থেকে নিজের ইমেইল দিয়ে admin role দিন:
   `update public.profiles set role='admin' where id=(select id from auth.users where email='YOUR_EMAIL');`

**কখনোই** Supabase `service_role` key, database password বা অন্য secret `.env`-এর frontend variable-এ রাখবেন না বা কারও সঙ্গে শেয়ার করবেন না। `.env` Git-এ commit হয় না। ফোন নম্বর প্রকাশের সম্মতি database-এও যাচাই করা হয়।

## এই সংস্করণে

- Responsive home page, animated hero, scroll reveal, progress indicator, mobile navigation ও reduced-motion support
- সাতটি তথ্য বিভাগ, সার্চ ও অনুমোদিত তথ্যের তালিকা
- Email signup/login/password reset
- তথ্য জমা, ফোন নম্বর প্রকাশে স্পষ্ট সম্মতি, admin approval/rejection
- গ্রাম-নিরপেক্ষ ব্র্যান্ডিং; জমা দেওয়ার সময় নিজ গ্রামের নাম দেওয়া যায়
- ভবিষ্যৎ কোড আপডেটের জন্য Git-based `update.bat`

## নতুন কমিউনিটি মডিউল চালু করা (একবার)

আগের `001_init.sql` চালানো থাকলে এখন Supabase Dashboard → SQL Editor খুলে `supabase/SETUP_AFTER_001.sql` ফাইলের সম্পূর্ণ SQL একবারে চালান। এই একক ফাইলে 002–011-এর সব অতিরিক্ত schema, RLS policy, private image storage, multi-village, discussion, notification ও reporting setup ধারাবাহিকভাবে রয়েছে। আলাদা migration ফাইলগুলো version history ও ভবিষ্যৎ পরিবর্তনের জন্য রাখা হয়েছে।

SQL চালানোর আগে Supabase project-এর backup/export রাখা ভালো। স্ক্রিপ্টটি সফল হলে অতিরিক্ত SQL চালানোর প্রয়োজন নেই। কোনো error হলে একই স্ক্রিপ্ট বারবার না চালিয়ে error message যাচাই করুন।

**গ্রাম প্রশাসন:** প্রথমে Global Admin হিসেবে `গ্রাম পরিচালনা` থেকে গ্রাম যোগ করুন। এরপর সদস্যের Supabase Auth UUID দিয়ে সেই গ্রামের Moderator/Admin নিয়োগ করুন।

**ছবি ও মানচিত্র:** ছবি সর্বোচ্চ ৫ MB JPG/PNG/WebP; private Storage bucket-এ থাকে এবং অনুমোদনের পর signed URL দিয়ে দেখানো হয়। অবস্থান বা ছবি প্রকাশের আগে আলাদা সম্মতি দিতে হয়। অবস্থান যোগ করতে ব্রাউজারের Location permission লাগতে পারে।

## অতিরিক্ত বিষয়ভিত্তিক বিভাগ চালু করা (একবার)\n\nনতুন মৎস্য, প্রাণিসম্পদ, শিক্ষা, কর্মসংস্থান, অবকাঠামো, সংস্কৃতি, দুর্যোগ প্রস্তুতি ও স্থানীয় জনসেবার বিভাগ চালু করতে Supabase SQL Editor-এ `supabase/migrations/012_expand_categories.sql` একবার চালান। এটি বিদ্যমান তথ্য মুছে না দিয়ে category validation-এ নতুন মানগুলো অনুমোদন করে।\n\n## এই আপডেটে যোগ হওয়া সুবিধা

- নিজের জমা দেওয়া তথ্য ও অনুমোদনের অবস্থা দেখা
- অপেক্ষমাণ তথ্য সম্পাদনা এবং নিজের তথ্য মুছে ফেলা
- প্রশাসকের জন্য অপেক্ষমাণ/অনুমোদিত/বাতিল তথ্য আলাদা করে দেখা
- কৃষি খরচ, বিক্রয় আয় ও সম্ভাব্য লাভ-ক্ষতির ক্যালকুলেটর
- ইনস্টলযোগ্য PWA shell এবং মৌলিক offline app-shell cache
- বহু-গ্রামের তালিকা, গ্রামভিত্তিক তথ্য ফিল্টার এবং Moderator/Admin নিয়োগ
- সম্মতিসহ স্থানাঙ্ক, OpenStreetMap-ভিত্তিক কমিউনিটি মানচিত্র
- ব্যক্তিগত Storage bucket-এ নিরাপদ ছবি আপলোড
- তথ্য অনুমোদন/বাতিলে in-app notification
- তথ্যের বিস্তারিত পাতায় moderated discussion / Q&A
- অনুপযুক্ত বা ঝুঁকিপূর্ণ তথ্য রিপোর্ট এবং মডারেশন queue

## গুরুত্বপূর্ণ সীমা

এটি উন্নত করা প্রথম কার্যকর সংস্করণ, এখনো পূর্ণাঙ্গ production deployment নয়। বাস্তব login/data কাজ করতে Supabase project যুক্ত ও security policy পরীক্ষা করতে হবে। GitHub repository তৈরি ও প্রথমবার সংযোগ না করা পর্যন্ত স্বয়ংক্রিয় update কাজ করবে না। ব্রাউজার Push Notification (VAPID/সার্ভার সেটআপ প্রয়োজন), live multi-marker GIS, ছবি resize/EXIF stripping, advanced analytics এবং production hosting এখনও আলাদা কাজ। Supabase SQL migration 002–007 চালানো ছাড়া নতুন ডেটাবেস মডিউলগুলো কাজ করবে না।
