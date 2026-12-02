import { useRef } from 'react';
import type { PressExercise } from '../core/sampleExercises';
import type { Locale } from '../locales/messages';
import { demoText, weekText } from '../locales/sessions';

type Props = {
  locale: Locale;
  press: PressExercise;
  strength: boolean;
  onChange: (press: PressExercise) => void;
};

export function PressEdit({ locale, press, strength, onChange }: Props) {
  const text = weekText[locale];
  const disclosure = useRef<HTMLDetailsElement>(null);
  const summary = useRef<HTMLElement>(null);

  function apply(next: PressExercise) {
    onChange(next);
    if (disclosure.current) disclosure.current.open = false;
    summary.current?.focus();
  }

  return <details className="press-edit" ref={disclosure}>
    <summary ref={summary}>{text.changeExercise}</summary>
    {press === 'bench' ? <>
      <p>{demoText[locale][strength ? 'machineTradeoff' : 'machineMovement']}</p>
      <p>{text.machineSetup}</p>
      <button type="button" onClick={() => apply('machine')}>{text.applyMachine}</button>
    </> : <button type="button" onClick={() => apply('bench')}>{text.restoreBench}</button>}
  </details>;
}
