const headings = ['Lunedì', 'Martedì', 'Mercoledì', 'Giovedì', 'Venerdì', 'Sabato', 'Domenica'];

export type ManualExercise = { name: string; done: boolean };
export type ManualWeek = ManualExercise[][];

export function emptyManualWeek(): ManualWeek {
  return headings.map(() => []);
}

export function exportManualWeek(week: ManualWeek): string {
  return week.map((exercises, day) => [
    '## ' + headings[day],
    ...exercises.map(({ name, done }) => `- [${done ? 'x' : ' '}] ${name}`),
  ].join('\n')).join('\n\n') + '\n';
}

export function importManualWeek(text: string): ManualWeek | null {
  const week = emptyManualWeek();
  const sections = new Set<number>();
  let day = -1;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.trim();
    if (!line) continue;
    if (line.startsWith('## ')) {
      day = headings.indexOf(line.slice(3));
      if (day < 0 || sections.has(day)) return null;
      sections.add(day);
    } else {
      const exercise = /^- \[([ x])\] (.+)$/.exec(line);
      const exercises = week[day];
      if (!exercise || !exercises) return null;
      exercises.push({ name: exercise[2]!, done: exercise[1] === 'x' });
    }
  }
  return sections.size === headings.length ? week : null;
}
