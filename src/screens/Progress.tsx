import { useState } from 'react';
import { CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { useStore } from '../store';
import { topWeightHistory } from '../logic';
import { fmtDate, fmtNum, fmtShort } from '../util';

export function Progress() {
  const { data } = useStore();
  const withHistory = Object.values(data.exercises)
    .map((e) => ({ ...e, pts: topWeightHistory(data, e.id) }))
    .filter((e) => e.pts.length)
    .sort((a, b) => a.name.localeCompare(b.name));
  const [selId, setSelId] = useState<string>('');
  const [metric, setMetric] = useState<'top' | 'e1rm' | 'volume'>('top');
  const sel = withHistory.find((e) => e.id === selId) ?? withHistory[0];

  if (!sel) {
    return (
      <div className="screen">
        <h1>Progress</h1>
        <p className="muted">Finish a workout and your progress charts will appear here.</p>
      </div>
    );
  }

  // Bodyweight / band exercises have no weight, so chart the most reps instead.
  const byReps = sel.pts.every((p) => p.top === 0);
  const unit = byReps ? 'reps' : 'kg';
  const m = byReps ? 'reps' : metric;
  const pick = (p: (typeof sel.pts)[number]) =>
    m === 'reps' ? p.maxReps : m === 'e1rm' ? Math.round(p.e1rm) : m === 'volume' ? Math.round(p.volume) : p.top;
  const pts = sel.pts.map((p) => ({ ...p, label: fmtShort(p.date), value: pick(p) }));
  const TITLES = { reps: 'Most reps in a set per workout', top: 'Top weight per workout (kg)', e1rm: 'Estimated 1 rep max per workout (kg)', volume: 'Total kg lifted per workout (weight × reps)' };
  const show = (n: number) => (m === 'volume' ? n.toLocaleString() : fmtNum(n));
  const NAMES = { reps: 'Most reps', top: 'Top weight', e1rm: 'Est. 1RM', volume: 'Total lifted' };
  const best = Math.max(...pts.map((p) => p.value));
  const first = pts[0].value;
  const latest = pts[pts.length - 1].value;

  return (
    <div className="screen">
      <h1>Progress</h1>
      <label className="field">
        <span>Exercise</span>
        <select value={sel.id} onChange={(e) => setSelId(e.target.value)}>
          {withHistory.map((e) => <option key={e.id} value={e.id}>{e.name}</option>)}
        </select>
      </label>

      {!byReps && (
        <div className="segmented mini" role="radiogroup" aria-label="Chart">
          {(['top', 'e1rm', 'volume'] as const).map((k) => (
            <button key={k} role="radio" aria-checked={metric === k} className={metric === k ? 'on' : ''} onClick={() => setMetric(k)}>
              {{ top: 'Top weight', e1rm: 'Est. 1RM', volume: 'Total kg' }[k]}
            </button>
          ))}
        </div>
      )}

      <div className="summary">
        <div className="stat"><b>{show(best)}</b><span>best {m === 'top' ? unit : NAMES[m].toLowerCase()}</span></div>
        <div className="stat"><b>{show(latest)}</b><span>latest</span></div>
        <div className="stat"><b>{latest - first >= 0 ? '+' : ''}{show(latest - first)}</b><span>since start</span></div>
      </div>

      <div className="card chart">
        <div className="small muted">{TITLES[m]}</div>
        <ResponsiveContainer width="100%" height={240}>
          <LineChart data={pts} margin={{ top: 12, right: 12, bottom: 0, left: -12 }}>
            <CartesianGrid stroke="#F3E3C3" vertical={false} />
            <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#6B5643' }} tickLine={false} axisLine={{ stroke: '#E0AC4B' }} />
            <YAxis tick={{ fontSize: 12, fill: '#6B5643' }} tickLine={false} axisLine={false} domain={['auto', 'auto']} allowDecimals />
            <Tooltip
              formatter={(v) => [`${Number(v).toLocaleString()} ${unit}`, NAMES[m]]}
              contentStyle={{ borderRadius: 10, border: '1px solid #E0AC4B', background: '#FBF7EE' }}
            />
            <Line type="monotone" dataKey="value" stroke="#B8862B" strokeWidth={3} dot={{ r: 4, fill: '#B8862B' }} isAnimationActive={false} />
          </LineChart>
        </ResponsiveContainer>
      </div>

      <h2 className="section-title">Recent</h2>
      {[...pts].reverse().slice(0, 10).map((p) => (
        <div key={p.date} className="hist-set">
          <span>{fmtDate(p.date)}</span>
          <b>{byReps ? `${p.maxReps} reps` : `${fmtNum(p.top)}kg × ${p.reps}`}</b>
        </div>
      ))}
    </div>
  );
}
