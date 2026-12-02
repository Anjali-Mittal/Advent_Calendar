import { useEffect, useRef } from 'react';
import { prettyType } from '../lib/time';

export function ScrapbookModal({ gifts, openedSet, repliesByDay, redeemedMap, onOpenDay, onClose }) {
  const dialogRef = useRef(null);

  useEffect(() => {
    const dlg = dialogRef.current;
    if (dlg && !dlg.open) dlg.showModal();
  }, []);

  const openedDays = [...openedSet].sort((a, b) => a - b);

  return (
    <dialog
      ref={dialogRef}
      id="doorDialog"
      className="scrapbook-dialog"
      onClose={onClose}
      onClick={e => {
        if (e.target === dialogRef.current) dialogRef.current.close();
      }}
    >
      <div className="modal">
        <button className="close" type="button" aria-label="Close" onClick={() => dialogRef.current?.close()}>
          ×
        </button>
        <div className="modal-date">Keepsake Timeline</div>
        <h2>Our December so far</h2>

        {openedDays.length === 0 ? (
          <p className="scrapbook-empty">
            No doors opened yet. Open your first gift on the calendar to start filling our scrapbook.
          </p>
        ) : (
          <div className="scrapbook-list">
            {openedDays.map(day => {
              const g = gifts[day];
              if (!g) return null;
              const replies = repliesByDay[day] || [];
              const redeemed = redeemedMap[day];
              const thumb = g.image || g.images?.[0] || g.tickets?.[0] || '';

              return (
                <article key={day} className="scrapbook-card">
                  <div className="scrapbook-top">
                    <span className="scrapbook-day">Dec {day} · {prettyType(g.type)}</span>
                    <button
                      type="button"
                      className="scrapbook-open-btn"
                      onClick={() => {
                        dialogRef.current?.close();
                        onOpenDay(day);
                      }}
                    >
                      Re-open ↗
                    </button>
                  </div>
                  <h3>{g.title}</h3>
                  {thumb && <img className="scrapbook-thumb" src={thumb} alt="" loading="lazy" />}
                  {g.text && <p className="scrapbook-msg">{g.text}</p>}
                  {redeemed && (
                    <div className="scrapbook-badge">
                      Redeemed {new Date(redeemed).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    </div>
                  )}
                  {replies.length > 0 && (
                    <div className="scrapbook-replies">
                      {replies.map(r => (
                        <div key={r.id} className="scrapbook-reply">
                          <span className="reply-tag">{r.reaction || 'Reply'}</span>
                          <span>{r.message}</span>
                        </div>
                      ))}
                    </div>
                  )}
                </article>
              );
            })}
          </div>
        )}
      </div>
    </dialog>
  );
}
