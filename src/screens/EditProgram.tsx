import { useState } from 'react';
import { useStore } from '../store';
import { exName, LOCATION_LABEL } from '../logic';
import { LocationToggle } from '../components/LocationToggle';
import type { DropMode, Location, ProgramItem } from '../types';
import { uid } from '../util';
import { Modal } from '../components/Modal';

type PickerMode = { kind: 'add' } | { kind: 'swap'; index: number } | { kind: 'rename'; exerciseId: string };

const SIDES = ['', 'each leg', 'each side', 'each arm'];

export function EditProgram() {
  const { data, update } = useStore();
  const [dayIdx, setDayIdx] = useState(0);
  const [picker, setPicker] = useState<PickerMode | null>(null);
  const [loc, setLoc] = useState<Location>(data.settings.location);
  const day = data.days[dayIdx];
  const key = loc === 'home' ? 'homeItems' : 'items';
  const list = day[key];

  const edit = (fn: (items: ProgramItem[]) => void) =>
    update((d) => {
      fn(d.days[dayIdx][key]);
    });

  const move = (i: number, dir: -1 | 1) =>
    edit((items) => {
      const j = i + dir;
      if (j < 0 || j >= items.length) return;
      [items[i], items[j]] = [items[j], items[i]];
    });

  const remove = (i: number) => {
    if (!confirm(`Remove ${exName(data, list[i].exerciseId)} from Day ${dayIdx + 1} (${LOCATION_LABEL[loc]})? Its history is kept.`)) return;
    edit((items) => {
      items.splice(i, 1);
    });
  };

  return (
    <div className="screen">
      <h1>Edit program</h1>
      {data.active && <p className="banner static">You have a workout in progress. Changes apply from your next workout.</p>}

      <LocationToggle value={loc} onChange={setLoc} />

      <div className="chips">
        {data.days.map((d, i) => (
          <button key={d.id} className={'chip' + (i === dayIdx ? ' on' : '')} onClick={() => setDayIdx(i)}>
            Day {i + 1}
          </button>
        ))}
      </div>

      <label className="field">
        <span>Day {dayIdx + 1} name</span>
        <input
          value={day.name}
          onChange={(e) => update((d) => { d.days[dayIdx].name = e.target.value; })}
        />
      </label>

      <h2 className="section-title">{LOCATION_LABEL[loc]} exercises</h2>
      {list.length === 0 && <p className="muted">No {LOCATION_LABEL[loc].toLowerCase()} exercises for this day yet.</p>}
      {list.map((it, i) => (
        <section key={it.uid} className="card edit-card">
          <div className="edit-top">
            <h3>{exName(data, it.exerciseId)}</h3>
            <div className="order-btns">
              <button className="icon-btn" aria-label="Move up" disabled={i === 0} onClick={() => move(i, -1)}>▲</button>
              <button className="icon-btn" aria-label="Move down" disabled={i === list.length - 1} onClick={() => move(i, 1)}>▼</button>
            </div>
          </div>

          <div className="edit-row">
            <label className="field mini">
              <span>Sets</span>
              <input
                inputMode="numeric"
                value={it.sets || ''}
                onChange={(e) => edit((items) => { items[i].sets = Math.min(20, parseInt(e.target.value, 10) || 0); })}
                onBlur={() => edit((items) => { if (!items[i].sets) items[i].sets = 1; })}
              />
            </label>
            <label className="field mini">
              <span>Reps</span>
              <input
                inputMode="numeric"
                value={it.reps || ''}
                onChange={(e) => edit((items) => { items[i].reps = Math.min(999, parseInt(e.target.value, 10) || 0); })}
                onBlur={() => edit((items) => { if (!items[i].reps) items[i].reps = 1; })}
              />
            </label>
            <label className="field grow">
              <span>Per side?</span>
              <select value={it.side} onChange={(e) => edit((items) => { items[i].side = e.target.value; })}>
                {SIDES.map((s) => <option key={s} value={s}>{s || 'No'}</option>)}
              </select>
            </label>
          </div>

          <label className="check">
            <input
              type="checkbox"
              checked={it.trackWeight !== false}
              onChange={(e) => edit((items) => { items[i].trackWeight = e.target.checked; })}
            />
            <span>Track weight (kg)</span>
            <span className="muted small">Untick for bodyweight or bands</span>
          </label>

          {it.trackWeight !== false && (
            <div className="edit-row">
              <label className="field grow">
                <span>Drop set</span>
                <select
                  value={it.dropSet ?? 'off'}
                  onChange={(e) => edit((items) => {
                    items[i].dropSet = e.target.value as DropMode;
                    if (!items[i].drops) items[i].drops = 2;
                  })}
                >
                  <option value="off">No</option>
                  <option value="last">Last set only</option>
                  <option value="all">Every set</option>
                </select>
              </label>
              {(it.dropSet ?? 'off') !== 'off' && (
                <label className="field mini">
                  <span>Drops</span>
                  <select
                    value={it.drops ?? 2}
                    onChange={(e) => edit((items) => { items[i].drops = Number(e.target.value); })}
                  >
                    {[1, 2, 3, 4].map((n) => <option key={n} value={n}>{n}</option>)}
                  </select>
                </label>
              )}
            </div>
          )}

          <label className="field">
            <span>Note</span>
            <input
              value={it.note}
              placeholder="e.g. warm up, slow negatives"
              onChange={(e) => edit((items) => { items[i].note = e.target.value; })}
            />
          </label>

          <div className="edit-actions">
            <button className="btn small" onClick={() => setPicker({ kind: 'swap', index: i })}>⇄ Swap</button>
            <button className="btn small ghost" onClick={() => setPicker({ kind: 'rename', exerciseId: it.exerciseId })}>✎ Rename</button>
            <button className="btn small danger-ghost" onClick={() => remove(i)}>Delete</button>
          </div>
        </section>
      ))}

      <button className="btn primary big block" onClick={() => setPicker({ kind: 'add' })}>+ Add exercise</button>

      {picker && <ExercisePicker mode={picker} dayIdx={dayIdx} loc={loc} onClose={() => setPicker(null)} />}
    </div>
  );
}

