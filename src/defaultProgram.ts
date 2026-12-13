import type { AppData, Day, Exercise } from './types';
import { uid } from './util';

// [name, sets, reps, side, note]
type Row = [string, number, number, string?, string?];

export const DEFAULT_DAYS: { name: string; rows: Row[] }[] = [
  {
    name: 'Glutes',
    rows: [
      ['Seated hip abduction (machine)', 3, 20, '', 'Warm up, wake the glutes'],
      ['Seated hip adduction (machine)', 3, 20],
      ['Machine hip thrust', 3, 8],
      ['Cable kickback', 3, 10, 'each leg'],
      ['Dumbbell RDL', 3, 12],
    ],
  },
  {
    name: 'Chest, shoulders, triceps',
    rows: [
      ['DB incline press', 3, 6],
      ['Seated overhead DB press', 3, 8],
      ['Lying DB fly', 3, 12],
      ['DB lateral raise', 3, 12],
      ['Rope triceps extension', 3, 10],
    ],
  },
  {
    name: 'Quads and glutes',
    rows: [
      ['Belt squat', 3, 8],
      ['Leg press', 3, 10],
      ['Single leg leg press', 3, 10, 'each leg'],
      ['Leg extension', 3, 10],
      ['Bird dog', 2, 10, 'each side'],
      ['Leg raise', 2, 10, '', 'Listen to your body'],
    ],
  },
  {
    name: 'Back, rear delts, biceps',
    rows: [
      ['Lat pulldown', 3, 8],
      ['Plate loaded high row', 3, 8],
      ['Seated cable row', 3, 10],
      ['Face pull', 3, 15],
      ['EZ bar curl', 3, 10],
    ],
  },
  {
    name: 'Hams and glutes',
    rows: [
      ['Seated hip abduction (machine)', 2, 20, '', 'Warm up before deadlifts'],
      ['Conventional deadlift', 3, 6],
      ['Cable pull through', 3, 15],
      ['Seated leg curl', 4, 10],
      ['Calf raise machine', 3, 15],
    ],
  },
];

/** Builds the default days, reusing library exercises with the same name (so history is kept). */
export function buildDefaultDays(library: Record<string, Exercise>, keepDayIds: string[] = []): Day[] {
  const byName = new Map(Object.values(library).map((e) => [e.name.toLowerCase(), e.id]));
  return DEFAULT_DAYS.map((d, i) => ({
    id: keepDayIds[i] ?? uid(),
    name: d.name,
    items: d.rows.map(([name, sets, reps, side = '', note = '']) => {
      let id = byName.get(name.toLowerCase());
      if (!id) {
        id = uid();
        library[id] = { id, name };
        byName.set(name.toLowerCase(), id);
      }
      return { uid: uid(), exerciseId: id, sets, reps, side, note };
    }),
  }));
}

export function makeDefaultData(): AppData {
  const exercises: Record<string, Exercise> = {};
  const days = buildDefaultDays(exercises);
  return {
    version: 1,
    exercises,
    days,
    sessions: [],
    active: null,
    timer: null,
    settings: { restSeconds: 90, lastBackupAt: null },
  };
}
