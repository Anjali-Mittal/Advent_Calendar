import { SCENES, FULLSCREEN_TYPES } from './scenes';
import { BgAudio } from './BgAudio';
import { SceneTakeover } from './SceneTakeover';
import { NoteListEditor } from './NoteListEditor';
import { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Check,
  Database,
  Eye,
  Heart,
  Link as LinkIcon,
  MessageCircle,
  MessageCircleHeart,
  Mic,
  Paperclip,
  Plus,
  Save,
  Square,
  Ticket,
  Trash2,
  Upload,
  Video,
  ArrowLeft,
} from 'lucide-react';
import { BDAY, YEAR } from '../data/defaultGifts';
import {
  isSupabaseConfigured,
  saveGift,
  uploadGiftMedia,
} from '../lib/supabase';
import { GiftModal } from './GiftModal';
import { Day21Takeover } from './Day21Takeover';
import { BDAY_LINES } from './birthday/lines';
import { TREE_LINES } from './scenes/treeLines';

const GIFT_TYPES = [
  { value: 'letter', label: 'Love Note (handwritten typing)' },
  { value: 'photo', label: 'Polaroid Photo + Caption' },
  { value: 'song', label: 'Song for Us' },
  { value: 'mixtape', label: 'Mixtape (cassettes, her voice + songs)' },
  { value: 'postcard', label: 'Postcard' },
  { value: 'flip', label: 'Flip Card (2 images)' },
  { value: 'tickets', label: 'Ticket Stack (multi-image)' },
  ...Object.entries(SCENES).map(([value, v]) => ({ value, label: v.label })),
  { value: 'birthday', label: 'Birthday Takeover (Day 21)' },
];

const SCENE_HINTS = {
  skate: 'Each note hides in a letter on the ice. 3 or more notes = 3 or more letters. The last one shows at the end.',
  cookies: 'Each note is inside a cookie. Tap a cookie on the plate to read it.',
  wrap: 'Notes 1, 2, 3 are the tags on the three gifts.',
  capsule: 'Each note is one of YOUR wishes for 2027 (hidden until 24 Dec 2027). He adds his own wishes, then seals it. His wishes appear in your inbox.',
  quiz: 'Each note is one question. Line 1: question. Line 2: the RIGHT answer (shuffled for him). More lines: wrong answers. Optional last line: "note: what you say after he answers". A note starting with "end:" is the closing message. Separate notes with ---',
};

function MediaDropzone({ label, value, accept, icon: Icon, onUploadFile, onClear, onChangeUrl }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);
  const [uploading, setUploading] = useState(false);

  const handleFiles = async files => {
    const file = files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      await onUploadFile(file);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="admin-media-field">
      <div className="admin-field-head">
        <label>{label}</label>
        {value && (
          <button type="button" className="admin-mini-btn danger" onClick={onClear}>
            Remove
          </button>
        )}
      </div>

      <div
        className={`admin-dropzone ${dragging ? 'dragging' : ''}`}
        onDragOver={e => {
          e.preventDefault();
          setDragging(true);
        }}
        onDragLeave={() => setDragging(false)}
        onDrop={e => {
          e.preventDefault();
          setDragging(false);
          handleFiles(e.dataTransfer.files);
        }}
        onClick={() => inputRef.current?.click()}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          hidden
          onChange={e => handleFiles(e.target.files)}
        />
        <Icon size={18} />
        <span>
          {uploading ? 'Uploading...' : 'Tap or drag & drop file here'}
        </span>
      </div>

      <input
        type="text"
        className="admin-input"
        placeholder="Or paste image / audio URL..."
        value={value || ''}
        onChange={e => onChangeUrl(e.target.value)}
      />

      {value && accept.startsWith('image') && (
        <img className="admin-thumb-preview" src={value} alt="" />
      )}
      {value && accept.startsWith('audio') && (
        <audio className="admin-audio-preview" src={value} controls preload="metadata" />
      )}
    </div>
  );
}

const pad2 = n => String(n).padStart(2, '0');
const toLocalInput = d => `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}T${pad2(d.getHours())}:${pad2(d.getMinutes())}`;

