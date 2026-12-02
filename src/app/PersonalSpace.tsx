import { useEffect, useRef, useState } from 'react';
import type { Locale } from '../locales/messages';
import { profileDirection, profileFocus } from './profileDirection';
import { profileCatalog, profileText } from './trainingText';
import { WeekPreview } from './WeekPreview';

type Props = {
  locale: Locale; answers: Record<string, string[]>; note: string; visible: boolean;
  onNote: (value: string) => void; onEdit: () => void;
};

export function PersonalSpace({ locale, answers, note, onNote, onEdit, visible }: Props) {
  const t = profileText[locale];
  const direction = profileDirection(answers);
  const focus = profileFocus(answers);
  const [tab, setTab] = useState<'week' | 'notes'>('week');
  const [help, setHelp] = useState(true);
  const title = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (visible) title.current?.focus({ preventScroll: true });
  }, [visible]);

  return <section className="space-home">
    <h2 tabIndex={-1} ref={title}>{t.mySpace}</h2>
    <dl className="profile-metrics">
      <div><dt>{t.daysLabel}</dt><dd>{answers.days?.[0]}</dd></div>
      <div><dt>{t.timeLabel}</dt><dd>{answers.minutes?.[0]}</dd></div>
      <div><dt>{t.locationLabel}</dt><dd>{t[answers.setting?.[0] ?? '']}</dd></div>
    </dl>
    <p>{direction ? t[direction.startingPoint] : t.goalNeeded}</p>
    {focus && <p>{t[focus]}</p>}
    <div className="space-toolbar">
      <button type="button" className="quiet" onClick={() => { setTab('week'); onEdit(); }}>{t.edit}</button>
      <button type="button" className="quiet" aria-expanded={help} onClick={() => setHelp(!help)}>{t.help}</button>
    </div>
    <nav className="space-tabs" aria-label={t.mySpace}>
      <button type="button" aria-pressed={tab === 'week'} onClick={() => setTab('week')}>{t.myWeek}</button>
      <button type="button" aria-pressed={tab === 'notes'} onClick={() => setTab('notes')}>{t.myNotes}</button>
    </nav>
    {help && <aside className="space-tip" aria-label={t.help}>
      <strong>{t.help}</strong><p>{t[tab === 'week' ? 'weekTip' : 'noteTip']}</p>
      {tab === 'week' && <button type="button" onClick={() => setTab('notes')}>{t.showNotes}</button>}
      <button type="button" className="quiet" onClick={() => setHelp(false)}>{t.dismiss}</button>
    </aside>}
    <div hidden={tab !== 'week'}>
      {direction ? <WeekPreview answers={answers} locale={locale} equipmentLabels={profileCatalog[locale]}
        activeSession={null} /> : <p>{t.noPlan}</p>}
    </div>
    <section hidden={tab !== 'notes'}>
      <label htmlFor="space-notes">{t.noteLabel}</label>
      <textarea id="space-notes" rows={4} value={note} onChange={event => onNote(event.target.value)} />
      <p>{t.noteScope}</p>
    </section>
  </section>;
}
