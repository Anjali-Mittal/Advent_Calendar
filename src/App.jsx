import { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { buildInitialGiftsMap } from './data/defaultGifts';
import {
  deleteReply,
  fetchAllCalendarData,
  fetchReplies,
  markDoorOpened,
  redeemCoupon,
  submitReply,
} from './lib/supabase';
import { shouldResetOnLoad } from './lib/time';
import { CalendarView } from './components/CalendarView';

const AdminPage = lazy(() =>
  import('./components/AdminPage').then(m => ({ default: m.AdminPage }))
);

const RAW_ADMIN_PATH = (import.meta.env.VITE_ADMIN_PATH || '/vault-8x3k9m2p7q4r').trim();
const ADMIN_PATH = RAW_ADMIN_PATH.startsWith('/') ? RAW_ADMIN_PATH : `/${RAW_ADMIN_PATH}`;

const RAW_CAL_PATH = (import.meta.env.VITE_CALENDAR_PATH || '/our-24-days-w7q2m9k4x').trim();
const CAL_PATH = RAW_CAL_PATH.startsWith('/') ? RAW_CAL_PATH : `/${RAW_CAL_PATH}`;
const trimPath = () => window.location.pathname.replace(/\/+$/, '') || '/';
const isOnCalendarRoute = () => trimPath() === CAL_PATH.replace(/\/+$/, '');

function ClosedPage() {
  return (
    <main style={{ minHeight: '100dvh', display: 'grid', placeItems: 'center', background: 'radial-gradient(ellipse at 50% 30%, #2a1a3e 0%, #120a22 70%)', color: '#f6e8d8', fontFamily: "'Playfair Display', Georgia, serif", textAlign: 'center', padding: 24 }}>
      <h1 style={{ margin: 0, fontWeight: 500, fontStyle: 'italic', fontSize: 'clamp(28px, 7vw, 54px)', letterSpacing: '.5px', opacity: 0.92 }}>It's over now.</h1>
    </main>
  );
}

function isOnAdminRoute() {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  return path === ADMIN_PATH.replace(/\/+$/, '');
}

export function App() {
  const [onAdmin, setOnAdmin] = useState(isOnAdminRoute);
  const [onCal, setOnCal] = useState(isOnCalendarRoute);
  const [gifts, setGifts] = useState(() => buildInitialGiftsMap());
  const [openedSet, setOpenedSet] = useState(() => new Set());
  const [redeemedMap, setRedeemedMap] = useState({});
  const [repliesByDay, setRepliesByDay] = useState({});
  const [dataSource, setDataSource] = useState('local');

  const loadAll = useCallback(async () => {
    const reset = shouldResetOnLoad();
    const res = await fetchAllCalendarData(reset);
    setGifts(res.gifts);
    setOpenedSet(res.openedSet);
    setRedeemedMap(res.redeemedMap);
    setRepliesByDay(res.repliesByDay);
    setDataSource(res.source);
  }, []);

  const showData = onAdmin || onCal;
  useEffect(() => {
    if (showData) loadAll();
  }, [loadAll, showData]);

  useEffect(() => {
    const onPop = () => { setOnAdmin(isOnAdminRoute()); setOnCal(isOnCalendarRoute()); };
    window.addEventListener('popstate', onPop);
    return () => window.removeEventListener('popstate', onPop);
  }, []);

  const navigate = path => {
    window.history.pushState({}, '', path);
    setOnAdmin(isOnAdminRoute());
    setOnCal(isOnCalendarRoute());
    window.scrollTo({ top: 0, behavior: 'instant' });
  };

  const handleMarkOpened = async day => {
    setOpenedSet(prev => {
      const next = new Set(prev);
      next.add(day);
      return next;
    });
    await markDoorOpened(day);
  };

  const handleSubmitReply = async (day, message, reaction) => {
    const saved = await submitReply(day, message, reaction);
    setRepliesByDay(prev => ({
      ...prev,
      [day]: [...(prev[day] || []), saved],
    }));
  };

  const refreshReplies = useCallback(async () => {
    try {
      setRepliesByDay(await fetchReplies());
    } catch {}
  }, []);

  const handleDeleteReply = async replyId => {
    await deleteReply(replyId);
    setRepliesByDay(prev => {
      const next = {};
      for (const [d, list] of Object.entries(prev)) {
        next[d] = list.filter(r => r.id !== replyId);
      }
      return next;
    });
  };

  const handleRedeemCoupon = async day => {
    const timestamp = await redeemCoupon(day);
    setRedeemedMap(prev => ({ ...prev, [day]: timestamp }));
  };

  const handleGiftUpdated = (day, updated) => {
    setGifts(prev => ({ ...prev, [day]: updated }));
  };

  if (onAdmin) {
    return (
      <Suspense fallback={<div className="admin-shell"><p>Loading Gift Studio...</p></div>}>
        <AdminPage
          gifts={gifts}
          repliesByDay={repliesByDay}
          redeemedMap={redeemedMap}
          dataSource={dataSource}
          adminPath={ADMIN_PATH}
          onGiftUpdated={handleGiftUpdated}
          onDeleteReply={handleDeleteReply}
          onGoCalendar={() => navigate(CAL_PATH)}
        />
      </Suspense>
    );
  }

  if (!onCal) return <ClosedPage />;

  return (
    <CalendarView
      gifts={gifts}
      openedSet={openedSet}
      redeemedMap={redeemedMap}
      repliesByDay={repliesByDay}
      onMarkOpened={handleMarkOpened}
      onSubmitReply={handleSubmitReply}
      onRefreshReplies={refreshReplies}
      onRedeemCoupon={handleRedeemCoupon}
    />
  );
}

export default App;
