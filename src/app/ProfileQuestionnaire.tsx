import type { PlanProfile } from '../core/planSelection';
import { useEffect, useId, useRef, useState } from 'react';
import { demoText } from '../locales/sessions';
import type { Locale } from '../locales/messages';
import de from '../locales/profile-de.json';
import en from '../locales/profile-en.json';
import it from '../locales/profile-it.json';
import { updateProfileAnswer, visibleProfileQuestions } from './profileBranches';
import { planProfileFromAnswers, profileDirection } from './profileDirection';
import type { SessionChoice } from './guidedWeeks';
import type { LocalJournalState } from './journalUpdates';
import { WeekPreview } from './WeekPreview';
import { pressComparison } from './pressComparison';

const translations = { it, de, en } satisfies Record<Locale, typeof it>;

type ProfileQuestionnaireProps = {
  locale: Locale;
  journal: LocalJournalState;
  activeSession: SessionChoice | null;
  onStart: (day: SessionChoice) => void;
  onReview: (profile: PlanProfile) => void;
};

export function ProfileQuestionnaire({ locale, onReview, activeSession, onStart, journal }: ProfileQuestionnaireProps) {
  const text: Record<string, string> = translations[locale];
  const [answers, setAnswers] = useState<Record<string, string[]>>({});
  const [reviewing, setReviewing] = useState(false);
  const [step, setStep] = useState(1);
  const [editing, setEditing] = useState(false);
  const direction = reviewing ? profileDirection(answers) : null;
  const comparison = reviewing ? pressComparison(answers) : null;
  const questions = visibleProfileQuestions(answers);
  const shown = editing ? questions : questions.filter(question => question.step === step);
  const stepHeading = useRef<HTMLHeadingElement>(null);
  const fieldPrefix = useId();
  const form = useRef<HTMLFormElement>(null);
  const summary = useRef<HTMLHeadingElement>(null);
  const moved = useRef(false);

  useEffect(() => {
    if (!moved.current) return;
    if (reviewing) summary.current?.focus();
    else if (!editing) stepHeading.current?.focus();
    else form.current?.querySelector<HTMLElement>('select, input')?.focus();
  }, [editing, reviewing, step]);

  function setAnswer(id: string, values: string[]) {
    setAnswers((current) => updateProfileAnswer(current, id, values));
  }

  function toggle(id: string, option: string, checked: boolean, exclusive?: string) {
    const current = answers[id] ?? [];
    if (!checked) setAnswer(id, current.filter((value) => value !== option));
    else if (option === exclusive) setAnswer(id, [option]);
    else setAnswer(id, [...current.filter((value) => value !== exclusive), option]);
  }

  return (
    <details className="session-demo profile-questionnaire" open>
      <summary id="profile-start">{text.heading}</summary>
      {!reviewing && !editing && step === 1 && <p>{text.intro}</p>}
      {reviewing ? (
        <>
          <h3 tabIndex={-1} ref={summary}>{text.result}</h3>
          {direction ? (
            <section aria-label={text.direction}>
              <h4>{text.direction}</h4>
              <p><strong>{text[direction.goal]}</strong></p>
              <p>{text[direction.startingPoint]}</p>
            </section>
          ) : (
            <p>{text.goalNeeded}</p>
          )}
          {direction && <WeekPreview journal={journal} answers={answers} equipmentLabels={translations[locale]} locale={locale} activeSession={activeSession} onStart={onStart} />}
          <details>
            <summary>{text.answers}</summary>
            <dl>
              {questions.map((question) => (
                <div key={question.id}>
                  <dt>{text[question.id]}</dt>
                  <dd>{answers[question.id]?.map((value) =>
                    question.kind === 'integer' ? Number(value).toLocaleString(locale) : text[value],
                  ).join(', ')}</dd>
                </div>
              ))}
            </dl>
          </details>
          {comparison && (
            <details>
              <summary>{text.comparePress}</summary>
              <dl>
                <dt>{text.avoidBench}</dt>
                <dd>{text[comparison.bench]}</dd>
                <dt>{text.avoidMachinePress}</dt>
                <dd>{text[comparison.machine]}</dd>
              </dl>
              {comparison.bench === 'checkEquipment' || comparison.machine === 'checkEquipment' ? (
                <p>{demoText[locale][comparison.goal === 'strength' ? 'machineTradeoff' : 'machineMovement']}</p>
              ) : (
                <p>{text.noPressMatch}</p>
              )}
            </details>
          )}
          <button type="button" onClick={() => { setEditing(true); setReviewing(false); }}>{text.edit}</button>
        </>
      ) : (
        <form ref={form} onSubmit={(event) => {
          event.preventDefault();
          moved.current = true;
          if (!editing && step < 3) {
            setStep(step + 1);
            return;
          }
          setReviewing(true);
          onReview(planProfileFromAnswers(answers));
        }}>
          {!editing && <h3 ref={stepHeading} tabIndex={-1} className="questionnaire-step">
            <span>{text.stepProgress?.replace('{step}', String(step))}</span>
            {text['step' + step]}
          </h3>}
          {shown.map((question) => {
            const values = answers[question.id] ?? [];
            if (question.kind === 'multiple') {
              return (
                <fieldset key={question.id}>
                  <legend>{text[question.id]}</legend>
                  {question.options?.map((option, index) => (
                    <label key={option} className="checkbox-option">
                      <input type="checkbox" checked={values.includes(option)}
                        required={index === 0 && values.length === 0}
                        onChange={(event) => toggle(question.id, option, event.target.checked, question.exclusive)} />
                      {text[option]}
                    </label>
                  ))}
                </fieldset>
              );
            }
            const fieldId = fieldPrefix + question.id;
            return (
              <div key={question.id} className="profile-field">
                <label htmlFor={fieldId}>{text[question.id]}</label>
                {question.kind === 'choice' ? (
                  <select id={fieldId} required value={values[0] ?? ''} onChange={(event) => setAnswer(question.id, [event.target.value])}>
                    <option value="" disabled>{text.choose}</option>
                    {question.options?.map((option) => <option key={option} value={option}>{text[option]}</option>)}
                  </select>
                ) : (
                  <input id={fieldId} type="number" required min={question.min} max={question.max} step="1" inputMode="numeric"
                    value={values[0] ?? ''} onChange={(event) => setAnswer(question.id, [event.target.value])} />
                )}
              </div>
            );
          })}
          <div className="demo-actions">
            {!editing && step > 1 && <button className="demo-secondary" type="button" onClick={() => setStep(step - 1)}>{text.back}</button>}
            <button type="submit">{editing || step === 3 ? text.review : text.next}</button>
          </div>
        </form>
      )}
    </details>
  );
}
