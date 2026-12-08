# JALRAKSH AI — Deployment guide (Vercel Hobby + Supabase Free)

Everything below uses **free plans with no credit card**. Screens on supabase.com / vercel.com change
over time; if a label differs slightly, look for the nearest equivalent.

> **Vercel Hobby is for personal, non-commercial use only** (Vercel's terms). If JalRaksh becomes a
> commercial or organisation-run service, Vercel requires a paid plan. Keep that in mind before launch.
> **Supabase Free pauses a project after ~7 days of low activity.** This repo includes a daily
> Vercel Cron job (`/api/health?db=1`) that touches the database to prevent that. It runs on
> *Production* deployments only.

## What you will create

| Account | Why | Cost |
|---|---|---|
| GitHub | hosts the code; Vercel deploys from it | Free |
| Supabase | stores observations, alerts, official FTL boundaries | Free plan |
| Vercel | hosts the site and API at a public URL | Hobby (free) |

## Step 1 — Put the code on a branch (GitHub)

Never commit to `main` directly.

```bash
git checkout -b phase-1-deployment-security
git apply phase-1.patch          # or copy the files from the delivered ZIP
git add -A && git commit -m "Phase 1: Vercel deployment, Supabase storage, admin security"
git push -u origin phase-1-deployment-security
```
Then on GitHub open a **Pull Request** from that branch into `main`. Do not merge yet.

## Step 2 — Create the Supabase project

1. Go to <https://supabase.com> → **Start your project** → sign in (GitHub is easiest).
2. **New project** → Organization: your personal org → Name: `jalraksh-ai` → set a **Database Password**
   (store it in a password manager; the app does not use it) → Region: pick the closest to your users
   (e.g. *South Asia (Mumbai)* if offered) → Plan: **Free** → **Create new project**. Wait ~2 minutes.
3. Left sidebar → **SQL Editor** → **New query**. Open `supabase/schema.sql` from this repo, paste all of it,
   click **Run**. Expect "Success. No rows returned".
4. **New query** again → paste all of `supabase/seed.sql` → **Run**.
5. Left sidebar → **Table Editor**: you should see `observations` (4 rows), `alerts` (5 rows) and
   `lake_boundaries` (0 rows). All seed rows show `needs_citation` — that is intentional.
6. Collect two values from **Project Settings → API** (may appear as *API Keys*):
   - **Project URL** — like `https://abcdefghijkl.supabase.co`
   - the **`service_role` key** (legacy tab) or the newer **Secret key**. This is a *server-only secret*.
     **Never** paste it in chat, commit it, or give it a `VITE_` prefix. Do **not** use the `anon`/publishable key.

## Step 3 — Make your admin token

Create a long random string (≥ 24 characters), e.g. run `openssl rand -base64 36`, or use a password
manager's generator. This is the one shared password for logging evidence, verifying records and
uploading official FTL boundaries. Save it somewhere safe.

## Step 4 — Create the Vercel project

1. Go to <https://vercel.com/signup> → choose **Hobby** → **Continue with GitHub**.
2. **Add New… → Project** → **Import** your JALRAKSH repository (grant GitHub access when asked).
3. Framework Preset should auto-detect **Vite**. Leave Build/Output settings as they are
   (`vercel.json` already defines them).
4. Expand **Environment Variables** and add these three (tick **Production** and **Preview** for each):

   | Name | Value |
   |---|---|
   | `ADMIN_TOKEN` | the token from Step 3 |
   | `SUPABASE_URL` | Project URL from Step 2 |
   | `SUPABASE_SERVICE_ROLE_KEY` | service_role / secret key from Step 2 |

5. Click **Deploy**. Because you pushed the branch in Step 1, Vercel also creates a **Preview URL** for it —
   test there first. (If you add or change env vars later you must **Redeploy** for them to apply.)

## Step 5 — Verify the deployment (Preview URL first)

Replace `YOUR-URL` with the deployment URL.

1. `https://YOUR-URL/api/health` → expect `"ok": true`, `"storage": {"kind":"supabase","writable":true}`, `"adminConfigured": true`.
2. `https://YOUR-URL/api/health?db=1` → expect `"database": "ok"`.
3. Open the site; check Lakes, Satellite, Historical Comparison and Alerts load. Alerts should show amber **Needs citation** badges.
4. Reload a deep link such as `https://YOUR-URL/` after navigating — no 404 (SPA routing).
5. Encroachment page → enter the admin token → **Unlock**. Add a test observation, reload, confirm it persists
   and appears in Supabase **Table Editor → observations**. Delete the test row there afterwards.
6. Without unlocking (private window), confirm the add/verify/upload controls are hidden, and that
   `curl -X POST https://YOUR-URL/api/encroachments -H 'content-type: application/json' -d '{}'` returns **401**.
7. Vercel dashboard → project → **Settings → Cron Jobs**: a daily job for `/api/health?db=1` should be listed.
   (It only runs on Production.)

## Step 6 — Go live

When Step 5 passes on the Preview URL: merge the Pull Request into `main`. Vercel then deploys **Production**
and gives you the public `*.vercel.app` URL.

## Rotating secrets
If the admin token or Supabase key is ever exposed: change it (Supabase → API keys, or just pick a new
`ADMIN_TOKEN`), update the value in Vercel → Settings → Environment Variables, then **Redeploy**.

## Local development
```bash
cp .env.example .env   # optional; without Supabase vars a local JSON file store is used
npm install
npm run dev            # http://localhost:3000
npm run lint && npm test && npm run build
```

## Not yet verified by the author (check during Step 5)
- The actual Vercel build/runtime and the `/api/*` rewrite (code was verified by compiling to plain Node ESM
  and running the handler, not on Vercel itself).
- A live Supabase round-trip (verified only against a local stand-in for its REST API).
- Live satellite catalogs (Planetary Computer / Earth Search / Wayback / OSM): network was unavailable during development.
