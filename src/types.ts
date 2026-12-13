/** An exercise in your library. History is linked to `id`, never to the name. */
export interface Exercise { id: string; name: string }

/** One exercise slot in a day of your program. */
export interface ProgramItem {
  uid: string;
  exerciseId: string;
  sets: number;
  reps: number;
  side: string; // "", "each leg", "each side", "each arm"
  note: string;
}

export interface Day { id: string; name: string; items: ProgramItem[] }

/** A set while you're training (text so inputs feel natural). */
export interface LiveSet { weight: string; reps: string; done: boolean }
export interface LiveExercise {
  exerciseId: string;
  targetReps: number;
  side: string;
  note: string;
  sets: LiveSet[];
}
export interface ActiveWorkout { dayId: string; startedAt: number; exercises: LiveExercise[] }

/** A saved set. */
export interface DoneSet { weight: number; reps: number }
export interface SessionExercise { exerciseId: string; name: string; sets: DoneSet[] }
export interface Session {
  id: string;
  dayId: string;
  dayName: string;
  startedAt: number;
  finishedAt: number;
  exercises: SessionExercise[];
}

export interface Settings { restSeconds: number; lastBackupAt: number | null }

export interface AppData {
  version: 1;
  exercises: Record<string, Exercise>;
  days: Day[];
  sessions: Session[];
  active: ActiveWorkout | null;
  timer: { endsAt: number; total: number } | null;
  settings: Settings;
}
