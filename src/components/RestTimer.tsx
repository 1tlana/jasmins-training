import { useEffect, useRef, useState } from 'react';
import { useStore } from '../store';
import { ringAlarm } from '../alarm';
import { mmss } from '../util';

/** Uses a saved end time (not a counter), so it stays correct even if the phone locks. */
export function RestTimer({ raised }: { raised: boolean }) {
  const { data, update } = useStore();
  const t = data.timer;
  const [now, setNow] = useState(() => Date.now());
  const [flash, setFlash] = useState(false);
  const fired = useRef<number | null>(null);

  useEffect(() => {
    if (!t) return;
    const tickNow = () => setNow(Date.now());
    tickNow();
    const id = setInterval(tickNow, 250);
    document.addEventListener('visibilitychange', tickNow);
    return () => {
      clearInterval(id);
      document.removeEventListener('visibilitychange', tickNow);
    };
  }, [t]);

  useEffect(() => {
    if (!t || now < t.endsAt || fired.current === t.endsAt) return;
    fired.current = t.endsAt;
    // Don't make noise for a timer that ended ages ago (e.g. app reopened next day).
    if (now - t.endsAt < 5 * 60_000) {
      ringAlarm();
      setFlash(true);
      setTimeout(() => setFlash(false), 2600);
    }
    update((d) => {
      d.timer = null;
    });
  }, [now, t, update]);

  const adjust = (secs: number) =>
    update((d) => {
      if (d.timer) d.timer = { endsAt: d.timer.endsAt + secs * 1000, total: Math.max(1, d.timer.total + secs) };
    });

  return (
    <>
      {flash && (
        <div className="flash" onClick={() => setFlash(false)}>
          <div>Rest over<br />Next set! 💪</div>
        </div>
      )}
      {t && (() => {
        const left = Math.max(0, Math.ceil((t.endsAt - now) / 1000));
        const pct = Math.min(100, (left / t.total) * 100);
        return (
          <div className={'timer' + (raised ? ' raised' : '')} role="timer" aria-live="off">
            <div className="timer-bar" style={{ width: `${pct}%` }} />
            <button className="btn small ghost" onClick={() => adjust(-15)}>−15s</button>
            <div className="timer-time">
              <span className="small muted">Rest</span>
              <b>{mmss(left)}</b>
            </div>
            <button className="btn small ghost" onClick={() => adjust(15)}>+15s</button>
            <button className="btn small primary" onClick={() => update((d) => { d.timer = null; })}>Skip</button>
          </div>
        );
      })()}
    </>
  );
}
