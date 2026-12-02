import { useState } from 'react';
import type { PressExercise } from '../core/sampleExercises';
import type { Locale } from '../locales/messages';
import { profileText } from './trainingText';
import { journalText } from '../locales/journal';
import { demoText, weekText } from '../locales/sessions';
import type { LocalJournalState } from './journalUpdates';
import { PressEdit } from './PressEdit';
import { WalkingWeekProgress } from './WalkingWeekProgress';
import { weekPreview, type ExampleEquipment } from './matchExampleWeek';
import { dayHeadingId, dayForSession, type SessionChoice } from './guidedWeeks';

type Props = {
  answers: Record<string, string[]>;
  locale: Locale;
  equipmentLabels: Record<ExampleEquipment, string>;
  journal?: LocalJournalState;
  activeSession: SessionChoice | null;
  onStart?: (day: SessionChoice) => void;
};

export function WeekPreview(props: Props) {
  const { answers } = props;
  const selection = weekPreview(answers);
  const template = selection.week?.description;
  const editablePress = Boolean((template === 'strengthWeek' || template === 'muscleWeek') &&
    answers.equipment?.includes('machine') && !answers.avoid?.includes('avoidMachinePress'));

  // Discard edits when the confirmed week or its substitution eligibility changes.
  return <WeekContent key={`${template ?? 'none'}:${editablePress}`} {...props}
    selection={selection} editablePress={editablePress} />;
}

function WeekContent({
  locale, activeSession, onStart, journal, equipmentLabels, selection, editablePress,
}: Props & { selection: ReturnType<typeof weekPreview>; editablePress: boolean }) {
  const text = weekText[locale];
  const reasonsText: Record<string, string> = text;
  const { week, reasons, missingEquipment, time } = selection;
  const [presses, setPresses] = useState<[PressExercise, PressExercise]>(['bench', 'bench']);
  function changePress(day: 0 | 1, exercise: PressExercise) {
    setPresses(current => day === 0 ? [exercise, current[1]] : [current[0], exercise]);
  }

  const openInPreview = activeSession !== null && activeSession.week === week?.description;
  const resumeLink = <a href="#week-example-heading">{text.resumeSession}</a>;

  function explainReason(reason: string) {
    if (reason === 'equipment' && missingEquipment?.length) {
      const equipment = new Intl.ListFormat(locale).format(missingEquipment.map(item => equipmentLabels[item]));
      return text.equipment.replace('{items}', equipment);
    }
    if (reason === 'duration' && time) {
      return text.duration.replace('{planned}', Math.ceil(time.planned).toLocaleString(locale))
        .replace('{available}', time.available.toLocaleString(locale));
    }
    return reasonsText[reason];
  }

  function plannedSets(count: number) {
    return text[count === 1 ? 'plannedSet' : 'plannedSets'].replace('{count}', count.toLocaleString(locale));
  }

  return (
    <section aria-label={text.heading}>
      <h4>{text.heading}</h4>
      {activeSession && !openInPreview && <p>{resumeLink}</p>}
      {week ? (
        <>
          {!onStart && week.description !== 'homeFloorWeek' && <p>{text.review}</p>}
          <p>{!onStart && week.description === 'homeFloorWeek' ? profileText[locale].homeOverview : text[week.description]}</p>
          <details open={onStart ? undefined : true}>
            <summary>{text.open}</summary>
            <p>{text[week.setup]}</p>
            {journal && week.walkMinutesPerDay > 0 && <WalkingWeekProgress locale={locale} journal={journal}
              plannedMinutes={week.walkMinutesPerDay * week.days.length} />}
            {onStart && editablePress && <p>{text.pressScope}</p>}
            {activeSession && <p>{text.finishOpenSession}</p>}
            {week.days.map((_, index) => {
              const dayIndex = index === 0 ? 0 : 1;
              const press = editablePress ? presses[dayIndex] : 'bench';
              const choice: SessionChoice = openInPreview && activeSession.day === dayIndex
                ? activeSession : { week: week.description, day: dayIndex, press };
              const day = dayForSession(choice);
              const id = dayHeadingId(choice);
              const total = day.blocks.reduce((sum, block) => sum + block.repetitions.length, 0);
              return (
                <section key={id} aria-labelledby={id}>
                  <h5 id={id} tabIndex={-1}>{text[dayIndex === 0 ? 'dayA' : 'dayB']} · {choice.press === 'machine'
                    ? text.baseDuration.replace('{minutes}', day.minutes.toLocaleString(locale))
                    : day.minutes.toLocaleString(locale) + ' min'}</h5>
                  {onStart && editablePress && <>
                    <label>{text.pressForDay}
                      <select value={choice.press ?? 'bench'} disabled={Boolean(activeSession)} onChange={event => {
                        const next = event.target.value === 'machine' ? 'machine' : 'bench';
                        changePress(dayIndex, next);
                      }}>
                        <option value="bench">{text.bench}</option>
                        <option value="machine">{text.familiarMachine}</option>
                      </select>
                    </label>
                    {choice.press === 'machine' && <p>{demoText[locale][week.description === 'strengthWeek' ? 'machineTradeoff' : 'machineMovement']}</p>}
                  </>}
                  <p>{plannedSets(total)}</p>
                  {onStart && week.description === 'homeFloorWeek' && <p>{text[dayIndex === 0 ? 'homeFirst' : 'homeSecond']}</p>}
                  <ol className={onStart ? undefined : 'plan-exercises'}>{day.blocks.map((block, blockIndex) => {
                    const original = week.days[dayIndex].blocks[blockIndex]!;
                    return <li key={original.exercise}>
                      <span className="exercise-name" aria-live={onStart ? undefined : 'polite'}>{text[block.exercise]}</span>
                      {' · '}{plannedSets(block.repetitions.length)}
                      {!onStart && editablePress && original.exercise === 'bench' && <PressEdit
                        locale={locale} press={press} strength={week.description === 'strengthWeek'}
                        onChange={exercise => changePress(dayIndex, exercise)} />}
                    </li>;
                  })}</ol>
                  {week.walkMinutesPerDay > 0 && <p>{text.walk.replace('{minutes}', String(week.walkMinutesPerDay))} {journal && <a href="#walk-entry-heading">{journalText[locale].walkLink}</a>}</p>}
                  {openInPreview && activeSession.day === dayIndex && <p>{resumeLink}</p>}
                  {onStart && !activeSession && <button type="button" onClick={() => onStart(choice)}>
                    {text.startSession}
                  </button>}
                </section>
              );
            })}
            {!onStart && <p>{text.catalogLimit}</p>}
          </details>
        </>
      ) : (
        <>
          <p>{text.uncovered}</p>
          <ul>{reasons.map(reason => <li key={reason}>{explainReason(reason)}</li>)}</ul>
        </>
      )}
      {(onStart || !week) && <p>{text.review}</p>}
    </section>
  );
}
