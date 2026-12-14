import { useState } from 'react';
import { useStore } from '../store';
import { exName, sessionVolume, sortedSessions } from '../logic';
import { fmtDate, fmtKg, fmtNum, fmtTime, plural, setLabel } from '../util';

export function History() {
  const { data, update } = useStore();
  const [openId, setOpenId] = useState<string | null>(null);
  const [editing, setEditing] = useState(false);
  const sessions = sortedSessions(data);
  const open = data.sessions.find((s) => s.id === openId);

  if (open) {
    const idx = data.sessions.indexOf(open);
    const editSet = (ei: number, si: number, field: 'weight' | 'reps', v: string) =>
      update((d) => {
        const n = field === 'weight' ? parseFloat(v.replace(',', '.')) : parseInt(v, 10);
        d.sessions[idx].exercises[ei].sets[si][field] = Number.isFinite(n) && n > 0 ? n : 0;
      });
    const delSet = (ei: number, si: number) =>
      update((d) => {
        const ex = d.sessions[idx].exercises;
        ex[ei].sets.splice(si, 1);
        if (!ex[ei].sets.length) ex.splice(ei, 1);
      });
    const delSession = () => {
      if (!confirm(`Delete the workout from ${fmtDate(open.finishedAt)}? This can't be undone.`)) return;
      update((d) => { d.sessions.splice(idx, 1); });
      setOpenId(null);
    };
    return (
      <div className="screen">
        <div className="row-between">
          <button className="btn ghost" onClick={() => { setOpenId(null); setEditing(false); }}>‹ History</button>
          <button className={'btn small' + (editing ? ' primary' : '')} onClick={() => setEditing(!editing)}>
            {editing ? 'Done' : '✎ Edit'}
          </button>
        </div>
        <h1>{open.dayName}</h1>
        <p className="muted">
          {fmtDate(open.finishedAt)} · {fmtTime(open.finishedAt)}
          {sessionVolume(open) > 0 && <> · <b>{fmtKg(sessionVolume(open))}</b> lifted</>}
        </p>
        {open.exercises.map((e, ei) => (
          <section key={e.exerciseId + ei} className="card">
            <h3>{exName(data, e.exerciseId) || e.name}</h3>
            {e.sets.map((s, si) =>
              editing ? (
                <div key={`${si}-${s.weight}-${s.reps}-${e.sets.length}`} className="hist-edit">
                  <span>Set {si + 1}</span>
                  <input inputMode="decimal" aria-label="kg" defaultValue={s.weight ? fmtNum(s.weight) : ''} placeholder="kg"
                    onBlur={(ev) => editSet(ei, si, 'weight', ev.target.value)} />
                  <input inputMode="numeric" aria-label="reps" defaultValue={s.reps || ''} placeholder="reps"
                    onBlur={(ev) => editSet(ei, si, 'reps', ev.target.value)} />
                  <button className="icon-btn" aria-label="Delete set" onClick={() => delSet(ei, si)}>🗑</button>
                  {s.drops?.length ? <span className="muted small drops-note">Drops: {s.drops.map((x) => `${fmtNum(x.weight)}×${x.reps}`).join(', ')}</span> : null}
                </div>
              ) : (
                <div key={si} className="hist-set"><span>Set {si + 1}</span><b>{setLabel(s)}</b></div>
              ),
            )}
          </section>
        ))}
        {open.exercises.length === 0 && <p className="muted">No sets left in this workout.</p>}
        <button className="btn danger-ghost block" onClick={delSession}>Delete this workout</button>
      </div>
    );
  }

  return (
    <div className="screen">
      <h1>History</h1>
      {sessions.length === 0 && <p className="muted">No workouts yet. Finished workouts show up here.</p>}
      {sessions.map((s) => {
        const sets = s.exercises.reduce((n, e) => n + e.sets.length, 0);
        return (
          <button key={s.id} className="card hist-item" onClick={() => setOpenId(s.id)}>
            <div>
              <strong>{s.dayName}</strong>
              <div className="muted small">{fmtDate(s.finishedAt)}</div>
            </div>
            <div className="muted small right">{sessionVolume(s) > 0 ? fmtKg(sessionVolume(s)) : plural(s.exercises.length, 'exercise')}<br />{plural(sets, 'set')} ›</div>
          </button>
        );
      })}
    </div>
  );
}
