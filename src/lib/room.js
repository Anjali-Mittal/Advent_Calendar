import { supabase } from './supabase';

// A live line between two phones. Uses Supabase Realtime; two browser tabs in local dev.
export function openRoom(name, onMessage, onError) {
  if (!supabase) {
    const bc = new BroadcastChannel(name);
    bc.onmessage = (e) => onMessage(e.data);
    return { send: (m) => bc.postMessage(m), close: () => bc.close() };
  }
  let joined = false;
  const channel = supabase.channel(name, { config: { broadcast: { self: false } } });
  channel.on('broadcast', { event: 'm' }, ({ payload }) => onMessage(payload)).subscribe((status) => {
    joined = status === 'SUBSCRIBED';
    if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') onError?.();
  });
  return {
    send: (m) => { if (joined) channel.send({ type: 'broadcast', event: 'm', payload: m }); },
    close: () => { supabase.removeChannel(channel); },
  };
}
