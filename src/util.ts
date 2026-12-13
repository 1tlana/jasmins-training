import type { DoneSet } from './types';

export function uid(): string {
  if (typeof crypto !== 'undefined' && 'randomUUID' in crypto) return crypto.randomUUID();
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

export const fmtDate = (t: number) =>
  new Date(t).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
export const fmtShort = (t: number) => new Date(t).toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
export const fmtTime = (t: number) => new Date(t).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
export const fmtNum = (n: number) => (Number.isInteger(n) ? String(n) : String(Math.round(n * 100) / 100));
export const daysAgo = (t: number) => Math.floor((Date.now() - t) / 86_400_000);
export const agoLabel = (t: number) => {
  const d = daysAgo(t);
  return d === 0 ? 'today' : d === 1 ? 'yesterday' : `${d} days ago`;
};
export const setLabel = (s: DoneSet) => (s.weight ? `${fmtNum(s.weight)}kg × ${s.reps}` : `${s.reps} reps`);
export const parseWeight = (s: string) => {
  const n = parseFloat(s.replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : 0;
};
export const parseReps = (s: string) => {
  const n = parseInt(s, 10);
  return Number.isFinite(n) && n > 0 ? n : 0;
};
export const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;
export const mmss = (secs: number) => `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
