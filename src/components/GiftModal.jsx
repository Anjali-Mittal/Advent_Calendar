import { useEffect, useRef, useState } from 'react';
import { prettyType } from '../lib/time';
import { soundEngine } from '../lib/sound';
import { VoicePlayer } from './VoicePlayer';
import { SongCollage } from './SongCollage';
import { ScratchCard, OpenWhen, ReasonsJar, LoveQuiz, VideoFrame } from './ExtraGifts';
import { TypewriterText } from './TypewriterText';
import { ReplyBox } from './ReplyBox';

function FlipCardView({ images }) {
  const [flipped, setFlipped] = useState(false);

  return (
    <>
      <div
        className={`flip-card ${flipped ? 'is-flipped' : ''}`}
        role="button"
        tabIndex={0}
        aria-label="Flip the drawing over to read the letter"
        onClick={() => setFlipped(f => !f)}
        onKeyDown={e => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            setFlipped(f => !f);
          }
        }}
      >
        <div className="flip-inner">
          <div className="flip-face flip-front">
            <img src={images[0]} alt="A pencil drawing of us sitting together" />
            <span className="flip-label">A little sketch of us</span>
          </div>
          <div className="flip-face flip-back">
            <img src={images[1]} alt="A handwritten love letter" />
            <span className="flip-label">A letter for you</span>
          </div>
        </div>
      </div>
      <p className="flip-hint">Tap the drawing to flip it over and read your letter.</p>
    </>
  );
}

function TicketStackView({ tickets }) {
  const [current, setCurrent] = useState(0);
  const [flyingIdx, setFlyingIdx] = useState(null);

  const handleTap = () => {
    if (flyingIdx !== null || current >= tickets.length) return;
    setFlyingIdx(current);
    setTimeout(() => {
      setCurrent(c => c + 1);
      setFlyingIdx(null);
    }, 760);
  };

  return (
    <>
      <div className="ticket-stack" onClick={handleTap}>
        {tickets.map((src, i) => {
          const depth = i - current;
          const isFlying = flyingIdx === i;
          const status = isFlying ? 'fly-away' : depth < 0 ? 'gone' : depth === 0 ? 'front' : 'behind';
          const style = depth < 0
            ? undefined
            : {
              zIndex: 5 - depth,
              transform: `translate(${depth * 5}px, ${depth * 8}px) rotate(${depth % 2 ? 3 : -2}deg) scale(${1 - depth * 0.035})`,
            };

          return (
            <button
              key={i}
              type="button"
              className={`ticket-card ${status}`}
              style={style}
              aria-label={`Ticket ${i + 1} of ${tickets.length}`}
            >
              <img src={src} alt={`Ticket ${i + 1}`} />
            </button>
          );
        })}
      </div>
      <p className="ticket-hint">
        {current >= tickets.length
          ? 'That’s all three tickets.'
          : `Ticket ${current + 1} of ${tickets.length} · tap to read the next one`}
      </p>
      {current >= tickets.length && (
        <button type="button" className="ticket-replay" onClick={() => setCurrent(0)}>
          Read them again
        </button>
      )}
    </>
  );
}

