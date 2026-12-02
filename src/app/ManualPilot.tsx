import { useEffect, useRef, useState } from 'react';
import { messages, type Locale } from '../locales/messages';
import { profileText } from './trainingText';
import { emptyManualWeek, exportManualWeek, importManualWeek, type ManualExercise, type ManualWeek } from './manualWeek';

const draftKey = 'trainingapp.manual-week';
type StorageMessage = '' | 'pilotStorageUnavailable' | 'pilotStorageConflict';

function readDraft(): { week: ManualWeek; saved: string | null; message: StorageMessage } {
  try {
    const saved = localStorage.getItem(draftKey);
    if (saved === null) return { week: emptyManualWeek(), saved, message: '' };
    const week = importManualWeek(saved);
    if (week) return { week, saved, message: '' };
  } catch {
    // The exported Markdown still works when browser storage is unavailable.
  }
  return { week: emptyManualWeek(), saved: null, message: 'pilotStorageUnavailable' };
}

export function ManualPilot({ locale = 'it' }: { locale?: Locale }) {
  const [language, setLanguage] = useState(locale);
  const [{ week: initialWeek, saved, message: initialStorageMessage }] = useState(readDraft);
  const [week, setWeek] = useState(initialWeek);
  const [storageMessage, setStorageMessage] = useState(initialStorageMessage);
  const lastSaved = useRef(saved);
  const [day, setDay] = useState(() => (new Date().getDay() + 6) % 7);
  const [newExercise, setNewExercise] = useState('');
  const [editing, setEditing] = useState<number | null>(null);
  const [name, setName] = useState('');
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const version = useRef(0);
  const fileInput = useRef<HTMLInputElement>(null);
  const t = profileText[language];
  useEffect(() => {
    document.documentElement.lang = language;
    document.title = t.brand + ' · ' + t.pilotTitle;
  }, [language, t]);
  const weekday = new Intl.DateTimeFormat(language, { weekday: 'long', timeZone: 'UTC' });
  const days = week.map((_, index) => weekday.format(new Date(Date.UTC(2026, 10, 30 + index))));
  const exercises = week[day]!;
  const hasPlan = week.some(items => items.length > 0);
  const hasCompleted = week.some(items => items.some(item => item.done));

  function saveWeek(next: ManualWeek) {
    version.current++;
    setWeek(next);
    try {
      if (localStorage.getItem(draftKey) !== lastSaved.current) {
        setStorageMessage('pilotStorageConflict');
        return;
      }
      const markdown = exportManualWeek(next);
      localStorage.setItem(draftKey, markdown);
      lastSaved.current = markdown;
      setStorageMessage('');
    } catch {
      setStorageMessage('pilotStorageUnavailable');
    }
  }

  function updateDay(update: (items: ManualExercise[]) => ManualExercise[]) {
    saveWeek(week.map((items, index) => index === day ? update(items) : items));
    setMessage('');
  }

  function startNewWeek() {
    if (!window.confirm(t.pilotNewWeekConfirm)) return;
    saveWeek(week.map(items => items.map(item => ({ ...item, done: false }))));
    setMessage('');
  }

  function download() {
    const url = URL.createObjectURL(new Blob([exportManualWeek(week)], { type: 'text/markdown;charset=utf-8' }));
    const anchor = document.createElement('a');
    anchor.download = 'scheda-trainingapp.md';
    anchor.href = url;
    anchor.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  async function load(file: File) {
    setLoading(true);
    const revision = version.current;
    try {
      const imported = importManualWeek(await file.text());
      if (!imported) { setMessage('pilotBadFile'); return; }
      if ((hasPlan || version.current !== revision) && !window.confirm(t.pilotReplace)) return;
      saveWeek(imported);
      setEditing(null);
      setNewExercise('');
      setMessage('pilotLoaded');
    } catch {
      setMessage('pilotBadFile');
    } finally {
      setLoading(false);
    }
  }

  return <main className="training-space pilot-space">
    <header className="space-bar">
      <strong className="brand"><i aria-hidden="true" />{t.brand}</strong>
      <label className="space-language"><span>{messages[language].language}</span>
        <select value={language} onChange={event => {
          const value = event.target.value;
          if (value === 'it' || value === 'de' || value === 'en') setLanguage(value);
        }}>{(['it', 'de', 'en'] as const).map(lang =>
          <option key={lang} value={lang}>{messages[lang].languageName}</option>)}</select>
      </label>
    </header>
    <section className="pilot-card" aria-labelledby="pilot-title">
      <div className="pilot-heading">
        <h1 id="pilot-title">{t.pilotTitle}</h1>
        <p>{t.pilotIntro}</p>
      </div>
      <nav className="pilot-days" aria-label={t.myWeek}>
        {days.map((label, index) => <button key={label} type="button" aria-pressed={day === index}
          onClick={() => { setDay(index); setEditing(null); setNewExercise(''); }}>
          {label}
        </button>)}
      </nav>
      <h2 className="pilot-day">{days[day]}</h2>
      <p>{t.pilotCount!.replace('{done}', String(exercises.filter(item => item.done).length))
        .replace('{total}', String(exercises.length))}</p>
      <ul className="pilot-exercises">
        {exercises.map(({ name: exercise, done }, index) => <li key={index}>
          {editing === index ? <form onSubmit={event => {
            event.preventDefault();
            if (!name.trim()) return;
            updateDay(items => items.map((item, position) => position === index ? { name: name.trim(), done: item.name === name.trim() && item.done } : item));
            setEditing(null);
          }}>
            <label>{t.pilotExercise}<input value={name} onChange={event => setName(event.target.value)} required /></label>
            <button type="submit">{t.pilotSaveEdit}</button>
            <button className="quiet" type="button" onClick={() => setEditing(null)}>{t.pilotCancel}</button>
          </form> : <>
            <label className="pilot-check">
              <input type="checkbox" checked={done} onChange={event => updateDay(items =>
                items.map((item, position) => position === index ? { ...item, done: event.target.checked } : item))} />
              <span>{exercise}</span>
            </label>
            <button className="quiet" type="button" aria-label={t.pilotEdit!.replace('{exercise}', exercise)}
              onClick={() => { setEditing(index); setName(exercise); }}>{t.pilotEditButton}</button>
          </>}
        </li>)}
      </ul>
      <form className="pilot-add" onSubmit={event => {
        event.preventDefault();
        if (!newExercise.trim()) return;
        updateDay(items => [...items, { name: newExercise.trim(), done: false }]);
        setNewExercise('');
      }}>
        <label>{t.pilotExercise}<input value={newExercise} onChange={event => setNewExercise(event.target.value)}
          required placeholder={t.pilotPlaceholder} /></label>
        <button type="submit">{t.pilotAdd}</button>
      </form>
      <div className="pilot-files space-toolbar">
        <button type="button" disabled={!hasPlan} onClick={download}>{t.pilotDownload}</button>
        <button type="button" className="quiet" disabled={loading} onClick={() => fileInput.current?.click()}>{t.pilotOpen}</button>
        <input ref={fileInput} hidden type="file" accept=".md,.txt" onChange={event => {
          const file = event.target.files?.[0];
          event.target.value = '';
          if (file) void load(file);
        }} />
      </div>
      {hasCompleted && <button className="quiet" type="button" onClick={startNewWeek}>{t.pilotNewWeek}</button>}
      {storageMessage
        ? <p className="pilot-save-hint" role="alert">{t[storageMessage]}</p>
        : <p className="pilot-save-hint">{t.pilotSaveHint}</p>}
      {message && <p role={message === 'pilotBadFile' ? 'alert' : 'status'}>{t[message]}</p>}
      <a className="pilot-questionnaire" href="?view=questionnaire">{t.heading}</a>
    </section>
  </main>;
}