export function AdminPage({
  gifts,
  repliesByDay,
  redeemedMap,
  dataSource,
  adminPath,
  onGiftUpdated,
  onDeleteReply,
  onGoCalendar,
}) {
  const [tab, setTab] = useState('gifts');
  const [selectedDay, setSelectedDay] = useState(1);
  const [draft, setDraft] = useState(() => ({ ...gifts[1] }));
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState('');
  const [previewDay, setPreviewDay] = useState(null);

  // Voice recorder state
  const [recording, setRecording] = useState('');
  const recorderRef = useRef(null);
  const chunksRef = useRef([]);

  useEffect(() => { try { localStorage.setItem('ac_owner', '1'); } catch { /* */ } }, []);

  useEffect(() => {
    const g = gifts[selectedDay];
    if (g) {
      setDraft({
        ...g,
        images: [...(g.images || [])],
        tickets: [...(g.tickets || [])],
        link: g.link ? { ...g.link } : { label: '', url: '' },
      });
    }
  }, [selectedDay, gifts]);

  const notify = msg => {
    setToast(msg);
    setTimeout(() => setToast(prev => (prev === msg ? '' : prev)), 3000);
  };

  const applyTimeToAll = async () => {
    const dayDefault = new Date(YEAR, 11, selectedDay);
    const base = draft.openAt ? new Date(draft.openAt) : dayDefault;
    const hh = base.getHours(), mm = base.getMinutes();
    const label = `${pad2(hh)}:${pad2(mm)}`;
    if (!window.confirm(`Open every door at ${label} on its own day?`)) return;
    setSaving(true);
    try {
      for (let d = 1; d <= 24; d++) {
        const saved = await saveGift(d, { ...gifts[d], openAt: new Date(YEAR, 11, d, hh, mm).toISOString() });
        onGiftUpdated(d, saved);
      }
      notify(`All doors now open at ${label} ♡`);
    } catch (err) {
      notify(err?.message || 'Could not update all doors.');
    } finally {
      setSaving(false);
    }
  };

  const handleSave = async e => {
    e?.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...draft,
        day: selectedDay,
        link: draft.link?.url?.trim()
          ? { label: draft.link.label?.trim() || 'Open', url: draft.link.url.trim() }
          : null,
      };
      const saved = await saveGift(selectedDay, payload);
      onGiftUpdated(selectedDay, saved);
      notify(`Day ${selectedDay} saved! ♡`);
    } catch (err) {
      notify(err?.message || 'Error saving gift.');
    } finally {
      setSaving(false);
    }
  };

  const handleUpload = async (file, kind, applyUrl) => {
    try {
      const url = await uploadGiftMedia(selectedDay, file, kind);
      applyUrl(url);
      notify('Uploaded! Remember to click Save.');
    } catch (err) {
      notify(err?.message || 'Upload failed.');
    }
  };

  const toggleVoiceRecord = async (apply, id = 'main') => {
    const applyUrl = typeof apply === 'function' ? apply : url => setDraft(d => ({ ...d, audio: url }));
    if (recording) {
      recorderRef.current?.stop();
      setRecording('');
      return;
    }
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === 'undefined') {
      notify('Voice recording is not supported in this browser.');
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      chunksRef.current = [];
      recorder.ondataavailable = ev => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      recorder.onstop = async () => {
        stream.getTracks().forEach(t => t.stop());
        const blob = new Blob(chunksRef.current, { type: recorder.mimeType || 'audio/webm' });
        const ext = (recorder.mimeType || '').includes('mp4') ? 'm4a' : 'webm';
        const file = new File([blob], `day${selectedDay}-voice.${ext}`, { type: blob.type });
        await handleUpload(file, 'voice', applyUrl);
      };
      recorderRef.current = recorder;
      recorder.start();
      setRecording(id);
    } catch {
      notify('Microphone permission denied.');
    }
  };

  const allReplies = Object.entries(repliesByDay)
    .flatMap(([dayStr, list]) => list.map(r => ({ ...r, day: Number(dayStr) })))
    .sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

  const redeemedList = Object.entries(redeemedMap)
    .map(([dayStr, date]) => ({ day: Number(dayStr), date }))
    .sort((a, b) => new Date(b.date) - new Date(a.date));

  const totalInboxCount = allReplies.length + redeemedList.length;

  return (
    <div className="admin-shell">
      <header className="admin-header">
        <div className="admin-header-left">
          <button type="button" className="admin-back-btn" onClick={onGoCalendar}>
            <ArrowLeft size={16} /> View Calendar
          </button>
          <div>
            <h1>Gift Studio</h1>
            <p className="admin-sub">Add gifts, upload photos & voice notes, and read his replies</p>
          </div>
        </div>
        <div className={`admin-status ${dataSource === 'supabase' ? 'live' : 'local'}`}>
          <Database size={14} />
          <span>
            {dataSource === 'supabase'
              ? 'Supabase Connected'
              : isSupabaseConfigured
                ? 'Offline / Fallback'
                : 'Local Browser Mode'}
          </span>
        </div>
      </header>

      <nav className="admin-tabs" aria-label="Admin sections">
        <button
          type="button"
          className={tab === 'gifts' ? 'active' : ''}
          onClick={() => setTab('gifts')}
        >
          <Heart size={15} /> Gifts (24)
        </button>
        <button
          type="button"
          className={tab === 'replies' ? 'active' : ''}
          onClick={() => setTab('replies')}
        >
          <MessageCircleHeart size={15} /> His Replies ({totalInboxCount})
        </button>
        <button
          type="button"
          className={tab === 'setup' ? 'active' : ''}
          onClick={() => setTab('setup')}
        >
          <Database size={15} /> Backend Setup
        </button>
      </nav>

      {tab === 'gifts' && (
        <div className="admin-workspace">
          <aside className="admin-day-list" aria-label="Select a day">
            {Array.from({ length: 24 }, (_, i) => i + 1).map(day => {
              const g = gifts[day];
              const repCount = (repliesByDay[day] || []).length;
              const hasMedia = Boolean(g?.image || g?.audio || g?.video || g?.images?.length || g?.tickets?.length);
              return (
                <button
                  key={day}
                  type="button"
                  className={`admin-day-pill ${selectedDay === day ? 'selected' : ''} ${day === BDAY ? 'bday' : ''}`}
                  onClick={() => setSelectedDay(day)}
                >
                  <span className="adp-num">Dec {day}</span>
                  <span className="adp-title">{g?.title || 'Untitled'}</span>
                  <span className="adp-meta">
                    {hasMedia && <Paperclip size={12} />}
                    {repCount > 0 && <span className="adp-rep"><MessageCircle size={12} /> {repCount}</span>}
                  </span>
                </button>
              );
            })}
          </aside>

          <form className="admin-editor" onSubmit={handleSave}>
            <div className="admin-editor-head">
              <div>
                <span className="admin-day-badge">December {selectedDay}</span>
                <h2>{draft.title || `Day ${selectedDay}`}</h2>
              </div>
              <div className="admin-editor-actions">
                <button
                  type="button"
                  className="admin-btn secondary"
                  onClick={() => setPreviewDay(selectedDay)}
                >
                  <Eye size={16} /> Preview
                </button>
                <button type="submit" className="admin-btn primary" disabled={saving}>
                  <Save size={16} /> {saving ? 'Saving...' : `Save Day ${selectedDay}`}
                </button>
              </div>
            </div>

            <div className="admin-form-grid">
              <div className="admin-field">
                <label>Gift Style</label>
                <select
                  className="admin-input"
                  value={draft.type || 'letter'}
                  onChange={e => setDraft(d => ({ ...d, type: e.target.value }))}
                >
                  {GIFT_TYPES.map(t => (
                    <option key={t.value} value={t.value}>{t.label}</option>
                  ))}
                </select>
              </div>

              <div className="admin-field">
                <label>Title</label>
                <input
                  type="text"
                  className="admin-input"
                  value={draft.title || ''}
                  placeholder="Heading shown when opened"
                  onChange={e => setDraft(d => ({ ...d, title: e.target.value }))}
                />
              </div>

              <div className="admin-field full">
                <label>{draft.type === 'photo' ? 'Polaroid Caption' : draft.type === 'polaroid' ? 'Captions (note 1 goes with photo 1, and so on)' : draft.type === 'heartbeat' ? 'Lines (each fades in over the heartbeat)' : SCENES[draft.type] ? 'Notes (tap Add more for each one)' : 'Message / Note'}</label>
{SCENES[draft.type] ? (
                  <NoteListEditor
                    value={draft.text || ''}
                    onChange={v => setDraft(d => ({ ...d, text: v }))}
                    withMessage={draft.type === 'stars'}
                    max={draft.type === 'fog' ? 1 : 8}
                    times={draft.type === 'flowers' ? draft.noteTimes : undefined}
                    onTimes={draft.type === 'flowers' ? (v => setDraft(d => ({ ...d, noteTimes: v }))) : undefined}
                    noteLabel={draft.type === 'stars' ? 'Star note' : 'Note'}
                  />
                ) : (
                <textarea
                    className="admin-input admin-textarea"
                    rows={4}
                    value={draft.text || ''}
                    placeholder="Write your note or caption here..."
                    onChange={e => setDraft(d => ({ ...d, text: e.target.value }))}
                  />
                )}
                {SCENE_HINTS[draft.type] && <small className="admin-hint" style={{ display: 'block', marginTop: 6, color: '#8a5a44' }}>{SCENE_HINTS[draft.type]}</small>}
              </div>

              {(draft.type === 'birthday' ? BDAY_LINES : draft.type === 'tree' ? TREE_LINES : []).map(([key, label, def]) => (
                <div className="admin-field" key={key}>
                  <label>{label}</label>
                  <input
                    type="text"
                    className="admin-input"
                    value={draft.tickets?.[0]?.[key] || ''}
                    placeholder={def}
                    onChange={e => setDraft(d => ({
                      ...d,
                      tickets: [{ ...(typeof d.tickets?.[0] === 'object' ? d.tickets[0] : {}), [key]: e.target.value }],
                    }))}
                  />
                </div>
              ))}

              <div className="admin-field">
                <label>Sign-off (optional)</label>
                <input
                  type="text"
                  className="admin-input"
                  value={draft.sign || ''}
                  placeholder="e.g. Always yours"
                  onChange={e => setDraft(d => ({ ...d, sign: e.target.value }))}
                />
              </div>

              <div className="admin-field full">
                <MediaDropzone
                  label="🎵 Background music for this day (optional)"
                  value={draft.bgAudio || ''}
                  accept="audio/*"
                  icon={Mic}
                  onUploadFile={file => handleUpload(file, 'bg', url => setDraft(d => ({ ...d, bgAudio: url })))}
                  onClear={() => setDraft(d => ({ ...d, bgAudio: '' }))}
                  onChangeUrl={url => setDraft(d => ({ ...d, bgAudio: url }))}
                />
                <small>Plays softly while this day is open. He can mute it.</small>
              </div>

              <div className="admin-field full admin-opentime">
                <label>🔔 Opens at</label>
                <div className="admin-opentime-row">
                  <input
                    type="datetime-local"
                    className="admin-input"
                    value={toLocalInput(draft.openAt ? new Date(draft.openAt) : new Date(YEAR, 11, selectedDay))}
                    onChange={e => {
                      const v = e.target.value;
                      const d = v ? new Date(v) : null;
                      setDraft(x => ({ ...x, openAt: d && !Number.isNaN(d.getTime()) ? d.toISOString() : '' }));
                    }}
                  />
                  <button type="button" className="nle-add" onClick={() => setDraft(x => ({ ...x, openAt: '' }))} disabled={!draft.openAt}>
                    Midnight
                  </button>
                </div>
                <small>{draft.openAt ? 'Custom time. Save to apply.' : 'Default: opens at midnight.'}</small>
                <button type="button" className="nle-add" onClick={applyTimeToAll} disabled={saving} style={{ marginTop: 8 }}>
                  Use this time of day for all 24 doors
                </button>
              </div>

              <div className="admin-field">
                <label><LinkIcon size={13} /> External Link (optional)</label>
                <div className="admin-link-pair">
                  <input
                    type="text"
                    className="admin-input"
                    placeholder="Button label (e.g. Open playlist)"
                    value={draft.link?.label || ''}
                    onChange={e => setDraft(d => ({
                      ...d,
                      link: { ...(d.link || {}), label: e.target.value },
                    }))}
                  />
                  <input
                    type="url"
                    className="admin-input"
                    placeholder="https://..."
                    value={draft.link?.url || ''}
                    onChange={e => setDraft(d => ({
                      ...d,
                      link: { ...(d.link || {}), url: e.target.value },
                    }))}
                  />
                </div>
              </div>

              {draft.type === 'polaroid' ? (
                <>
                  {[0, 1, 2, 3].map(i => (
                    <MediaDropzone
                      key={i}
                      label={`Photo ${i + 1}${i ? ' (optional)' : ''}`}
                      value={draft.images?.[i] || ''}
                      accept="image/*,.heic,.heif"
                      icon={Camera}
                      onUploadFile={file => handleUpload(file, `polaroid-${i}`, url => setDraft(d => {
                        const next = [...(d.images || []), '', '', '', ''].slice(0, 4);
                        next[i] = url;
                        return { ...d, images: next };
                      }))}
                      onClear={() => setDraft(d => { const next = [...(d.images || []), '', '', '', ''].slice(0, 4); next[i] = ''; return { ...d, images: next }; })}
                      onChangeUrl={url => setDraft(d => { const next = [...(d.images || []), '', '', '', ''].slice(0, 4); next[i] = url; return { ...d, images: next }; })}
                    />
                  ))}
                </>
              ) : draft.type === 'flip' || draft.type === 'song' || draft.type === 'mixtape' ? (
                <>
                  <MediaDropzone
                    label={draft.type === 'mixtape' ? 'Image (shown on the mixtape)' : 'Front Image (Sketch / Cover)'}
                    value={draft.images?.[0] || ''}
                    accept="image/*,.heic,.heif"
                    icon={Camera}
                    onUploadFile={file => handleUpload(file, 'flip-front', url => setDraft(d => {
                      const next = [...(d.images || [])];
                      next[0] = url;
                      return { ...d, images: next };
                    }))}
                    onClear={() => setDraft(d => ({ ...d, images: ['', d.images?.[1] || ''] }))}
                    onChangeUrl={url => setDraft(d => ({ ...d, images: [url, d.images?.[1] || ''] }))}
                  />
                  {draft.type !== 'mixtape' && (
                  <MediaDropzone
                    label={draft.type === 'mixtape' ? 'Photo 2 (optional)' : 'Back Image (Letter / Reveal)'}
                    value={draft.images?.[1] || ''}
                    accept="image/*,.heic,.heif"
                    icon={Camera}
                    onUploadFile={file => handleUpload(file, 'flip-back', url => setDraft(d => {
                      const next = [...(d.images || [])];
                      next[1] = url;
                      return { ...d, images: next };
                    }))}
                    onClear={() => setDraft(d => ({ ...d, images: [d.images?.[0] || '', ''] }))}
                    onChangeUrl={url => setDraft(d => ({ ...d, images: [d.images?.[0] || '', url] }))}
                  />
                  )}
                  {draft.type === 'song' && (
                    <div className="admin-voice-col">
                      <MediaDropzone
                        label="Song (MP3 / audio)"
                        value={draft.audio || ''}
                        accept="audio/*"
                        icon={Mic}
                        onUploadFile={file => handleUpload(file, 'voice', url => setDraft(d => ({ ...d, audio: url })))}
                        onClear={() => setDraft(d => ({ ...d, audio: '' }))}
                        onChangeUrl={url => setDraft(d => ({ ...d, audio: url }))}
                      />
                    </div>
                  )}
                  {draft.type === 'mixtape' && (
                    <div className="admin-field full" style={{ border: '2px dashed #d9843b', borderRadius: 14, padding: 14, background: '#fff6ea' }}>
                      <div className="admin-field-head">
                        <label>🎞 MIXTAPE — tracks ({(draft.mixtape || []).length}). Add a track, then fill voice + song.</label>
                        <button type="button" className="admin-mini-btn" disabled={(draft.mixtape || []).length >= 8} onClick={() => setDraft(d => ({ ...d, mixtape: [...(d.mixtape || []), { title: '', artist: '', note: '', voice: '', song: '' }] }))}>
                          <Plus size={14} /> Add track
                        </button>
                      </div>
                      <small className="admin-hint" style={{ display: 'block', marginBottom: 8, color: '#8a5a44' }}>
                        With tracks, he sees a cassette per song. Tapping plays YOUR singing first, then the real song. Track 2 unlocks after track 1. The single song above is ignored.
                      </small>
                      {(draft.mixtape || []).map((t, i) => {
                        const set = (patch) => setDraft(d => ({ ...d, mixtape: d.mixtape.map((x, j) => (j === i ? { ...x, ...patch } : x)) }));
                        return (
                          <div key={i} className="admin-field" style={{ border: '1px solid #e6c27c', borderRadius: 12, padding: 10, marginBottom: 10 }}>
                            <div className="admin-field-head">
                              <label>Track {i + 1}</label>
                              <button type="button" className="admin-mini-btn danger" onClick={() => setDraft(d => ({ ...d, mixtape: d.mixtape.filter((_, j) => j !== i) }))}><Trash2 size={14} /></button>
                            </div>
                            <input className="admin-input" placeholder="Song name" value={t.title || ''} onChange={e => set({ title: e.target.value })} />
                            <input className="admin-input" placeholder="Artist (optional)" value={t.artist || ''} onChange={e => set({ artist: e.target.value })} style={{ marginTop: 6 }} />
                            <textarea className="admin-input" rows={3} placeholder="Why this song? (shows while it plays)" value={t.note || ''} onChange={e => set({ note: e.target.value })} style={{ marginTop: 6 }} />
                            <MediaDropzone
                              label="Your singing (plays first)"
                              value={t.voice || ''}
                              accept="audio/*"
                              icon={Mic}
                              onUploadFile={file => handleUpload(file, `mix${i + 1}-voice`, url => set({ voice: url }))}
                              onClear={() => set({ voice: '' })}
                              onChangeUrl={url => set({ voice: url })}
                            />
                            <button type="button" className={`admin-record-btn ${recording === `mx${i}` ? 'recording' : ''}`} onClick={() => toggleVoiceRecord(url => set({ voice: url }), `mx${i}`)}>
                              {recording === `mx${i}` ? <Square size={15} /> : <Mic size={15} />}
                              <span>{recording === `mx${i}` ? 'Stop & attach recording' : 'Record your singing here'}</span>
                            </button>
                            <MediaDropzone
                              label="The real song (MP3, plays after)"
                              value={t.song || ''}
                              accept="audio/*"
                              icon={Upload}
                              onUploadFile={file => handleUpload(file, `mix${i + 1}-song`, url => set({ song: url }))}
                              onClear={() => set({ song: '' })}
                              onChangeUrl={url => set({ song: url })}
                            />
                          </div>
                        );
                      })}
                    </div>
                  )}
                </>
              ) : draft.type === 'tickets' ? (
                <div className="admin-field full">
                  <div className="admin-field-head">
                    <label>Tickets Stack ({(draft.tickets || []).length})</label>
                    <button
                      type="button"
                      className="admin-mini-btn"
                      onClick={() => setDraft(d => ({ ...d, tickets: [...(d.tickets || []), ''] }))}
                    >
                      <Plus size={14} /> Add ticket slot
                    </button>
                  </div>
                  <div className="admin-tickets-grid">
                    {(draft.tickets || []).map((tUrl, i) => (
                      <MediaDropzone
                        key={i}
                        label={`Ticket ${i + 1}`}
                        value={tUrl}
                        accept="image/*,.heic,.heif"
                        icon={Upload}
                        onUploadFile={file => handleUpload(file, `ticket-${i + 1}`, url => setDraft(d => {
                          const next = [...(d.tickets || [])];
                          next[i] = url;
                          return { ...d, tickets: next };
                        }))}
                        onClear={() => setDraft(d => ({
                          ...d,
                          tickets: (d.tickets || []).filter((_, idx) => idx !== i),
                        }))}
                        onChangeUrl={url => setDraft(d => {
                          const next = [...(d.tickets || [])];
                          next[i] = url;
                          return { ...d, tickets: next };
                        })}
                      />
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  <MediaDropzone
                    label="Photo / Artwork (optional)"
                    value={draft.image || ''}
                    accept="image/*,.heic,.heif"
                    icon={Camera}
                    onUploadFile={file => handleUpload(file, 'photo', url => setDraft(d => ({ ...d, image: url })))}
                    onClear={() => setDraft(d => ({ ...d, image: '' }))}
                    onChangeUrl={url => setDraft(d => ({ ...d, image: url }))}
                  />

                  <div className="admin-voice-col">
                    <MediaDropzone
                      label="Voice Note (optional)"
                      value={draft.audio || ''}
                      accept="audio/*"
                      icon={Mic}
                      onUploadFile={file => handleUpload(file, 'voice', url => setDraft(d => ({ ...d, audio: url })))}
                      onClear={() => setDraft(d => ({ ...d, audio: '' }))}
                      onChangeUrl={url => setDraft(d => ({ ...d, audio: url }))}
                    />
                    <button
                      type="button"
                      className={`admin-record-btn ${recording === 'main' ? 'recording' : ''}`}
                      onClick={() => toggleVoiceRecord()}
                    >
                      {recording === 'main' ? <Square size={15} /> : <Mic size={15} />}
                      <span>{recording === 'main' ? 'Stop & attach recording' : 'Record voice note right here'}</span>
                    </button>
                  </div>

                  <MediaDropzone
                    label="Video (optional)"
                    value={draft.video || ''}
                    accept="video/*"
                    icon={Video}
                    onUploadFile={file => handleUpload(file, 'video', url => setDraft(d => ({ ...d, video: url })))}
                    onClear={() => setDraft(d => ({ ...d, video: '' }))}
                    onChangeUrl={url => setDraft(d => ({ ...d, video: url }))}
                  />
                </>
              )}
            </div>
          </form>
        </div>
      )}

      {tab === 'replies' && (
        <div className="admin-inbox">
          <section className="admin-panel">
            <h2>His Replies ({allReplies.length})</h2>
            {allReplies.length === 0 ? (
              <p className="admin-empty">No replies yet. Once he opens a gift and leaves a note, it will appear right here!</p>
            ) : (
              <div className="admin-reply-cards">
                {allReplies.map(r => (
                  <article key={r.id} className="admin-reply-card">
                    <div className="arc-head">
                      <span className="arc-day">Dec {r.day} · {gifts[r.day]?.title || ''}</span>
                      <div className="arc-right">
                        <span className="arc-date">
                          {new Date(r.created_at).toLocaleString(undefined, {
                            month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit',
                          })}
                        </span>
                        <button
                          type="button"
                          className="admin-mini-btn danger"
                          aria-label="Delete reply"
                          onClick={() => onDeleteReply(r.id)}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                    <p className="arc-body">
                      {r.reaction && <span className="arc-emoji">{r.reaction}</span>}
                      {/^jar:(photo|doodle)$/.test(r.reaction) ? <img src={r.message} alt="From him" style={{ maxWidth: 220, display: 'block' }} />
                        : r.reaction.startsWith('jar:voice') ? <audio src={r.message} controls preload="metadata" />
                          : r.message}
                    </p>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="admin-panel">
            <h2>Redeemed Coupons ({redeemedList.length})</h2>
            {redeemedList.length === 0 ? (
              <p className="admin-empty">No coupons redeemed yet.</p>
            ) : (
              <div className="admin-redeem-list">
                {redeemedList.map(item => (
                  <div key={item.day} className="admin-redeem-row">
                    <span className="admin-redeem-title"><Ticket size={15} /> <strong>Dec {item.day}</strong> — {gifts[item.day]?.title}</span>
                    <span className="arc-date">
                      <Check size={14} /> {new Date(item.date).toLocaleDateString()}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {tab === 'setup' && (
        <div className="admin-panel admin-setup">
          <h2>Supabase & Secret URL Setup</h2>
          <p>
            Your secret admin URL is <code>{window.location.origin}{adminPath}</code>. Bookmark it and keep it private!
          </p>
          <ol className="admin-steps">
            <li>Create a free project on <strong>supabase.com</strong>.</li>
            <li>Open the SQL Editor in Supabase and run the entire <code>supabase/schema.sql</code> file from this repo.</li>
            <li>Copy your Project URL &amp; anon public key into <code>.env.local</code> (and Vercel Environment Variables): <code>VITE_SUPABASE_URL</code> and <code>VITE_SUPABASE_ANON_KEY</code>.</li>
          </ol>

          {!isSupabaseConfigured && (
            <div className="admin-setup-actions">
              <span className="admin-hint-warn">
                Add VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY to enable cloud sync &amp; file uploads.
              </span>
            </div>
          )}
        </div>
      )}

      {previewDay && draft.bgAudio && <BgAudio key={`bg${previewDay}`} src={draft.bgAudio} />}
      {previewDay && (
        FULLSCREEN_TYPES.includes(draft.type) ? (
          <SceneTakeover day={previewDay} gift={draft} unlockAll onClose={() => setPreviewDay(null)} />
        ) : previewDay === BDAY || draft.type === 'birthday' ? (
          <Day21Takeover
            day={previewDay}
            gift={draft}
            isPreviewOnly
            onClose={() => setPreviewDay(null)}
            reduceMotion={false}
          />
        ) : (
          <GiftModal
            day={previewDay}
            gift={draft}
            isPreviewOnly
            onClose={() => setPreviewDay(null)}
            reduceMotion={false}
          />
        )
      )}

      <div className={`toast ${toast ? 'show' : ''}`}>{toast}</div>
    </div>
  );
}
