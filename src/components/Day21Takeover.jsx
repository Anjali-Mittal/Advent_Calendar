import { useEffect, useRef, useState } from 'react';
import { launchConfetti } from '../lib/confetti';
import { soundEngine } from '../lib/sound';
import { prettyType } from '../lib/time';
import { VoicePlayer } from './VoicePlayer';
import { TypewriterText } from './TypewriterText';
import { ReplyBox } from './ReplyBox';

const BALLOON_PALETTE = ['#ff5c6c', '#ffd35c', '#5ed6a0', '#69c8ff', '#ff85c0', '#f7a440'];

export function Day21Takeover({
  day = 21,
  gift,
  replies,
  isPreviewOnly = false,
  onClose,
  onSubmitReply,
  reduceMotion,
}) {
  const dialogRef = useRef(null);
  const stopConfettiRef = useRef(() => {});
  const [curtainOpen, setCurtainOpen] = useState(reduceMotion);
  const [blown, setBlown] = useState(false);
  const [showCard, setShowCard] = useState(false);
  const [balloons, setBalloons] = useState([]);

  const spawnBalloons = (count = 16) => {
    if (reduceMotion) return;
    const batchId = Date.now() + Math.random();
    const next = Array.from({ length: count }, (_, i) => ({
      id: `${batchId}-${i}`,
      left: `${4 + Math.random() * 88}%`,
      color: BALLOON_PALETTE[i % BALLOON_PALETTE.length],
      dur: `${5.8 + Math.random() * 3.4}s`,
      delay: `${(Math.random() * 1.9).toFixed(2)}s`,
      sway: `${(Math.random() > 0.5 ? 1 : -1) * (14 + Math.random() * 24)}px`,
    }));
    setBalloons(prev => [...prev.slice(-24), ...next]);
  };

  useEffect(() => {
    const dlg = dialogRef.current;
    if (dlg && !dlg.open) dlg.showModal();

    const t = setTimeout(() => {
      setCurtainOpen(true);
      spawnBalloons(16);
    }, reduceMotion ? 20 : 240);

    return () => {
      clearTimeout(t);
      stopConfettiRef.current();
      soundEngine.resetDuck();
    };
  }, [reduceMotion]);

  const fireConfetti = () => {
    stopConfettiRef.current();
    stopConfettiRef.current = launchConfetti(dialogRef.current, reduceMotion);
  };

  const revealBirthdayCard = () => {
    setShowCard(true);
    spawnBalloons(10);
    fireConfetti();
  };

  const handleBlowCandles = () => {
    if (blown) return;
    setBlown(true);
    setTimeout(revealBirthdayCard, reduceMotion ? 60 : 850);
  };

  const handleRelight = () => {
    stopConfettiRef.current();
    setBlown(false);
    setShowCard(false);
    spawnBalloons(10);
  };

  return (
    <dialog
      ref={dialogRef}
      id="doorDialog"
      className="bday"
      onClose={() => {
        stopConfettiRef.current();
        soundEngine.resetDuck();
        onClose();
      }}
    >
      <div className="modal">
        <div className={`bday-stage ${curtainOpen ? 'curtain-open' : ''}`}>
          <button
            className="bday-close"
            type="button"
            aria-label="Close"
            onClick={() => dialogRef.current?.close()}
          >
            ×
          </button>
          <div className="curtain-valance" aria-hidden="true" />
          <div className="curtain curtain-left" aria-hidden="true" />
          <div className="curtain curtain-right" aria-hidden="true" />

          <div className="balloons-layer" aria-hidden="true">
            {balloons.map(b => (
              <span
                key={b.id}
                className="balloon"
                style={{
                  left: b.left,
                  '--bcolor': b.color,
                  '--dur': b.dur,
                  '--delay': b.delay,
                  '--sway': b.sway,
                }}
              />
            ))}
          </div>

          {!showCard ? (
            <div className="bday-center">
              <div className="bday-kicker">December {day} · Birthday</div>
              <h2 className="bday-heading">Make a wish!</h2>
              <p className="bday-sub">Tap the candles to blow them out</p>

              <div
                className={`cake-wrap ${blown ? 'blown' : ''}`}
                role="button"
                tabIndex={0}
                aria-label="Birthday cake with lit candles. Tap to blow them out."
                onClick={handleBlowCandles}
                onKeyDown={e => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleBlowCandles();
                  }
                }}
              >
                <div className="candles">
                  {[0, 1, 2].map(idx => (
                    <span key={idx} className="candle">
                      <i className="flame" />
                      <i className="smoke" />
                    </span>
                  ))}
                </div>
                <div className="cake-tier-top" />
                <div className="cake-tier-bottom" />
                <div className="cake-plate" />
              </div>

              <button
                type="button"
                className="blow-btn"
                disabled={blown}
                onClick={handleBlowCandles}
              >
                {blown ? 'Make a wish…' : 'Blow out the candles'}
              </button>
              <button type="button" className="skip-wish" onClick={revealBirthdayCard}>
                Skip straight to your card
              </button>
            </div>
          ) : (
            <div className="bday-reveal">
              <div className="modal-date">December {day} · {prettyType(gift.type)}</div>
              <h2>{gift.title}</h2>
              {gift.image && <img className="photo" src={gift.image} alt="Birthday memory" />}
              {gift.video && (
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
              {gift.audio && <VoicePlayer src={gift.audio} />}
              <TypewriterText
                text={gift.text || ''}
                sign={gift.sign || ''}
                reduceMotion={reduceMotion}
              />
              {gift.link?.url && (
                <a className="gift-link" href={gift.link.url} target="_blank" rel="noopener noreferrer">
                  {gift.link.label || 'Open'}
                </a>
              )}
              <div className="bday-actions">
                <button
                  type="button"
                  className="confetti-btn"
                  onClick={() => {
                    spawnBalloons(8);
                    fireConfetti();
                  }}
                >
                  More confetti
                </button>
                <button type="button" className="confetti-btn" onClick={handleRelight}>
                  Relight candles
                </button>
              </div>
              {!isPreviewOnly && (
                <ReplyBox day={day} replies={replies} onSubmitReply={onSubmitReply} />
              )}
            </div>
          )}
        </div>
      </div>
    </dialog>
  );
}
