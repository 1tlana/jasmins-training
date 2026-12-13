import type { AppData, Day, Exercise, ProgramItem } from './types';
import { uid } from './util';

// [name, sets, reps, side, note, trackWeight]
type Row = [string, number, number, string?, string?, boolean?];

export const DEFAULT_DAYS: { name: string; rows: Row[]; homeRows: Row[] }[] = [
  {
    name: 'Glutes',
    rows: [
      ['Seated hip abduction (machine)', 3, 20, '', 'Warm up, wake the glutes'],
      ['Seated hip adduction (machine)', 3, 20],
      ['Machine hip thrust', 3, 8],
      ['Cable kickback', 3, 10, 'each leg'],
      ['Dumbbell RDL', 3, 12],
    ],
    homeRows: [
      ['Seated banded hip abduction (loop)', 3, 20, '', 'Warm up, wake the glutes. Loop above knees', false],
      ['Side-lying hip adduction', 3, 15, 'each side', 'Slow and controlled', false],
      ['Banded hip thrust (loop)', 3, 15, '', 'Back on sofa, loop above knees, 2 sec squeeze at top', false],
      ['Banded kickback (loop)', 3, 15, 'each leg', 'Loop around ankles or feet', false],
      ['Single leg RDL', 3, 10, 'each leg', 'Hold a band under your foot for extra load', false],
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
    homeRows: [
      ['Push-up', 3, 10, '', 'Hands on a bench or sofa to make it easier', false],
      ['Pike push-up', 3, 8, '', '', false],
      ['Band chest fly', 3, 15, '', 'Band around your back, hands out wide', false],
      ['Band lateral raise', 3, 15, '', 'Stand on the band', false],
      ['Band overhead triceps extension', 3, 12, '', 'Stand on the band, elbows by your ears', false],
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
    homeRows: [
      ['Banded squat (loop)', 3, 15, '', 'Loop above knees, push knees out', false],
      ['Bulgarian split squat', 3, 10, 'each leg', 'Back foot on sofa or chair', false],
      ['Step-up', 3, 10, 'each leg', 'Use a sturdy step or bench', false],
      ['Wall sit', 3, 40, '', 'Hold in seconds: enter seconds as reps', false],
      ['Bird dog', 2, 10, 'each side', '', false],
      ['Leg raise', 2, 10, '', 'Listen to your body', false],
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
    homeRows: [
      ['Band lat pulldown', 3, 12, '', 'Anchor the band high, e.g. over a door', false],
      ['Band bent-over row', 3, 12, '', 'Stand on the band', false],
      ['Band single arm row', 3, 12, 'each arm', '', false],
      ['Band pull-apart', 3, 15, '', 'Rear delts: arms straight, squeeze shoulder blades', false],
      ['Band bicep curl', 3, 12, '', 'Stand on the band', false],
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
    homeRows: [
      ['Seated banded hip abduction (loop)', 2, 20, '', 'Warm up', false],
      ['Band good morning', 3, 12, '', 'Band under feet and behind neck, hinge at hips', false],
      ['Band pull-through', 3, 15, '', 'Anchor the band low behind you', false],
      ['Sliding hamstring curl', 3, 10, '', 'Lie on your back, heels on a towel or socks on a smooth floor', false],
      ['Single leg calf raise', 3, 15, 'each leg', 'On a step for full range', false],
    ],
  },
];

function rowsToItems(rows: Row[], library: Record<string, Exercise>): ProgramItem[] {
  const byName = new Map(Object.values(library).map((e) => [e.name.toLowerCase(), e.id]));
  return rows.map(([name, sets, reps, side = '', note = '', trackWeight = true]) => {
    let id = byName.get(name.toLowerCase());
    if (!id) {
      id = uid();
      library[id] = { id, name };
      byName.set(name.toLowerCase(), id);
    }
    return { uid: uid(), exerciseId: id, sets, reps, side, note, trackWeight };
  });
}

/** Default home version of a day (reuses exercises with the same name, so history is kept). */
export const defaultHomeItems = (dayIndex: number, library: Record<string, Exercise>) =>
  rowsToItems(DEFAULT_DAYS[dayIndex]?.homeRows ?? [], library);

/** Builds the default days, reusing library exercises with the same name (so history is kept). */
export function buildDefaultDays(library: Record<string, Exercise>, keepDayIds: string[] = []): Day[] {
  return DEFAULT_DAYS.map((d, i) => ({
    id: keepDayIds[i] ?? uid(),
    name: d.name,
    items: rowsToItems(d.rows, library),
    homeItems: rowsToItems(d.homeRows, library),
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
    settings: { restSeconds: 90, lastBackupAt: null, location: 'gym' },
  };
}
