# 24 little things I love about us

React + Vite advent calendar with a secret Admin Studio and Supabase backend for uploading photos/voice notes and saving his replies.

## Look
Cozy winter night: starry sky, moon, pine garland with warm lights, falling snow, plaid and patterned gift boxes, snowy village footer.

## Features
- **Gift-box animations**: 3D lid lifts, bow & ribbon untie, warm golden light spills out.
- **Locked doors**: Live countdown (`Opens in 14h 20m`) + gentle peek-shake when tapped early.
- **Today's gift**: Stronger heartbeat pulse + one-tap quick-jump banner at the top.
- **Opened doors**: Mini photo/message previews + `"Our December so far"` keepsake scrapbook.
- **Per-day reveals**: Polaroids with handwritten captions, custom waveform voice-note player, character-by-character handwritten letter typing, flip card, ticket stack, redeemable coupons, and a **"Reply to this gift"** box with reactions.
- **Day 21 full-screen takeover**: Velvet curtains part open, balloons rise, interactive candle blow-out, then confetti + birthday letter.
- **Day 24 Christmas Eve finale**: Frosted silver/pine gift box.
- **Background music toggle**: Off by default, built-in music-box lullaby (or set `BG_MUSIC` in `src/data/defaultGifts.js`).
- **Secret Admin Studio**: Add/edit all 24 days, drag & drop photos/audio/video, record voice notes right in the browser, preview any day, and read his replies & redeemed coupons.

## 5-Minute Backend Setup (Supabase + Vercel)
1. Create a free project at [supabase.com](https://supabase.com).
2. In Supabase **SQL Editor**, paste and run [`supabase/schema.sql`](supabase/schema.sql).
3. Copy `.env.example` to `.env.local` and fill in your Supabase URL, anon key, and secret admin path:
   ```
   VITE_SUPABASE_URL=https://xxxx.supabase.co
   VITE_SUPABASE_ANON_KEY=eyJ...
   VITE_ADMIN_PATH=/vault-8x3k9m2p7q4r
   ```
4. Run locally:
   ```bash
   npm install
   npm run dev
   ```
5. Visit `http://localhost:5173/vault-8x3k9m2p7q4r`, open **Backend Setup**, and click **Seed 24 default gifts into Supabase**.

## Deploy on Vercel
1. Push this repo to GitHub.
2. Import into Vercel -> add the same 3 environment variables (`VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_ADMIN_PATH`) in **Project Settings -> Environment Variables**.
3. Deploy. Bookmark `https://your-site.vercel.app/vault-8x3k9m2p7q4r` privately for yourself!

## Testing helpers
- `?preview=21` pretends today is Dec 21 so you can test unlocked doors and the birthday takeover.
- `?reset=1` clears local opened state on that device.
