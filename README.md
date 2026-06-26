# 💰 SharedLedger Cloud
### Centralised income & expense tracker — accessible from anywhere in the world

A Progressive Web App (PWA) that works like a Play Store app:
- **Install it** on any phone, tablet, or desktop from the browser
- **Access from anywhere** — cloud-hosted, no Wi-Fi restrictions
- **One database** — all users see the same live data
- **Zero dependencies** — pure Node.js, no npm install needed

---

## 🚀 Deployment Guide (Free, ~15 minutes)

You need two free services:
| Service | Purpose | Free tier |
|---|---|---|
| **Supabase** | Cloud database (PostgreSQL) | 500MB, unlimited API calls |
| **Railway** | Runs the Node.js server | $5 free credit/month (~500 hrs) |

---

### STEP 1 — Set up Supabase (database)

1. Go to **https://supabase.com** → Sign up (free)
2. Click **New Project** → give it a name (e.g. `sharedledger`) → choose a region close to you → set a DB password → **Create Project** (takes ~2 min)
3. Once ready, go to **SQL Editor** (left sidebar) → **New Query**
4. Open the file `supabase_setup.sql` from this folder, copy everything, paste into the editor → click **Run**
5. You should see: `SharedLedger database ready ✓`
6. Go to **Project Settings** → **API** → copy two values:
   - **Project URL** (looks like `https://abcdefgh.supabase.co`)
   - **anon / public key** (long string starting with `eyJ…`)

---

### STEP 2 — Deploy to Railway (the server)

1. Go to **https://railway.app** → Sign up with GitHub (free)
2. Click **New Project** → **Deploy from GitHub repo**
   - If you haven't pushed to GitHub yet, use **Deploy from local** or GitHub Desktop to push this folder first
   - Or use Railway CLI: `npm i -g @railway/cli && railway login && railway init && railway up`
3. Once deployed, click your service → **Variables** → add:
   ```
   SUPABASE_URL        = https://YOUR_PROJECT.supabase.co
   SUPABASE_ANON_KEY   = eyJ...your_anon_key...
   ```
4. Railway will redeploy automatically → click **View Logs** to confirm:
   `💰 SharedLedger Cloud running on port …`
5. Go to **Settings** → **Domains** → click **Generate Domain**
   → You get a URL like `https://sharedledger-production.up.railway.app`

**That's your app URL. Share it with everyone!** 🎉

---

### STEP 3 — Install as an app (optional but recommended)

**Android (Chrome):**
1. Open your Railway URL in Chrome
2. Tap the menu (⋮) → **Add to Home Screen** → **Install**
3. Done — it appears on your home screen like any app

**iPhone (Safari):**
1. Open your Railway URL in Safari
2. Tap the **Share** button → **Add to Home Screen** → **Add**

**Desktop (Chrome/Edge):**
1. Open the URL
2. Click the install icon (⊕) in the address bar → **Install**

---

## 📁 File Structure

```
sharedledger-cloud/
├── server.js               ← Node.js server (zero npm dependencies)
├── package.json            ← Project metadata
├── Procfile                ← Railway start command
├── .gitignore
├── .env.example            ← Template for environment variables
├── supabase_setup.sql      ← Run this once in Supabase SQL Editor
└── public/
    ├── index.html          ← The full PWA app
    ├── sw.js               ← Service worker (offline support)
    ├── manifest.webmanifest← PWA manifest (makes it installable)
    ├── icon-192.png        ← App icon
    └── icon-512.png        ← App icon (large)
```

---

## 🔧 Running Locally (for testing)

```bash
# Set environment variables
export SUPABASE_URL=https://your-project.supabase.co
export SUPABASE_ANON_KEY=eyJ...

# Start
node server.js

# Open http://localhost:3000
```

On Windows (Command Prompt):
```
set SUPABASE_URL=https://your-project.supabase.co
set SUPABASE_ANON_KEY=eyJ...
node server.js
```

---

## 🌐 Alternative Free Hosting Options

| Platform | Notes |
|---|---|
| **Render** | render.com — free tier, similar to Railway |
| **Fly.io** | fly.io — generous free tier |
| **Cyclic** | cyclic.sh — very easy GitHub deploy |
| **Glitch** | glitch.com — easiest, but sleeps after inactivity |

All work the same way — just set `SUPABASE_URL` and `SUPABASE_ANON_KEY` as environment variables.

---

## 📊 Features

| Tab | What it does |
|---|---|
| Dashboard | Live net balance + per-member income/expense/balance cards |
| Add Entry | Income or expense with category, date, amount, note |
| History | Full transaction list with filters by member & type |
| Members | Add/remove people with live balance shown |
| More | Export CSV, JSON backup/restore, clear all data |

---

## 🔒 Security Note

This app uses Supabase's **anon key** with open RLS policies — meaning anyone with the URL can read and write data. This is fine for a trusted group (family, flat, team). If you need access control, add Supabase Auth.
