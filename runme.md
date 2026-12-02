# Run & Deploy Guide (`runme.md`)

Step-by-step instructions to run locally, connect Supabase (for adding gifts & saving his replies), and deploy on Vercel.

---

## 1. Run Locally (Instant Preview — No Backend Needed)

The site already includes all 24 starter gifts in `src/data/defaultGifts.js` and falls back to browser `localStorage` until Supabase is connected.

```bash
npm install
npm run dev
```

Open the URL printed in the terminal (usually `http://localhost:5173`):
- **Calendar:** `http://localhost:5173/`
- **Secret Admin Studio:** `http://localhost:5173/vault-8x3k9m2p7q4r`
- **Preview Day 21 (birthday takeover + all doors unlocked):** `http://localhost:5173/?preview=21`
- **Reset opened/redeemed state on this device:** `http://localhost:5173/?reset=1`

---

## 2. Connect Supabase (So Gifts & His Replies Sync Across Devices)

1. Go to [supabase.com](https://supabase.com) and create a free project.
2. In your Supabase dashboard, open **SQL Editor** → **New Query**.
3. Copy the entire contents of [`supabase/schema.sql`](supabase/schema.sql) and click **Run**.
   - This creates the `gifts`, `replies`, and `gift_states` tables and the public `gift-media` storage bucket for photos, voice notes, and videos.
4. In Supabase, go to **Project Settings** → **Data API** (or **API**) and copy:
   - **Project URL** (`https://xxxx.supabase.co`)
   - **anon / public key**
5. Create a `.env.local` file in the project root (copying `.env.example`):
   ```env
   VITE_SUPABASE_URL=https://your-project-id.supabase.co
   VITE_SUPABASE_ANON_KEY=your-supabase-anon-key
   VITE_ADMIN_PATH=/vault-8x3k9m2p7q4r
   ```
   *(Feel free to change `VITE_ADMIN_PATH` to any secret path you want — no login screen is shown, so keep this URL private.)*
6. Restart `npm run dev` so Vite picks up `.env.local`.
7. Visit `http://localhost:5173/vault-8x3k9m2p7q4r` (or your custom `VITE_ADMIN_PATH`), open the **Backend Setup** tab, and click **Seed 24 default gifts into Supabase**.

---

## 3. Using Your Secret Admin Studio

Open `/vault-8x3k9m2p7q4r` (on desktop or phone):
- **Gifts (24):** Pick any day 1–24, change its style (`letter`, `photo`, `coupon`, `song`, `postcard`, `flip`, `tickets`, `birthday`), edit the title/message/sign-off, drag-and-drop photos/videos/audio, or record a voice note directly in the browser. Click **Preview** to test the reveal, then **Save Day X**.
- **His Replies:** View every reply note, emoji reaction, and redeemed coupon date in one place.

---

## 4. Deploy to Vercel

1. Push this folder to a GitHub repository (`.env.local` is ignored by `.gitignore`).
2. Go to [vercel.com](https://vercel.com) → **Add New** → **Project** → import your GitHub repo.
3. Under **Environment Variables**, add the same 3 variables:
   - `VITE_SUPABASE_URL`
   - `VITE_SUPABASE_ANON_KEY`
   - `VITE_ADMIN_PATH`
4. Click **Deploy**.
   - `vercel.json` is already configured so refreshing directly on your secret admin URL works without a 404.
   - Share `https://your-site.vercel.app/` with him, and keep `https://your-site.vercel.app/vault-8x3k9m2p7q4r` bookmarked privately for yourself.

---

## 5. Production Build Check

To verify the production bundle locally before pushing:

```bash
npm run build
npm run preview
```
