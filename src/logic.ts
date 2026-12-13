import type { ActiveWorkout, AppData, DoneSet, Session } from './types';
import { fmtNum, parseReps, parseWeight, uid } from './util';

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

export function topWeightHistory(d: AppData, exerciseId: string) {
  const pts: { date: number; top: number; reps: number }[] = [];
  for (const s of [...d.sessions].sort((a, b) => a.finishedAt - b.finishedAt)) {
    const e = s.exercises.find((x) => x.exerciseId === exerciseId && x.sets.length);
    if (!e) continue;
    const top = e.sets.reduce((a, b) => (b.weight > a.weight || (b.weight === a.weight && b.reps > a.reps) ? b : a));
    pts.push({ date: s.finishedAt, top: top.weight, reps: top.reps });
  }
  return pts;
}

export function nextDayIndex(d: AppData): number {
  const last = sortedSessions(d)[0];
  if (!last || !d.days.length) return 0;
  const i = d.days.findIndex((x) => x.id === last.dayId);
  return i < 0 ? 0 : (i + 1) % d.days.length;
}

export function startWorkout(d: AppData, dayIndex: number): ActiveWorkout {
  const day = d.days[dayIndex];
  return {
    dayId: day.id,
    startedAt: Date.now(),
    exercises: day.items.map((it) => {
      const last = lastSets(d, it.exerciseId) ?? [];
      return {
        exerciseId: it.exerciseId,
        targetReps: it.reps,
        side: it.side,
        note: it.note,
        sets: Array.from({ length: it.sets }, (_, i) => {
          const prev = last[i] ?? last[last.length - 1];
          return { weight: prev && prev.weight ? fmtNum(prev.weight) : '', reps: '', done: false };
        }),
      };
    }),
  };
}

/** Turns the in-progress workout into a saved session (only ticked sets are kept). */
export function toSession(d: AppData, w: ActiveWorkout): Session {
  const dayIdx = d.days.findIndex((x) => x.id === w.dayId);
  const day = d.days[dayIdx];
  return {
    id: uid(),
    dayId: w.dayId,
    dayName: day ? `Day ${dayIdx + 1} · ${day.name}` : 'Workout',
    startedAt: w.startedAt,
    finishedAt: Date.now(),
    exercises: w.exercises
      .map((e) => ({
        exerciseId: e.exerciseId,
        name: exName(d, e.exerciseId),
        sets: e.sets.filter((s) => s.done).map((s) => ({ weight: parseWeight(s.weight), reps: parseReps(s.reps) })),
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
  return {
    version: 1,
    exercises: x.exercises,
    days: x.days,
    sessions: x.sessions,
    active: x.active ?? null,
    timer: x.timer ?? null,
    settings: { restSeconds: x.settings?.restSeconds ?? 90, lastBackupAt: x.settings?.lastBackupAt ?? null },
  };
}
