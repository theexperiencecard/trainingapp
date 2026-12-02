import { expect, it } from 'vitest';
import { dayForSession, guidedWeeks } from './guidedWeeks';

it.each(['muscleWeek', 'strengthWeek'] as const)('changes the selected press block without carrying bench measurements in %s', week => {
  const planned = dayForSession({ week, day: 1, press: 'machine' });
  expect(planned.blocks[0]).toEqual({ exercise: 'machine', repetitions: [null, null], exampleKg: null });
  expect(planned.blocks.slice(1)).toEqual(guidedWeeks[week][1].blocks.slice(1));
  expect(dayForSession({ week, day: 0 }).blocks[0]?.exercise).toBe('bench');
  expect(dayForSession({ week, day: 1, press: 'bench' })).toBe(guidedWeeks[week][1]);
});
