import { useEffect, useMemo, useState } from 'react';
import { BDAY, YEAR } from '../data/defaultGifts';
import { getDayKey, getUnlockDate, getNow, getPreviewDay } from '../lib/time';
import { soundEngine } from '../lib/sound';
import { SnowCanvas } from './SnowCanvas';
import { Bokeh } from './Bokeh';
import { Garland } from './Garland';
import { CozyScene } from './CozyScene';
import { Wreath } from './Wreath';
import { DoorBox } from './DoorBox';
import { GiftModal } from './GiftModal';
import { Day21Takeover } from './Day21Takeover';
import { JarTab, isJar } from './JarTab';
import { FOR_ME_HASH, FOR_ME_IN_NAV } from '../lib/forMe';
import { SceneTakeover } from './SceneTakeover';
import { BgAudio } from './BgAudio';
import { GamesTab } from './GamesTab';
import { GoodnightTab } from './GoodnightTab';
import { FULLSCREEN_TYPES, prefetchScenes } from './scenes';
import { ScrapbookModal } from './ScrapbookModal';

export function CalendarView({
  gifts,
  openedSet,
  redeemedMap,
  repliesByDay: allReplies,
  onMarkOpened,
  onSubmitReply,
  onRedeemCoupon,
  onRefreshReplies,
  closed = false,
}) {
  const previewDay = useMemo(() => getPreviewDay(), []);
  const reduceMotion = useMemo(
    () => window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    []
  );

  const [now, setNow] = useState(() => getNow(previewDay));
  const [activeDay, setActiveDay] = useState(null);
  const [showScrapbook, setShowScrapbook] = useState(false);
  const [tab, setTab] = useState(() => {
    const t = ({ [FOR_ME_HASH]: 'jar', ...(FOR_ME_IN_NAV ? { '#for-me': 'jar' } : {}), '#games': 'games', '#goodnight': 'night' })[window.location.hash] || (window.location.pathname.replace(/\/+$/, '') === `/${FOR_ME_HASH.slice(1)}` ? 'jar' : 'calendar');
    return closed && t === 'jar' ? 'calendar' : t;
  });
  // Jar notes live with the replies; keep them out of the door replies.
  const jarNotes = useMemo(
    () => Object.values(allReplies).flat().filter(isJar)
      .sort((a, b) => new Date(a.created_at) - new Date(b.created_at)),
    [allReplies]
  );
  const repliesByDay = useMemo(
    () => Object.fromEntries(Object.entries(allReplies).map(([d, list]) => [d, list.filter(r => !isJar(r) && !r.reaction?.startsWith('cap27'))])),
    [allReplies]
  );
  const capNotes = useMemo(() => Object.values(allReplies).flat().filter(r => r.reaction?.startsWith('cap27')), [allReplies]);
  const jarDoneToday = jarNotes.some(n => new Date(n.created_at).toDateString() === new Date().toDateString());
  const openTab = next => {
    setTab(next);
    window.history.replaceState({}, '', `${window.location.pathname}${window.location.search}${{ jar: FOR_ME_IN_NAV ? '#for-me' : FOR_ME_HASH, games: '#games', night: '#goodnight' }[next] || ''}`);
  };
  const dropNote = (text, tag) => onSubmitReply(Math.min(24, Math.max(1, new Date().getDate())), text, tag);
  const [musicOn, setMusicOn] = useState(false);
  const [toast, setToast] = useState('');

  useEffect(() => { prefetchScenes(); }, []);

  useEffect(() => {
    const id = setInterval(() => {
      setNow(getNow(previewDay));
    }, 15000);
    return () => clearInterval(id);
  }, [previewDay]);

  useEffect(() => {
    const current = getNow(previewDay);
    const urgent = [];
    const later = [];
    for (let n = 1; n <= 24; n++) {
      const g = gifts[n];
      if (!g) continue;
      const imgs = [g.image, ...(g.images || []), ...(g.tickets || [])].filter(Boolean);
      const bucket = current >= getUnlockDate(n, g) ? urgent : later;
      bucket.push(...imgs);
    }
    const queue = [...new Set([...urgent, ...later])];
    let idx = 0;
    const loadNext = () => {
      if (idx >= queue.length) return;
      const img = new Image();
      img.onload = img.onerror = loadNext;
      img.src = queue[idx++];
    };
    const timer = setTimeout(() => {
      const concurrency = Math.min(3, queue.length);
      for (let i = 0; i < concurrency; i++) loadNext();
    }, 150);
    return () => clearTimeout(timer);
  }, [gifts, previewDay]);

  const showToast = msg => {
    setToast(msg);
    setTimeout(() => setToast(prev => (prev === msg ? '' : prev)), 2600);
  };

  const todayKey = getDayKey(now);
  const todayDayNum = now.getFullYear() === YEAR && now.getMonth() === 11 && now.getDate() >= 1 && now.getDate() <= 24
    ? now.getDate()
    : null;

  const handleOpenDoor = day => {
    soundEngine.playOpenChime();
    setActiveDay(day);
    if (!openedSet.has(day)) {
      onMarkOpened(day);
    }
  };

  const handlePeekLocked = (day, countdown) => {
    soundEngine.playPeekKnock();
    showToast(`No peeking! Day ${day} ${countdown.replace('Opens', 'opens')}`);
  };

  const toggleMusic = () => {
    const next = !musicOn;
    setMusicOn(next);
    soundEngine.setEnabled(next);
  };

  const jumpToToday = () => {
    if (!todayDayNum) return;
    const el = document.getElementById(`door-${todayDayNum}`);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'center' });
      setTimeout(() => el.click(), 320);
    } else {
      handleOpenDoor(todayDayNum);
    }
  };

  const openedCount = openedSet.size;
  const activeGift = activeDay ? gifts[activeDay] : null;

  return (
    <>
      <Bokeh reduceMotion={reduceMotion} />
      <SnowCanvas reduceMotion={reduceMotion} />

      <div className="page-shell">
        <div className="trim" aria-hidden="true" />
        <Garland />

        <header>
          <Wreath />
          <div className="eyebrow">A little December tradition · {YEAR}</div>
          <div className="banner-wrap">
            <div className="banner">
              <h1>Countdown to my cutu’s fav holiday</h1>
            </div>
          </div>
          <p className="subtitle">{closed ? 'The countdown has ended' : 'Open one little surprise each day · Dec 1 – Dec 24'}</p>

          {!closed && todayDayNum && !openedSet.has(todayDayNum) && (
            <button type="button" className="today-hero" onClick={jumpToToday}>
              <span className="th-medal" aria-hidden="true">
                <span className="th-rays" />
                <b>{todayDayNum}</b>
              </span>
              <span className="th-text">
                <small>Today’s gift is ready</small>
                <strong>Open day {todayDayNum}</strong>
              </span>
            </button>
          )}

          {!closed && <div className="progress-wrap">
            <div
              className="lights"
              role="progressbar"
              aria-label="Gifts opened"
              aria-valuemin={0}
              aria-valuemax={24}
              aria-valuenow={openedCount}
            >
              {Array.from({ length: 24 }, (_, i) => (
                <i key={i} className={i < openedCount ? 'lit' : ''} />
              ))}
            </div>
            <div className="progress-label">
              <span>{openedCount} little moment{openedCount === 1 ? '' : 's'} opened</span>
              <span>of 24</span>
            </div>
          </div>}

          <div className="header-controls">
            <button
              type="button"
              className="music-toggle"
              aria-pressed={musicOn}
              aria-label="Toggle background music and sound"
              onClick={toggleMusic}
            >
              {musicOn ? 'Music on' : 'Music off'}
            </button>
            {!closed && <button
              type="button"
              className="scrapbook-pill"
              onClick={() => setShowScrapbook(true)}
            >
              Memories ({openedCount})
            </button>}
          </div>
        </header>

        <nav className="page-tabs" aria-label="Pages">
          <button type="button" aria-pressed={tab === 'calendar'} onClick={() => openTab('calendar')}>Calendar</button>
          <button type="button" aria-pressed={tab === 'games'} onClick={() => openTab('games')}>Games</button>
          <button type="button" aria-pressed={tab === 'night'} onClick={() => openTab('night')}>Goodnight</button>
          {FOR_ME_IN_NAV && !closed && (
            <button type="button" aria-pressed={tab === 'jar'} onClick={() => openTab('jar')}>
              For me{!jarDoneToday && <i aria-label="nothing added today" />}
            </button>
          )}
        </nav>

        <main>
          {tab === 'games' && <GamesTab gifts={gifts} now={now} onWish={(wishText) => dropNote(wishText, "jar")} />}
          {tab === 'night' && <GoodnightTab notes={jarNotes} gifts={gifts} now={now} onVoice={url => dropNote(url, 'jar:voice:tuck')} onRefresh={onRefreshReplies} />}
          {closed && tab === 'calendar' && (
            <div className="card-wrap">
              <div className="grid-card" style={{ textAlign: 'center', padding: '44px 26px' }}>
                <div className="card-rule"><i /></div>
                <h2 className="card-title">This calendar is closed</h2>
                <p className="card-sub">You can’t open it anymore</p>
                <p style={{ margin: '18px auto 0', maxWidth: 340, lineHeight: 1.6, fontStyle: 'italic' }}>Twenty-four little surprises were waiting here, one for every day of December. The days have passed, and the doors are shut now.</p>
              </div>
            </div>
          )}
          <div className="card-wrap" hidden={closed || tab === 'games' || tab === 'night'}>
          <div className="grid-card">
          <div className="card-rule"><i /></div>
          <h2 className="card-title">Twenty-Four Little Surprises</h2>
          <p className="card-sub">Postmarked December</p>
          <section className="grid" aria-label="Advent calendar doors">
            {Array.from({ length: 24 }, (_, idx) => {
              const day = idx + 1;
              const gift = gifts[day];
              const unlockDate = getUnlockDate(day, gift);
              const isOpen = now >= unlockDate;
              const isToday = getDayKey(unlockDate) === todayKey;
              const msLeft = unlockDate.getTime() - now.getTime();
              const replies = repliesByDay[day] || [];

              return (
                <DoorBox
                  key={day}
                  day={day}
                  gift={gift}
                  isOpen={isOpen}
                  isToday={isToday}
                  wasOpened={openedSet.has(day)}
                  msLeft={msLeft}
                  replyCount={replies.length}
                  isRedeemed={Boolean(redeemedMap[day])}
                  onOpen={handleOpenDoor}
                  onPeekLocked={handlePeekLocked}
                  reduceMotion={reduceMotion}
                />
              );
            })}
          </section>
          <div className="card-rule"><i /></div>
          </div>
          </div>

          <p className="footer">
            Made with love, just for you. Come back tomorrow for another little surprise.
          </p>
        </main>
        <CozyScene />
      </div>

      {activeGift?.bgAudio && <BgAudio key={activeDay} src={activeGift.bgAudio} />}
      {activeGift && FULLSCREEN_TYPES.includes(activeGift.type) ? (
        <SceneTakeover
          day={activeDay}
          gift={activeGift}
          onClose={() => setActiveDay(null)}
          voice={[...jarNotes].filter(n => n.reaction === 'jar:voice:tuck').sort((a, b) => new Date(a.created_at) - new Date(b.created_at)).pop()?.message}
          onVoice={url => dropNote(url, 'jar:voice:tuck')}
          onWish={wishText => dropNote(wishText, 'jar')}
          onDrop={dropNote}
          capNotes={capNotes}
        />
      ) : activeGift && (activeDay === BDAY || activeGift.type === 'birthday' ? (
        <Day21Takeover
          day={activeDay}
          gift={activeGift}
          replies={repliesByDay[activeDay] || []}
          onClose={() => setActiveDay(null)}
          onSubmitReply={onSubmitReply}
          reduceMotion={reduceMotion}
        />
      ) : (
        <GiftModal
          day={activeDay}
          gift={activeGift}
          replies={repliesByDay[activeDay] || []}
          redeemedAt={redeemedMap[activeDay]}
          onClose={() => setActiveDay(null)}
          onSubmitReply={onSubmitReply}
          onRedeemCoupon={onRedeemCoupon}
          reduceMotion={reduceMotion}
        />
      ))}

      {tab === 'jar' && (
        <JarTab notes={jarNotes} onDrop={dropNote} onRefresh={onRefreshReplies} onClose={() => openTab('calendar')} />
      )}

      {showScrapbook && (
        <ScrapbookModal
          gifts={gifts}
          openedSet={openedSet}
          repliesByDay={repliesByDay}
          redeemedMap={redeemedMap}
          onOpenDay={day => handleOpenDoor(day)}
          onClose={() => setShowScrapbook(false)}
        />
      )}

      <div className={`toast ${toast ? 'show' : ''}`} role="status" aria-live="polite">
        {toast}
      </div>
    </>
  );
}
