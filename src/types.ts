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
  /** false for bodyweight / band exercises: only reps are tracked. Missing = true. */
  trackWeight?: boolean;
  /** Drop sets: off, on the last set only, or on every set. Missing = off. */
  dropSet?: DropMode;
  /** How many weight drops after the main set (1–4). */
  drops?: number;
}

export type DropMode = 'off' | 'last' | 'all';

export type Location = 'gym' | 'home';

/** Each day has a gym version (`items`) and a home version (`homeItems`). */
export interface Day { id: string; name: string; items: ProgramItem[]; homeItems: ProgramItem[] }

/** A set while you're training (text so inputs feel natural). */
export interface LiveDrop { weight: string; reps: string }
/** A set while you're training. `drops` = the lighter weights done straight after, with no rest. */
export interface LiveSet { weight: string; reps: string; done: boolean; drops?: LiveDrop[] }
export interface LiveExercise {
  exerciseId: string;
  targetReps: number;
  side: string;
  note: string;
  trackWeight: boolean;
  sets: LiveSet[];
}
export interface ActiveWorkout { dayId: string; location: Location; startedAt: number; exercises: LiveExercise[] }

/** A saved set. */
export interface DoneSet { weight: number; reps: number; drops?: { weight: number; reps: number }[] }
export interface SessionExercise { exerciseId: string; name: string; sets: DoneSet[] }
export interface Session {
  id: string;
  dayId: string;
  dayName: string;
  location?: Location;
  startedAt: number;
  finishedAt: number;
  exercises: SessionExercise[];
}

export interface Settings { restSeconds: number; lastBackupAt: number | null; location: Location }

export interface AppData {
  version: 1;
  exercises: Record<string, Exercise>;
  days: Day[];
  sessions: Session[];
  active: ActiveWorkout | null;
  timer: { endsAt: number; total: number } | null;
  settings: Settings;
}
