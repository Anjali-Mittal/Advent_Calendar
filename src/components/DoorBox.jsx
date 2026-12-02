import { useState } from 'react';
import { BDAY } from '../data/defaultGifts';
import { formatCountdown } from '../lib/time';

function MiniPreview({ gift }) {
  const thumb = gift.image
    || (Array.isArray(gift.images) && gift.images[0])
    || (Array.isArray(gift.tickets) && gift.tickets[0])
    || '';

  if (thumb) {
    const badge = gift.type === 'tickets' ? '3x' : gift.type === 'flip' ? 'Flip' : 'Photo';
    return (
      <div className="mini-preview has-img">
        <img src={thumb} alt="" loading="lazy" />
        <span className="mini-preview-badge">{badge}</span>
      </div>
    );
  }

  return (
    <div className="mini-preview">
      <span className="mini-title">{gift.title}</span>
      {gift.text && <span className="mini-snippet">{gift.text}</span>}
    </div>
  );
}

export function DoorBox({
  day,
  gift,
  isOpen,
  isToday,
  wasOpened,
  msLeft,
  replyCount,
  isRedeemed,
  onOpen,
  onPeekLocked,
  reduceMotion,
}) {
  const [opening, setOpening] = useState(false);
  const [peeking, setPeeking] = useState(false);

  const isBday = day === BDAY;
  const isFinale = day === 24;
  const countdown = isOpen ? '' : formatCountdown(msLeft);

  const stateText = !isOpen
    ? countdown
    : wasOpened
      ? (gift?.title || (isRedeemed ? 'Redeemed' : 'Opened'))
      : isToday
        ? 'Today!'
        : isBday
          ? 'Birthday'
          : isFinale
            ? 'Christmas Eve'
            : '';

  const handleClick = () => {
    if (!isOpen) {
      setPeeking(false);
      requestAnimationFrame(() => setPeeking(true));
      setTimeout(() => setPeeking(false), 620);
      onPeekLocked(day, countdown);
      return;
    }
    if (opening) return;
    setOpening(true);
    setTimeout(() => {
      onOpen(day, gift);
      setOpening(false);
    }, reduceMotion ? 40 : 880);
  };

  const classes = [
    'door',
    isToday ? 'today' : '',
    wasOpened ? 'opened' : '',
    isOpen ? 'unlocked' : 'locked',
    isBday ? 'bday' : '',
    isFinale ? 'finale' : '',
    opening ? 'opening' : '',
    peeking ? 'peeking' : '',
  ].filter(Boolean).join(' ');

  return (
    <button
      id={`door-${day}`}
      type="button"
      className={classes}
      aria-disabled={!isOpen || undefined}
      aria-label={isOpen ? `Open day ${day}: ${gift.title || ''}` : `Day ${day}, ${countdown}`}
      onClick={handleClick}
    >
      <span className="stamp">
        <span className="stamp-shadow" aria-hidden="true">
          <span className="stamp-paper" />
        </span>
        <span className="stamp-field">
          <span className="bx">
            <span className="box-glow" aria-hidden="true" />
            <span className="box-body">
              <i className="rv" aria-hidden="true" />
              <i className="rh" aria-hidden="true" />
              {wasOpened && <MiniPreview gift={gift} />}
            </span>
            <span className="lid" aria-hidden="true">
              <i className="lid-rib" />
              <span className="bow">
                <i className="bow-loop bow-l" />
                <i className="bow-loop bow-r" />
                <i className="bow-knot" />
                <i className="bow-tail tail-l" />
                <i className="bow-tail tail-r" />
              </span>
            </span>
            {!isOpen && <span className="snowcap" aria-hidden="true" />}
          </span>
        </span>
        <span className="tag">{day}</span>
        {wasOpened && <span className="postmark" aria-hidden="true">Opened</span>}
        {replyCount > 0 && (
          <span className="door-reply-pill" title={`${replyCount} reply`}>
            {replyCount}
          </span>
        )}
      </span>
      <span className="day-state">{stateText}</span>
    </button>
  );
}