export function GiftModal({
  day,
  gift,
  replies,
  redeemedAt,
  isPreviewOnly = false,
  onClose,
  onSubmitReply,
  onRedeemCoupon,
  reduceMotion,
}) {
  const dialogRef = useRef(null);
  const [redeeming, setRedeeming] = useState(false);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (dlg && !dlg.open) dlg.showModal();
    return () => {
      soundEngine.resetDuck();
    };
  }, [day]);

  const hasTickets = gift.type === 'tickets' && Array.isArray(gift.tickets) && gift.tickets.length > 0;
  const hasFlip = gift.type === 'flip' && Array.isArray(gift.images) && gift.images.length > 1;
  const isCoupon = gift.type === 'coupon';
  const isCustom = ['scratch', 'openwhen', 'jar', 'quiz'].includes(gift.type);
  const hasNote = Boolean((gift.text || '').trim() || (gift.sign || '').trim());

  const handleRedeem = async () => {
    if (redeemedAt || redeeming || isPreviewOnly) return;
    setRedeeming(true);
    try {
      await onRedeemCoupon(day);
    } finally {
      setRedeeming(false);
    }
  };

  return (
    <dialog
      ref={dialogRef}
      id="doorDialog"
      onClose={() => {
        soundEngine.resetDuck();
        onClose();
      }}
      onClick={e => {
        if (e.target === dialogRef.current) dialogRef.current.close();
      }}
    >
      <div className="modal">
        <button className="close" type="button" aria-label="Close" onClick={() => dialogRef.current?.close()}>
          ×
        </button>
        <div className="modal-date">December {day} · {prettyType(gift.type)}</div>
        <h2>{gift.title}</h2>

        {hasTickets && <TicketStackView tickets={gift.tickets} />}
        {hasFlip && <FlipCardView images={gift.images} />}

        {isCustom && (
          <>
            {gift.type === 'scratch' && <ScratchCard text={gift.text} image={gift.image} />}
            {gift.type === 'openwhen' && <OpenWhen items={gift.tickets} />}
            {gift.type === 'jar' && <ReasonsJar items={gift.tickets} />}
            {gift.type === 'quiz' && <LoveQuiz items={gift.tickets} result={gift.text} />}
            {gift.link?.url && (
              <a className="gift-link" href={gift.link.url} target="_blank" rel="noopener noreferrer">
                {gift.link.label || 'Open'}
              </a>
            )}
          </>
        )}

        {!hasTickets && !hasFlip && !isCustom && (
          <>
            {gift.image && gift.type !== 'song' && (
              gift.type === 'photo' ? (
                <div className="polaroid">
                  <img className="photo" src={gift.image} alt="Your memory" />
                  {gift.text && <div className="caption">{gift.text}</div>}
                  {gift.sign && <div className="signed">— {gift.sign}</div>}
                </div>
              ) : (
                <img className="photo" src={gift.image} alt="Your picture" />
              )
            )}

            {gift.video && gift.type === 'video' && <VideoFrame src={gift.video} />}
            {gift.video && gift.type !== 'video' && (
              <video
                className="gift-media"
                src={gift.video}
                controls
                playsInline
                preload="metadata"
                onPlay={() => soundEngine.duck(true)}
                onPause={() => soundEngine.duck(false)}
                onEnded={() => soundEngine.duck(false)}
              />
            )}

            {gift.type === 'song'
              ? <SongCollage src={gift.audio} text={gift.text} sign={gift.sign} images={gift.images?.length ? gift.images : (gift.image ? [gift.image] : [])} />
              : gift.audio && <VoicePlayer src={gift.audio} />}

            {gift.type === 'photo' && !gift.image ? (
              <TypewriterText
                text={`A little memory will live here.\n\n${gift.text || ''}`}
                reduceMotion={reduceMotion}
              />
            ) : !(gift.type === 'photo' && gift.image) && gift.type !== 'song' && (hasNote || isCoupon) ? (
              <TypewriterText
                className={isCoupon ? 'coupon' : 'note-paper'}
                prefix={isCoupon ? <b>ADMIT ONE</b> : null}
                text={gift.text || ''}
                sign={gift.sign || ''}
                reduceMotion={reduceMotion}
              />
            ) : null}

            {isCoupon && (
              <div className="coupon-redeem-wrap">
                {redeemedAt ? (
                  <div className="redeemed-stamp">
                    REDEEMED · {new Date(redeemedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                  </div>
                ) : (
                  <button
                    type="button"
                    className="redeem-btn"
                    disabled={redeeming || isPreviewOnly}
                    onClick={handleRedeem}
                  >
                    {redeeming ? 'Stamping...' : 'Redeem this promise'}
                  </button>
                )}
              </div>
            )}

            {gift.link?.url && (
              <a className="gift-link" href={gift.link.url} target="_blank" rel="noopener noreferrer">
                {gift.link.label || 'Open'}
              </a>
            )}
          </>
        )}

        {!isPreviewOnly && (
          <ReplyBox day={day} replies={replies} onSubmitReply={onSubmitReply} />
        )}
      </div>
    </dialog>
  );
}
