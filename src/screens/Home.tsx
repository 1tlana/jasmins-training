import { useStore } from '../store';
import { APP_NAME, BACKUP_REMINDER_DAYS } from '../config';
import { itemsFor, LOCATION_LABEL, nextDayIndex, sortedSessions } from '../logic';
import { LocationToggle } from '../components/LocationToggle';
import { agoLabel, daysAgo, fmtDate } from '../util';

export function Home({ onStart, onResume, onBackup }: { onStart: (i: number) => void; onResume: () => void; onBackup: () => void }) {
  const { data, update } = useStore();
  const loc = data.settings.location;
  const next = nextDayIndex(data);
  const last = sortedSessions(data)[0];
  const activeIdx = data.active ? data.days.findIndex((d) => d.id === data.active!.dayId) : -1;
  const lb = data.settings.lastBackupAt;
  const needBackup = data.sessions.length > 0 && (lb === null || daysAgo(lb) >= BACKUP_REMINDER_DAYS);

  return (
    <div className="screen">
      <header className="hero">
        <h1>{APP_NAME}</h1>
        <p className="muted">{fmtDate(Date.now())}</p>
      </header>

      {needBackup && (
        <button className="banner" onClick={onBackup}>
          💾 {lb === null ? "You haven't backed up yet." : `Last backup was ${agoLabel(lb)}.`} Tap to back up now.
        </button>
      )}

      {data.active && (
        <div className="card resume">
          <div>
            <strong>Workout in progress</strong>
            <div className="muted">
              {activeIdx >= 0 ? `Day ${activeIdx + 1} · ${data.days[activeIdx].name}` : 'Workout'} · {LOCATION_LABEL[data.active.location]}
            </div>
          </div>
          <button className="btn primary" onClick={onResume}>Resume</button>
        </div>
      )}

      <h2 className="section-title">Where are you training?</h2>
      <LocationToggle value={loc} onChange={(l) => update((d) => { d.settings.location = l; })} />

      <h2 className="section-title">Pick today's day</h2>
      <div className="day-list">
        {data.days.map((d, i) => (
          <button key={d.id} className={'day-btn' + (i === next ? ' next' : '')} onClick={() => onStart(i)}>
            <span className="day-num">Day {i + 1}</span>
            <span className="day-name">{d.name}</span>
            <span className="day-meta">
              {itemsFor(d, loc).length} {loc === 'home' ? 'home ' : ''}exercises
              {i === next && <span className="badge">Up next</span>}
            </span>
          </button>
        ))}
      </div>

      <p className="muted center small">
        {last ? `Last workout: ${last.dayName}, ${agoLabel(last.finishedAt)}` : 'No workouts yet. Pick Day 1 to get started!'}
      </p>
    </div>
  );
}
