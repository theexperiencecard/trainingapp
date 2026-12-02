import { useEffect, useState } from 'react';
import { messages, type Locale } from '../locales/messages';
import type { OfflineStatus } from '../registerOffline';
import { visibleProfileQuestions, updateProfileAnswer } from './profileBranches';
import { profileText } from './trainingText';
import { QuestionScreen } from './QuestionScreen';
import { PersonalSpace } from './PersonalSpace';
import { ManualPilot } from './ManualPilot';
import { TrainingLab } from './TrainingLab';
import './trainingSpace.css';

type Props = { locale?: Locale; offlineStatus?: OfflineStatus | undefined };

export function App(props: Props) {
  if (typeof location !== 'undefined') {
    const view = new URLSearchParams(location.search).get('view');
    if (view === 'lab') return <TrainingLab {...props} />;
    if (view === 'pilot' || (view === null && document.documentElement.hasAttribute('data-pilot'))) {
      return <ManualPilot locale={props.locale ?? 'it'} />;
    }
  }
  return <TrainingSpace locale={props.locale ?? 'it'} />;
}

function TrainingSpace({ locale }: { locale: Locale }) {
  const [language, setLanguage] = useState(locale);
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [confirmedAnswers, setConfirmedAnswers] = useState<Record<string, string[]> | null>(null);
  const [index, setIndex] = useState(0);
  const [complete, setComplete] = useState(false);
  const [note, setNote] = useState('');
  const questions = visibleProfileQuestions(answers);
  const question = questions[index]!;
  const t = profileText[language];
  useEffect(() => {
    document.documentElement.lang = language;
    document.title = t.brand + ' · ' + (complete ? t.mySpace : t.heading);
  }, [language, complete, t]);

  return <main className="training-space">
    <header className="space-bar">
      <strong className="brand"><i aria-hidden="true" />{t.brand}</strong>
      <label className="space-language"><span>{messages[language].language}</span>
        <select value={language} onChange={event => {
          const value = event.target.value;
          if (value === 'it' || value === 'de' || value === 'en') setLanguage(value);
        }}>{(['it', 'de', 'en'] as const).map(lang => <option key={lang} value={lang}>{messages[lang].languageName}</option>)}</select>
      </label>
    </header>
    <div className="space-layout">
      <aside className="space-cover">
        <div className="cover-title"><span>{complete ? t.mySpace : t.heading}</span>
          <h1>{complete ? t[answers.goal?.[0] ?? 'undecided'] : t.beginTitle}</h1>
          {!complete && <><p>{t.beginCopy}</p><a className="space-manual-link" href="?view=pilot">{t.pilotEntry}</a></>}
        </div>
        {!complete && <ol className="cover-steps">{[1, 2, 3].map(step =>
          <li key={step} aria-current={question.step === step ? 'step' : undefined}>
            <span aria-hidden="true">{String(step).padStart(2, '0')}</span>{t['step' + step]}
          </li>)}</ol>}
      </aside>
      {confirmedAnswers && <div className="space-result" hidden={!complete}>
        <PersonalSpace locale={language} answers={confirmedAnswers} note={note} onNote={setNote} visible={complete}
          onEdit={() => { setIndex(0); setComplete(false); }} />
      </div>}
      {!complete && <QuestionScreen key={question.id} locale={language} question={question} index={index} total={questions.length}
        values={answers[question.id] ?? []} onChange={values => setAnswers(previous => updateProfileAnswer(previous, question.id, values))}
        onBack={() => setIndex(index - 1)} onNext={() => {
          if (index + 1 < questions.length) {
            setIndex(index + 1);
          } else {
            setConfirmedAnswers(answers);
            setComplete(true);
          }
        }} />}
    </div>
  </main>;
}
