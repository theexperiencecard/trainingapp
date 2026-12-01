// Illustrations from the documented cases in docs/26, 27 and 28.
import { selectPlan, type PlanCandidate, type PlanGoal, type StartingPoint } from '../core/planSelection';
import { planProfileFromAnswers } from './profileDirection';
import { guidedWeeks, mixedWalkMinutes, type ExampleDay, type GuidedWeek } from './guidedWeeks';

export type ExampleEquipment = 'barbell' | 'dumbbells' | 'machine';

type ExampleWeek = {
  description: GuidedWeek;
  setup: 'strengthSetup' | 'muscleSetup' | 'mixedSetup' | 'homeFloorSetup';
  days: readonly [ExampleDay, ExampleDay];
  walkMinutesPerDay: number;
  equipment: ExampleEquipment[];
  exclusions: string[];
  familiar: string[];
  startingPoints: StartingPoint[];
  focuses?: string[];
};

const strength: ExampleWeek = {
  description: 'strengthWeek', setup: 'strengthSetup', walkMinutesPerDay: 0,
  days: guidedWeeks.strengthWeek,
  equipment: ['barbell', 'dumbbells'], exclusions: ['avoidBench', 'avoidSquat'],
  familiar: ['press', 'squat', 'row'], startingPoints: ['known'], focuses: ['benchFocus'],
};
const muscle: ExampleWeek = {
  ...strength, description: 'muscleWeek', setup: 'muscleSetup', days: guidedWeeks.muscleWeek,
  equipment: ['barbell', 'dumbbells', 'machine'], focuses: ['chestFocus'],
};

function mixedWeek(goal: PlanGoal, entry: boolean): ExampleWeek {
  const description = goal === 'general' ? (entry ? 'entryWeek' : 'generalWeek')
      : (entry ? 'aerobicEntryWeek' : 'aerobicWeek');
  return {
    description, setup: 'mixedSetup', days: guidedWeeks[description],
    walkMinutesPerDay: mixedWalkMinutes,
    equipment: ['dumbbells', 'machine'], exclusions: ['avoidSquat', 'avoidMachinePress'],
    familiar: entry ? ['walk'] : ['walk', 'squat', 'row'],
    startingPoints: entry ? ['learn', 'resume'] : ['known'],
  };
}

const homeFloor: ExampleWeek = {
  description: 'homeFloorWeek', setup: 'homeFloorSetup', days: guidedWeeks.homeFloorWeek,
  walkMinutesPerDay: 0, equipment: [], exclusions: [], familiar: [], startingPoints: ['learn'],
};

type Answers = Readonly<Record<string, readonly string[]>>;

export function isHomeEntry(answers: Answers) {
  return answers.goal?.[0] === 'general' && answers.experience?.[0] === 'starting' &&
    answers.setting?.[0] === 'home' && answers.equipment?.[0] === 'bodyweight' &&
    answers.familiar?.[0] === 'noneFamiliar' && answers.aerobicActivity?.[0] === 'aerobicNone';
}

export function weekPreview(answers: Readonly<Record<string, readonly string[]>>):
  {
    week: ExampleWeek | null;
    reasons: string[];
    missingEquipment?: ExampleEquipment[];
    time?: { planned: number; available: number };
  } {
  const profile = planProfileFromAnswers(answers);
  const { goal, startingPoint } = profile;
  if (!goal || !startingPoint) return { week: null, reasons: [] };
  const entry = startingPoint === 'learn' || startingPoint === 'resume';
  const week = isHomeEntry(answers) ? homeFloor : goal === 'strength' ? strength : goal === 'muscle' ? muscle : mixedWeek(goal, entry);
  if (week.focuses && !profile.focus) return { week: null, reasons: ['incomplete'] };
  const candidate: PlanCandidate = {
    id: week.description, kind: 'example', goal, startingPoints: week.startingPoints,
    sessionSeconds: week.days.map(day => day.minutes * 60), supportedFocuses: week.focuses ?? [],
    equipment: week.equipment, preferenceKeys: week.exclusions, requiresSpacedDays: true,
  };
  const selection = selectPlan(profile, [candidate], 'example');
  const reasons: string[] = [...(selection.rejected[0]?.reasons ?? [])];
  if (selection.status === 'profileIncomplete') reasons.push('incomplete');
  if (!reasons.includes('startingPoint') && week.familiar.some(move => !answers.familiar?.includes(move))) {
    reasons.push('familiarity');
  }
  if (week.walkMinutesPerDay > 0 && !['aerobicRegular', 'aerobicSometimes'].includes(answers.aerobicActivity?.[0] ?? '')) {
    reasons.push('walking');
  }
  if (week === homeFloor && selection.selected && answers.floorAccess?.[0] !== 'floorYes') {
    reasons.push(answers.floorAccess?.length ? 'floorUnavailable' : 'floorNeeded');
  }
  if (selection.selected && !reasons.length) return { week, reasons };
  return {
    week: null, reasons,
    missingEquipment: week.equipment.filter(item => !profile.equipment.includes(item)),
    time: { planned: Math.max(...week.days.map(day => day.minutes)), available: profile.maxSessionSeconds / 60 },
  };
}
