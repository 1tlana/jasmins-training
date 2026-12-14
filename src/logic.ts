import type { ActiveWorkout, AppData, Day, DoneSet, LiveSet, Location, Session } from './types';
import { defaultHomeItems } from './defaultProgram';
import { fmtNum, parseReps, parseWeight, uid } from './util';

export const itemsFor = (day: Day, loc: Location) => (loc === 'home' ? day.homeItems : day.items);
export const LOCATION_LABEL: Record<Location, string> = { gym: 'Gym', home: 'Home' };

/** Estimated one-rep max (Epley formula, as most tracking apps use). */
export function e1rm(weight: number, reps: number): number {
  if (weight <= 0 || reps <= 0) return 0;
  if (reps === 1) return weight;
  return Math.round(weight * (1 + reps / 30) * 10) / 10;
}

/** Total kg moved in a set (weight × reps), including any drops. */
export const setVolume = (s: DoneSet) =>
  s.weight * s.reps + (s.drops ?? []).reduce((n, d) => n + d.weight * d.reps, 0);
export const sessionVolume = (s: Session) =>
  s.exercises.reduce((n, e) => n + e.sets.reduce((m, st) => m + setVolume(st), 0), 0);

export const exName = (d: AppData, id: string) => d.exercises[id]?.name ?? 'Unknown exercise';

export const sortedSessions = (d: AppData) => [...d.sessions].sort((a, b) => b.finishedAt - a.finishedAt);

/** Sets from the most recent workout that included this exercise. */
export function lastSets(d: AppData, exerciseId: string): DoneSet[] | null {
  for (const s of sortedSessions(d)) {
    const e = s.exercises.find((x) => x.exerciseId === exerciseId && x.sets.length);
    if (e) return e.sets;
  }
  return null;
}

export function bestWeight(d: AppData, exerciseId: string): number {
  let best = 0;
  for (const s of d.sessions)
    for (const e of s.exercises) if (e.exerciseId === exerciseId) for (const st of e.sets) best = Math.max(best, st.weight);
  return best;
}

export function bestE1rm(d: AppData, exerciseId: string): number {
  let best = 0;
  for (const s of d.sessions)
    for (const e of s.exercises) if (e.exerciseId === exerciseId) for (const st of e.sets) best = Math.max(best, e1rm(st.weight, st.reps));
  return best;
}

export function topWeightHistory(d: AppData, exerciseId: string) {
  const pts: { date: number; top: number; reps: number; maxReps: number; e1rm: number; volume: number }[] = [];
  for (const s of [...d.sessions].sort((a, b) => a.finishedAt - b.finishedAt)) {
    const e = s.exercises.find((x) => x.exerciseId === exerciseId && x.sets.length);
    if (!e) continue;
    const top = e.sets.reduce((a, b) => (b.weight > a.weight || (b.weight === a.weight && b.reps > a.reps) ? b : a));
    pts.push({
      date: s.finishedAt,
      top: top.weight,
      reps: top.reps,
      maxReps: Math.max(...e.sets.map((x) => x.reps)),
      e1rm: Math.max(...e.sets.map((x) => e1rm(x.weight, x.reps))),
      volume: e.sets.reduce((n, x) => n + setVolume(x), 0),
    });
  }
  return pts;
}

export function nextDayIndex(d: AppData): number {
  const last = sortedSessions(d)[0];
  if (!last || !d.days.length) return 0;
  const i = d.days.findIndex((x) => x.id === last.dayId);
  return i < 0 ? 0 : (i + 1) % d.days.length;
}

export function startWorkout(d: AppData, dayIndex: number, location: Location): ActiveWorkout {
  const day = d.days[dayIndex];
  return {
    dayId: day.id,
    location,
    startedAt: Date.now(),
    exercises: itemsFor(day, location).map((it) => {
      const last = lastSets(d, it.exerciseId) ?? [];
      return {
        exerciseId: it.exerciseId,
        targetReps: it.reps,
        side: it.side,
        note: it.note,
        trackWeight: it.trackWeight !== false,
        sets: Array.from({ length: it.sets }, (_, i) => {
          const prev = last[i] ?? last[last.length - 1];
          const set: LiveSet = { weight: prev && prev.weight ? fmtNum(prev.weight) : '', reps: '', done: false };
          const mode = it.trackWeight === false ? 'off' : (it.dropSet ?? 'off');
          if (mode === 'all' || (mode === 'last' && i === it.sets - 1)) {
            const prevDrops = last[i]?.drops ?? [];
            set.drops = Array.from({ length: Math.max(1, it.drops ?? 2) }, (_, j) => ({
              weight: prevDrops[j]?.weight ? fmtNum(prevDrops[j].weight) : '',
              reps: '',
            }));
          }
          return set;
        }),
      };
    }),
  };
}

/** A ticked set as it's saved. Drops with no reps entered are left out. */
export function toDoneSet(s: LiveSet, trackWeight: boolean): DoneSet {
  const done: DoneSet = { weight: trackWeight ? parseWeight(s.weight) : 0, reps: parseReps(s.reps) };
  const drops = (s.drops ?? [])
    .map((x) => ({ weight: trackWeight ? parseWeight(x.weight) : 0, reps: parseReps(x.reps) }))
    .filter((x) => x.reps > 0);
  if (drops.length) done.drops = drops;
  return done;
}

/** Turns the in-progress workout into a saved session (only ticked sets are kept). */
export function toSession(d: AppData, w: ActiveWorkout): Session {
  const dayIdx = d.days.findIndex((x) => x.id === w.dayId);
  const day = d.days[dayIdx];
  return {
    id: uid(),
    dayId: w.dayId,
    dayName: (day ? `Day ${dayIdx + 1} · ${day.name}` : 'Workout') + (w.location === 'home' ? ' (Home)' : ''),
    location: w.location,
    startedAt: w.startedAt,
    finishedAt: Date.now(),
    exercises: w.exercises
      .map((e) => ({
        exerciseId: e.exerciseId,
        name: exName(d, e.exerciseId),
        sets: e.sets
          .filter((s) => s.done)
          .map((s) => toDoneSet(s, e.trackWeight)),
      }))
      .filter((e) => e.sets.length),
  };
}

export function isAppData(x: unknown): x is AppData {
  if (!x || typeof x !== 'object') return false;
  const d = x as Record<string, unknown>;
  return (
    typeof d.exercises === 'object' && d.exercises !== null &&
    Array.isArray(d.days) && d.days.every((day) => day && Array.isArray((day as { items?: unknown }).items)) &&
    Array.isArray(d.sessions)
  );
}

/** Fills in anything missing (e.g. from an older backup). */
export function migrate(x: AppData): AppData {
  const exercises = { ...x.exercises };
  // Older data had no home version of each day: add the default home exercises.
  const days = x.days.map((day, i) => (day.homeItems ? day : { ...day, homeItems: defaultHomeItems(i, exercises) }));
  const active = x.active
    ? {
        ...x.active,
        location: x.active.location ?? 'gym',
        exercises: x.active.exercises.map((e) => ({ ...e, trackWeight: e.trackWeight ?? true })),
      }
    : null;
  return {
    version: 1,
    exercises,
    days,
    sessions: x.sessions,
    active,
    timer: x.timer ?? null,
    settings: {
      restSeconds: x.settings?.restSeconds ?? 90,
      lastBackupAt: x.settings?.lastBackupAt ?? null,
      location: x.settings?.location ?? 'gym',
    },
  };
}