function ExercisePicker({ mode, dayIdx, loc, onClose }: { mode: PickerMode; dayIdx: number; loc: Location; onClose: () => void }) {
  const { data, update } = useStore();
  const [text, setText] = useState(mode.kind === 'rename' ? exName(data, mode.exerciseId) : '');
  const q = text.trim().toLowerCase();
  const library = Object.values(data.exercises)
    .filter((e) => !q || e.name.toLowerCase().includes(q))
    .sort((a, b) => a.name.localeCompare(b.name));
  const exact = Object.values(data.exercises).find((e) => e.name.toLowerCase() === q);

  const use = (exerciseId: string) => {
    update((d) => {
      const items = d.days[dayIdx][loc === 'home' ? 'homeItems' : 'items'];
      if (mode.kind === 'swap') items[mode.index].exerciseId = exerciseId;
      else if (mode.kind === 'add')
        items.push({ uid: uid(), exerciseId, sets: 3, reps: 10, side: '', note: '', trackWeight: loc !== 'home' });
    });
    onClose();
  };

  const createNew = () => {
    const name = text.trim();
    if (!name) return;
    const id = uid();
    update((d) => {
      d.exercises[id] = { id, name };
    });
    use(id);
  };

  if (mode.kind === 'rename') {
    return (
      <Modal title="Rename exercise" onClose={onClose}>
        <p className="muted small">Use this to fix a typo or tweak the name. History stays with it, on every day it appears. To change to a different exercise, use Swap instead.</p>
        <input className="text-input" autoFocus value={text} onChange={(e) => setText(e.target.value)} />
        <div className="modal-actions">
          <button className="btn ghost" onClick={onClose}>Cancel</button>
          <button
            className="btn primary"
            disabled={!text.trim()}
            onClick={() => {
              update((d) => { d.exercises[mode.exerciseId].name = text.trim(); });
              onClose();
            }}
          >
            Save name
          </button>
        </div>
      </Modal>
    );
  }

  return (
    <Modal title={mode.kind === 'swap' ? 'Swap exercise' : 'Add exercise'} onClose={onClose}>
      <p className="muted small">
        Type a new exercise (it starts with fresh history), or pick one you've done before to bring its history back.
        {mode.kind === 'swap' && ' The old exercise keeps its history.'}
      </p>
      <input className="text-input" autoFocus placeholder="e.g. Bulgarian split squat" value={text} onChange={(e) => setText(e.target.value)} />
      {q && !exact && (
        <button className="btn primary block" onClick={createNew}>+ Create “{text.trim()}”</button>
      )}
      <div className="picker-list">
        {library.map((e) => (
          <button key={e.id} className="picker-item" onClick={() => use(e.id)}>{e.name}</button>
        ))}
        {library.length === 0 && <p className="muted small center">No matching exercises yet.</p>}
      </div>
    </Modal>
  );
}
