import { toWebImage } from './heic';
import { createClient } from '@supabase/supabase-js';
import { buildInitialGiftsMap, normalizeGift } from '../data/defaultGifts';

const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || '').trim();
const SUPABASE_ANON_KEY = (import.meta.env.VITE_SUPABASE_ANON_KEY || '').trim();

export const isSupabaseConfigured = Boolean(SUPABASE_URL && SUPABASE_ANON_KEY);

export const supabase = isSupabaseConfigured
  ? createClient(SUPABASE_URL, SUPABASE_ANON_KEY, { realtime: { params: { eventsPerSecond: 60 } } })
  : null;

const LOCAL_GIFTS_KEY = 'us-calendar-2026-gifts-local';
const LOCAL_OPENED_KEY = 'us-calendar-2026-opened';
const LOCAL_REDEEMED_KEY = 'us-calendar-2026-redeemed';
const LOCAL_REPLIES_KEY = 'us-calendar-2026-replies-local';

function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, val) {
  try {
    localStorage.setItem(key, JSON.stringify(val));
  } catch {}
}

export async function fetchAllCalendarData(resetLocal = false) {
  if (resetLocal) {
    try {
      localStorage.removeItem(LOCAL_OPENED_KEY);
      localStorage.removeItem(LOCAL_REDEEMED_KEY);
    } catch {}
  }

  const gifts = buildInitialGiftsMap();
  const localOverrides = readJson(LOCAL_GIFTS_KEY, {});
  for (const [dayStr, g] of Object.entries(localOverrides)) {
    const day = Number(dayStr);
    if (day >= 1 && day <= 24) gifts[day] = normalizeGift(day, g);
  }

  let openedSet = new Set(readJson(LOCAL_OPENED_KEY, []));
  let redeemedMap = readJson(LOCAL_REDEEMED_KEY, {});
  let repliesByDay = readJson(LOCAL_REPLIES_KEY, {});

  if (!supabase) {
    return { gifts, openedSet, redeemedMap, repliesByDay, source: 'local' };
  }

  try {
    const [giftsRes, repliesRes, statesRes] = await Promise.all([
      supabase.from('gifts').select('*').order('day'),
      supabase.from('replies').select('*').order('created_at', { ascending: true }),
      supabase.from('gift_states').select('*'),
    ]);

    if (!giftsRes.error && Array.isArray(giftsRes.data)) {
      for (const row of giftsRes.data) {
        gifts[row.day] = normalizeGift(row.day, row);
      }
    }

    if (!repliesRes.error && Array.isArray(repliesRes.data)) {
      repliesByDay = {};
      for (const r of repliesRes.data) {
        if (!repliesByDay[r.day]) repliesByDay[r.day] = [];
        repliesByDay[r.day].push(r);
      }
    }

    if (!statesRes.error && Array.isArray(statesRes.data) && !resetLocal) {
      for (const st of statesRes.data) {
        if (st.opened_at) openedSet.add(st.day);
        if (st.redeemed_at) redeemedMap[st.day] = st.redeemed_at;
      }
      writeJson(LOCAL_OPENED_KEY, [...openedSet]);
      writeJson(LOCAL_REDEEMED_KEY, redeemedMap);
    }

    return { gifts, openedSet, redeemedMap, repliesByDay, source: 'supabase' };
  } catch {
    return { gifts, openedSet, redeemedMap, repliesByDay, source: 'local' };
  }
}

export async function fetchReplies() {
  if (!supabase) return readJson(LOCAL_REPLIES_KEY, {});
  const { data, error } = await supabase.from('replies').select('*').order('created_at', { ascending: true });
  if (error) throw error;
  const byDay = {};
  for (const r of data) (byDay[r.day] ||= []).push(r);
  return byDay;
}

