import { useState } from 'react';

const REACTIONS = ['Love', 'Adored', 'Smiled', 'Favourite'];

export function ReplyBox({ day, replies = [], onSubmitReply }) {
  const [message, setMessage] = useState('');
  const [reaction, setReaction] = useState('Love');
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState('');

  const handleSubmit = async e => {
    e.preventDefault();
    if (!message.trim() && !reaction) return;
    setSaving(true);
    setStatus('');
    try {
      await onSubmitReply(day, message, reaction);
      setMessage('');
      setStatus('Note saved');
      setTimeout(() => setStatus(''), 2500);
    } catch (err) {
      setStatus(err?.message || 'Could not save reply');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="reply-box">
      <div className="reply-head">
        <span>Leave a little note back</span>
        <div className="reaction-row" role="group" aria-label="Quick reaction">
          {REACTIONS.map(r => (
            <button
              key={r}
              type="button"
              className={`react-pill ${reaction === r ? 'active' : ''}`}
              onClick={() => setReaction(prev => (prev === r ? '' : r))}
            >
              {r}
            </button>
          ))}
        </div>
      </div>

      {replies.length > 0 && (
        <ul className="reply-list">
          {replies.map(item => (
            <li key={item.id} className="reply-item">
              {item.reaction && <span className="reply-tag">{item.reaction}</span>}
              <span className="reply-text">{item.message}</span>
            </li>
          ))}
        </ul>
      )}

      <form className="reply-form" onSubmit={handleSubmit}>
        <textarea
          className="reply-input"
          rows={2}
          placeholder="Write something sweet for her to read..."
          value={message}
          onChange={e => setMessage(e.target.value)}
        />
        <div className="reply-foot">
          <span className="reply-status">{status}</span>
          <button className="reply-send" type="submit" disabled={saving || (!message.trim() && !reaction)}>
            {saving ? 'Sending...' : 'Send reply'}
          </button>
        </div>
      </form>
    </div>
  );
}
