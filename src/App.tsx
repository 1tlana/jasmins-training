import { useState } from 'react';
import { useStore } from './store';
import { startWorkout } from './logic';
import { Home } from './screens/Home';
import { Workout } from './screens/Workout';
import { History } from './screens/History';
import { Progress } from './screens/Progress';
import { EditProgram } from './screens/EditProgram';
import { Settings } from './screens/Settings';
import { RestTimer } from './components/RestTimer';

type Tab = 'home' | 'history' | 'progress' | 'edit' | 'settings';
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: 'home', label: 'Home', icon: '🏠' },
  { id: 'history', label: 'History', icon: '📅' },
  { id: 'progress', label: 'Progress', icon: '📈' },
  { id: 'edit', label: 'Program', icon: '✎' },
  { id: 'settings', label: 'Settings', icon: '⚙︎' },
];

export default function App() {
  const { data, update } = useStore();
  const [tab, setTab] = useState<Tab>('home');
  const [inWorkout, setInWorkout] = useState(() => !!data.active);
  const showWorkout = inWorkout && !!data.active;

  const go = (t: Tab) => {
    setTab(t);
    window.scrollTo(0, 0);
  };

  const onStart = (i: number) => {
    const loc = data.settings.location;
    if (data.active) {
      if (data.active.dayId === data.days[i].id && data.active.location === loc) return setInWorkout(true);
      if (!confirm(`You have a workout in progress. Discard it and start Day ${i + 1} (${loc === 'home' ? 'Home' : 'Gym'}) instead?`)) return;
    }
    update((d) => {
      d.active = startWorkout(d, i, loc);
      d.timer = null;
    });
    setInWorkout(true);
    window.scrollTo(0, 0);
  };

  return (
    <div className={'app' + (data.timer ? ' has-timer' : '') + (showWorkout ? ' no-tabs' : '')}>
      <main>
        {showWorkout ? (
          <Workout onExit={() => { setInWorkout(false); go('home'); }} />
        ) : tab === 'home' ? (
          <Home onStart={onStart} onResume={() => setInWorkout(true)} onBackup={() => go('settings')} />
        ) : tab === 'history' ? (
          <History />
        ) : tab === 'progress' ? (
          <Progress />
        ) : tab === 'edit' ? (
          <EditProgram />
        ) : (
          <Settings />
        )}
      </main>

      <RestTimer raised={!showWorkout} />

      {!showWorkout && (
        <nav className="tabbar">
          {TABS.map((t) => (
            <button key={t.id} className={'tab' + (tab === t.id ? ' on' : '')} onClick={() => go(t.id)}>
              <span className="tab-icon" aria-hidden>{t.icon}</span>
              <span>{t.label}</span>
            </button>
          ))}
        </nav>
      )}
    </div>
  );
}
