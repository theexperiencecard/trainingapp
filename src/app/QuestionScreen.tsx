import { useEffect, useRef, useState } from 'react';
import type { Locale } from '../locales/messages';
import { profileText } from './trainingText';
import type { visibleProfileQuestions } from './profileBranches';

type Props = {
  locale: Locale; question: ReturnType<typeof visibleProfileQuestions>[number]; values: string[];
  index: number; total: number; onChange: (values: string[]) => void; onNext: () => void; onBack: () => void;
};

export function QuestionScreen({ locale, question, values, index, total, onChange, onNext, onBack }: Props) {
  const t = profileText[locale];
  const heading = useRef<HTMLHeadingElement>(null);
  const [invalid, setInvalid] = useState(false);
  const numeric = question.kind === 'integer';
  const multiple = question.kind === 'multiple';
  const hint = numeric ? t.range!.replace('{min}', String(question.min)).replace('{max}', String(question.max))
    : t[multiple ? 'chooseMany' : 'chooseOne'];
  useEffect(() => { heading.current?.focus({ preventScroll: true }); }, []);
  function change(next: string[]) { setInvalid(false); onChange(next); }

  return <form className="space-form" noValidate onSubmit={event => {
    event.preventDefault();
    const number = Number(values[0]);
    if (!values[0] || (numeric && (!Number.isInteger(number) || number < question.min! || number > question.max!))) {
      setInvalid(true);
      event.currentTarget.querySelector('input')?.focus();
      return;
    }
    onNext();
  }}>
    <div className="question-position"><strong>{t['step' + question.step]}</strong><span>{index + 1} / {total}</span></div>
    <progress value={index + 1} max={total} aria-label={t.heading} />
    <h2 id="question-title" tabIndex={-1} ref={heading}>{t[question.id]}</h2>
    <p id="question-hint">{hint}</p>
    {numeric ? <input className="space-number" type="number" inputMode="numeric" min={question.min} max={question.max}
      aria-labelledby="question-title" aria-describedby={invalid ? 'question-error' : 'question-hint'} aria-invalid={invalid}
      value={values[0] ?? ''} onChange={event => change([event.target.value])} /> :
      <fieldset className="answer-list" aria-labelledby="question-title" aria-describedby={invalid ? 'question-error' : 'question-hint'}>
        {question.options?.map(option => <label key={option} className="answer-option">
          <input type={multiple ? 'checkbox' : 'radio'} name={question.id} value={option} checked={values.includes(option)}
            onChange={event => {
              if (!multiple || option === question.exclusive && event.target.checked) change([option]);
              else if (event.target.checked) change([...values.filter(value => value !== question.exclusive), option]);
              else change(values.filter(value => value !== option));
            }} /><span>{t[option]}</span>
        </label>)}
      </fieldset>}
    {invalid && <p id="question-error" role="alert">{numeric ? hint : t.needAnswer}</p>}
    <div className="space-actions">
      {index > 0 && <button className="quiet" type="button" onClick={onBack}>‹ {t.back}</button>}
      <button type="submit">{index + 1 === total ? t.entryCta : t.next} <span aria-hidden="true">→</span></button>
    </div>
  </form>;
}