export async function saveGift(day, giftData) {
  const clean = normalizeGift(day, giftData);
  const payload = {
    day,
    type: clean.type,
    title: clean.title,
    text: clean.text,
    sign: clean.sign || '',
    image: clean.image || '',
    images: clean.images || [],
    tickets: clean.tickets || [],
    audio: clean.audio || '',
    video: clean.video || '',
    link: (clean.link && clean.link.url) || clean.openAt || (clean.noteTimes || []).some(Boolean) || (clean.mixtape || []).length || clean.bgAudio
      ? {
        ...(clean.link && clean.link.url ? clean.link : {}),
        ...(clean.openAt ? { openAt: clean.openAt } : {}),
        ...((clean.noteTimes || []).some(Boolean) ? { noteTimes: clean.noteTimes } : {}),
        ...((clean.mixtape || []).length ? { mixtape: clean.mixtape } : {}),
        ...(clean.bgAudio ? { bgAudio: clean.bgAudio } : {}),
      }
      : null,
    updated_at: new Date().toISOString(),
  };

  if (supabase) {
    const { error } = await supabase.from('gifts').upsert(payload, { onConflict: 'day' });
    if (error) throw error;
    return clean;
  }

  const local = readJson(LOCAL_GIFTS_KEY, {});
  local[day] = clean;
  writeJson(LOCAL_GIFTS_KEY, local);
  return clean;
}

export async function markDoorOpened(day) {
  const openedSet = new Set(readJson(LOCAL_OPENED_KEY, []));
  openedSet.add(day);
  writeJson(LOCAL_OPENED_KEY, [...openedSet]);

  if (supabase) {
    await supabase.from('gift_states').upsert(
      { day, opened_at: new Date().toISOString() },
      { onConflict: 'day' }
    );
  }
}

export async function redeemCoupon(day) {
  const now = new Date().toISOString();
  const redeemed = readJson(LOCAL_REDEEMED_KEY, {});
  redeemed[day] = now;
  writeJson(LOCAL_REDEEMED_KEY, redeemed);

  if (supabase) {
    const { error } = await supabase.from('gift_states').upsert(
      { day, opened_at: now, redeemed_at: now },
      { onConflict: 'day' }
    );
    if (error) throw error;
  }
  return now;
}

export async function submitReply(day, message, reaction = '') {
  const trimmed = (message || '').trim();
  if (!trimmed && !reaction) throw new Error('Write a note or pick a reaction first.');

  const row = {
    day,
    message: trimmed || reaction,
    reaction,
  };

  if (supabase) {
    const { data, error } = await supabase
      .from('replies')
      .insert(row)
      .select()
      .single();
    if (error) throw error;
    return data;
  }

  const local = readJson(LOCAL_REPLIES_KEY, {});
  const created = {
    id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    ...row,
    created_at: new Date().toISOString(),
  };
  if (!local[day]) local[day] = [];
  local[day].push(created);
  writeJson(LOCAL_REPLIES_KEY, local);
  return created;
}

export async function deleteReply(replyId) {
  if (supabase) {
    const { error } = await supabase.from('replies').delete().eq('id', replyId);
    if (error) throw error;
    return;
  }
  const local = readJson(LOCAL_REPLIES_KEY, {});
  for (const day of Object.keys(local)) {
    local[day] = local[day].filter(r => r.id !== replyId);
  }
  writeJson(LOCAL_REPLIES_KEY, local);
}

export async function uploadGiftMedia(day, rawFile, kind = 'media') {
  if (!rawFile) throw new Error('No file selected.');
  const file = await toWebImage(rawFile);
  if (!supabase) {
    // Local fallback using object/data URL for same-browser testing
    return await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result));
      reader.onerror = () => reject(new Error('Could not read file.'));
      reader.readAsDataURL(file);
    });
  }

  const ext = (file.name.split('.').pop() || 'bin').toLowerCase().replace(/[^a-z0-9]/g, '');
  const path = `day-${String(day).padStart(2, '0')}/${kind}-${Date.now()}.${ext}`;
  const { error } = await supabase.storage
    .from('gift-media')
    .upload(path, file, { cacheControl: '3600', upsert: true });

  if (error) throw error;
  const { data } = supabase.storage.from('gift-media').getPublicUrl(path);
  return data.publicUrl;
}
