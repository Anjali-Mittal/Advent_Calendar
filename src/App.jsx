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

const SITE_CLOSED = import.meta.env.VITE_SITE_CLOSED === '1';
const RAW_CAL_PATH = (import.meta.env.VITE_CALENDAR_PATH || '/our-24-days-w7q2m9k4x').trim();
const CAL_PATH = RAW_CAL_PATH.startsWith('/') ? RAW_CAL_PATH : `/${RAW_CAL_PATH}`;
const trimPath = () => window.location.pathname.replace(/\/+$/, '') || '/';
const isOnCalendarRoute = () => trimPath() === CAL_PATH.replace(/\/+$/, '');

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

  useEffect(() => {
    loadAll();
  }, [loadAll]);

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

  return (
    <CalendarView
      closed={SITE_CLOSED && !onCal}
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
