import { useMemo, useState } from 'react';
import { useStore } from '../store';
import { bestE1rm, bestWeight, e1rm, exName, lastSets, LOCATION_LABEL, setVolume, toDoneSet, toSession } from '../logic';
import { unlockAudio } from '../alarm';
import { fmtKg, fmtNum, parseReps, parseWeight } from '../util';
import { Modal } from '../components/Modal';
import type { DoneSet, LiveExercise, LiveSet } from '../types';

const short = (s: { weight: number; reps: number }, trackWeight: boolean) =>
  trackWeight && s.weight ? `${fmtNum(s.weight)}kg×${s.reps}` : `${s.reps} reps`;

export function Workout({ onExit }: { onExit: () => void }) {
  const { data, update } = useStore();
  const w = data.active!;
  const dayIdx = data.days.findIndex((d) => d.id === w.dayId);
  const day = data.days[dayIdx];
  const [finishing, setFinishing] = useState(false);

  const idsKey = w.exercises.map((e) => e.exerciseId).join(',');
  const prev = useMemo(() => {
    const m: Record<string, { last: DoneSet[] | null; best: number; best1rm: number }> = {};
    for (const e of w.exercises)
      m[e.exerciseId] = {
        last: lastSets(data, e.exerciseId),
        best: bestWeight(data, e.exerciseId),
        best1rm: bestE1rm(data, e.exerciseId),
      };
    return m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data.sessions, idsKey]);

  const isPR = (ex: LiveExercise, s: LiveSet) =>
    ex.trackWeight && s.done && prev[ex.exerciseId].best > 0 && parseWeight(s.weight) > prev[ex.exerciseId].best;

  const setField = (ei: number, si: number, field: 'weight' | 'reps', value: string) =>
    update((d) => {
      d.active!.exercises[ei].sets[si][field] = value;
    });
  const setDrop = (ei: number, si: number, di: number, field: 'weight' | 'reps', value: string) =>
    update((d) => {
      d.active!.exercises[ei].sets[si].drops![di][field] = value;
    });

  const tick = (ei: number, si: number) => {
    unlockAudio(); // lets the timer beep later on iPhone
    update((d) => {
      const ex = d.active!.exercises[ei];
      const s = ex.sets[si];
      s.done = !s.done;
      if (s.done) {
        if (!s.reps) s.reps = String(ex.targetReps);
        // Rest only starts after the whole drop set, so tick once you've finished the last drop.
        const secs = d.settings.restSeconds;
        d.timer = { endsAt: Date.now() + secs * 1000, total: secs };
      }
    });
  };

  const addSet = (ei: number) =>
    update((d) => {
      const sets = d.active!.exercises[ei].sets;
      const lastSet = sets[sets.length - 1];
      sets.push({
        weight: lastSet?.weight ?? '',
        reps: '',
        done: false,
        ...(lastSet?.drops ? { drops: lastSet.drops.map((x) => ({ weight: x.weight, reps: '' })) } : {}),
      });
    });
  const removeSet = (ei: number) =>
    update((d) => {
      const sets = d.active!.exercises[ei].sets;
      if (sets.length > 1) sets.pop();
    });
  const addDrop = (ei: number, si: number) =>
    update((d) => {
      const s = d.active!.exercises[ei].sets[si];
      s.drops = [...(s.drops ?? []), { weight: '', reps: '' }];
    });
  const removeDrop = (ei: number, si: number) =>
    update((d) => {
      const s = d.active!.exercises[ei].sets[si];
      s.drops?.pop();
      if (!s.drops?.length) delete s.drops;
    });

  const discard = () => {
    if (!confirm('Discard this workout? Nothing from today will be saved.')) return;
    update((d) => {
      d.active = null;
      d.timer = null;
    });
    onExit();
  };

  return (
    <div className="screen workout">
      <header className="workout-head">
        <button className="btn ghost" onClick={onExit}>‹ Home</button>
        <div className="workout-title">
          <div className="muted small">Day {dayIdx + 1} · {LOCATION_LABEL[w.location]}</div>
          <strong>{day?.name ?? 'Workout'}</strong>
        </div>
        <button className="btn primary" onClick={() => setFinishing(true)}>Finish</button>
      </header>

      {w.exercises.map((ex, ei) => {
        const p = prev[ex.exerciseId];
        const anyPR = ex.sets.some((s) => isPR(ex, s));
        const hasDrops = ex.sets.some((s) => s.drops?.length);
        const doneCount = ex.sets.filter((s) => s.done).length;
        return (
          <section key={ei} className={'card exercise' + (doneCount === ex.sets.length ? ' complete' : '')}>
            <div className="ex-head">
              <h3>
                {exName(data, ex.exerciseId)} {hasDrops && <span className="tag">Drop set</span>} {anyPR && <span className="pr">PR!</span>}
              </h3>
              <div className="target">
                {ex.sets.length} × {ex.targetReps}
                {ex.side && ` ${ex.side}`}
                {ex.trackWeight && p.best > 0 && <span className="muted"> · best {fmtNum(p.best)}kg</span>}
                {ex.trackWeight && p.best1rm > 0 && <span className="muted"> · 1RM {fmtNum(Math.round(p.best1rm))}kg</span>}
              </div>
              {ex.note && <div className="note">{ex.note}</div>}
              {hasDrops && <div className="note">Drop set: do the main set, then each drop straight after with no rest. Tick when you've finished the last drop.</div>}
            </div>

            <div className="set-grid set-labels">
              <span>Set · last</span>
              <span>{ex.trackWeight ? 'kg' : ''}</span>
              <span>Reps</span>
              <span>{ex.trackWeight ? 'e1RM' : ''}</span>
              <span />
            </div>
            {ex.sets.map((s, si) => {
              const last = p.last?.[si];
              const wt = parseWeight(s.weight);
              const repsTyped = parseReps(s.reps);
              const est = e1rm(wt, repsTyped || ex.targetReps);
              return (
                <div key={si} className={'set-block' + (s.done ? ' done' : '') + (s.drops?.length ? ' has-drops' : '')}>
                  <div className="set-grid set-row">
                    <div className="set-info">
                      <strong>{si + 1}</strong>
                      <span className="last">{last ? short(last, ex.trackWeight) : 'new'}</span>
                    </div>
                    {ex.trackWeight ? (
                      <input
                        aria-label={`Set ${si + 1} weight in kg`}
                        inputMode="decimal"
                        placeholder="kg"
                        value={s.weight}
                        onChange={(e) => setField(ei, si, 'weight', e.target.value)}
                      />
                    ) : (
                      <span className="no-weight">no weight</span>
                    )}
                    <input
                      aria-label={`Set ${si + 1} reps`}
                      inputMode="numeric"
                      placeholder={String(ex.targetReps)}
                      value={s.reps}
                      onChange={(e) => setField(ei, si, 'reps', e.target.value)}
                    />
                    <span
                      className={'e1rm' + (repsTyped ? '' : ' guess')}
                      aria-label={est ? `Estimated one rep max ${fmtNum(Math.round(est))} kg` : undefined}
                    >
                      {ex.trackWeight && est ? fmtNum(Math.round(est)) : ''}
                    </span>
                    <button
                      className={'tick' + (s.done ? ' on' : '')}
                      aria-label={s.done ? `Untick set ${si + 1}` : `Tick set ${si + 1}`}
                      onClick={() => tick(ei, si)}
                    >
                      ✓
                    </button>
                  </div>

                  {s.drops?.map((dr, di) => {
                    const lastDrop = last?.drops?.[di];
                    return (
                      <div key={di} className="set-grid set-row drop-row">
                        <div className="set-info">
                          <strong className="drop-label">↓ Drop {di + 1}</strong>
                          <span className="last">{lastDrop ? short(lastDrop, true) : 'new'}</span>
                        </div>
                        <input
                          aria-label={`Set ${si + 1} drop ${di + 1} weight in kg`}
                          inputMode="decimal"
                          placeholder="kg"
                          value={dr.weight}
                          onChange={(e) => setDrop(ei, si, di, 'weight', e.target.value)}
                        />
                        <input
                          aria-label={`Set ${si + 1} drop ${di + 1} reps`}
                          inputMode="numeric"
                          placeholder="reps"
                          value={dr.reps}
                          onChange={(e) => setDrop(ei, si, di, 'reps', e.target.value)}
                        />
                        <span />
                        <span />
                      </div>
                    );
                  })}
                  {s.drops?.length ? (
                    <div className="drop-actions">
                      <button className="link-btn" onClick={() => addDrop(ei, si)}>+ Drop</button>
                      <button className="link-btn" onClick={() => removeDrop(ei, si)}>− Drop</button>
                    </div>
                  ) : null}
                </div>
              );
            })}
            <div className="set-actions">
              <button className="btn small ghost" onClick={() => addSet(ei)}>+ Add set</button>
              {ex.sets.length > 1 && <button className="btn small ghost" onClick={() => removeSet(ei)}>− Remove set</button>}
              {ex.trackWeight && !hasDrops && (
                <button className="btn small ghost" onClick={() => addDrop(ei, ex.sets.length - 1)}>+ Drop set</button>
              )}
            </div>
          </section>
        );
      })}

      <button className="btn primary big block" onClick={() => setFinishing(true)}>Finish workout</button>
      <button className="btn danger-ghost block" onClick={discard}>Discard workout</button>

      {finishing && <FinishSheet onClose={() => setFinishing(false)} onSaved={onExit} isPR={isPR} />}
    </div>
  );
}

function FinishSheet({ onClose, onSaved, isPR }: { onClose: () => void; onSaved: () => void; isPR: (ex: LiveExercise, s: LiveSet) => boolean }) {
  const { data, update } = useStore();
  const w = data.active!;
  const done = w.exercises.flatMap((e) => e.sets.filter((s) => s.done));
  const unticked = w.exercises.reduce((n, e) => n + e.sets.filter((s) => !s.done).length, 0);
  const exercisesDone = w.exercises.filter((e) => e.sets.some((s) => s.done)).length;
  const totalKg = w.exercises.reduce(
    (n, e) => n + e.sets.filter((s) => s.done).reduce((m, s) => m + setVolume(toDoneSet(s, e.trackWeight)), 0),
    0,
  );
  const prs = w.exercises
    .filter((e) => e.sets.some((s) => isPR(e, s)))
    .map((e) => {
      const top = Math.max(...e.sets.filter((s) => s.done).map((s) => parseWeight(s.weight)));
      return `${exName(data, e.exerciseId)}: ${fmtNum(top)}kg`;
    });
  const mins = Math.max(1, Math.round((Date.now() - w.startedAt) / 60000));

  const save = () => {
    update((d) => {
      d.sessions.push(toSession(d, d.active!));
      d.active = null;
      d.timer = null;
    });
    onSaved();
  };

  return (
    <Modal title="Finish workout" onClose={onClose}>
      {totalKg > 0 && (
        <div className="volume">
          <span>You lifted</span>
          <b>{fmtKg(totalKg)}</b>
          <span className="small">today (weight × reps, drops included)</span>
        </div>
      )}
      <div className="summary">
        <div className="stat"><b>{exercisesDone}</b><span>{exercisesDone === 1 ? 'exercise' : 'exercises'}</span></div>
        <div className="stat"><b>{done.length}</b><span>{done.length === 1 ? 'set' : 'sets'}</span></div>
        <div className="stat"><b>{mins}</b><span>{mins === 1 ? 'minute' : 'minutes'}</span></div>
      </div>
      {prs.length > 0 && (
        <div className="pr-list">
          <strong>🏆 New personal bests</strong>
          <ul>{prs.map((p) => <li key={p}>{p}</li>)}</ul>
        </div>
      )}
      {done.length === 0 ? (
        <p className="warn">You haven't ticked any sets yet, so there's nothing to save.</p>
      ) : (
        unticked > 0 && <p className="warn">{unticked} set{unticked > 1 ? 's are' : ' is'} not ticked. Only ticked sets will be saved. Save anyway?</p>
      )}
      <div className="modal-actions">
        <button className="btn ghost" onClick={onClose}>Keep training</button>
        <button className="btn primary" disabled={done.length === 0} onClick={save}>Save workout</button>
      </div>
    </Modal>
  );
}
