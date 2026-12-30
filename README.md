# TEAMERROR — Free Fire Guild Management & Member Support App

**Developed by YASH RAJPUT**

TEAMERROR is a live guild management web app and Android app for a Free Fire
esports guild. Members can view the guild, raise problems, request wishlist
items and follow announcements, while the Guild Leader and officers manage
members, replies, roles and access — with everything synced live between the
website and the Android app.

- **Live website:** https://errorhere.vercel.app
- **Android app (APK):** https://errorhere.vercel.app/TEAMERROR.apk
- **Privacy policy:** https://errorhere.vercel.app/privacy.html


## Features

- Public guild showcase (member IGN, role, rank and status + announcements)
  that anyone can view without login
- Google / email login with a server-checked guild security code
- Role-based access: Guild Leader, Acting Guild Leader, Officer and Member,
  enforced in the database with Row Level Security
- Raise a Problem, My Submissions, wishlist requests, guild board,
  announcements and polls
- Leader/officer inbox with replies, status updates, member roster
  management and an Access & Security panel
- Live sync between website and Android app (Supabase Realtime + polling):
  posts, replies and deletions appear for everyone without manual refresh,
  and deleted items never come back (server-side deleted-ticket tombstones)
- Personal themes and animations per user, mobile-first responsive design

## Tech stack

- **Frontend:** React 18, Vite, Tailwind CSS, Framer Motion, Lucide icons
- **Backend:** Supabase (PostgreSQL, Auth, Realtime, Row Level Security)
- **Android app:** Capacitor (package `com.teamerror.guild`)
- **Hosting:** Vercel

## Project structure

```
TEAMERROR/
├── src/          React app (components, services, themes)
├── public/       Privacy, terms, SEO files
├── supabase/     Database schema, RLS policies and SQL migrations
├── android/      Capacitor Android project
├── scripts/      Sync verification checks
└── docs/         App icon and screenshots
```

## Run locally

```bash
npm install
npm run dev     # demo mode, or copy .env.example to .env for live mode
npm run build   # production build into dist/
```

For live mode, create a free Supabase project, run `supabase/schema.sql` in
the Supabase SQL Editor, and set `VITE_SUPABASE_URL` and
`VITE_SUPABASE_ANON_KEY` (publishable/anon key only — never the
service_role/secret key) in `.env` or in Vercel environment variables.

## Android app

```bash
npm run build
npx cap sync android
```

Then open the `android/` folder in Android Studio to build the APK/AAB.
Signing keystore and passwords are intentionally not included in this repo.

## Security

No secret keys are stored in this repository. The guild security code is
checked on the server and stored only as a hash, roles come from server-side
records, and database Row Level Security decides who can read or change data.
