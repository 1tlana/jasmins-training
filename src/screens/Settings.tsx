import { useEffect, useRef, useState } from 'react';
import { useStore } from '../store';
import { buildDefaultDays } from '../defaultProgram';
import { isAppData } from '../logic';
import { agoLabel, mmss, plural } from '../util';
import { APP_NAME } from '../config';

export async function exportBackup(data: ReturnType<typeof useStore>['data'], markDone: () => void) {
  const json = JSON.stringify({ app: 'training-tracker', exportedAt: Date.now(), data: { ...data, timer: null } }, null, 2);
  const name = `training-backup-${new Date().toISOString().slice(0, 10)}.json`;
  const file = new File([json], name, { type: 'application/json' });
  // On iPhone this opens the share sheet: choose "Save to Files" (or AirDrop/email it to yourself).
  if (navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file], title: 'Training backup' });
      markDone();
      return;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
    }
  }
  const url = URL.createObjectURL(file);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  markDone();
}

export function Settings() {
  const { data, update, replace } = useStore();
  const fileRef = useRef<HTMLInputElement>(null);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [msg, setMsg] = useState('');

  useEffect(() => {
    navigator.storage?.persisted?.().then(setPersisted).catch(() => {});
  }, []);

  const markBackup = () => update((d) => { d.settings.lastBackupAt = Date.now(); });
  const rest = data.settings.restSeconds;
  const setRest = (s: number) => update((d) => { d.settings.restSeconds = Math.max(15, Math.min(600, s)); });

  const onImport = async (f: File | undefined) => {
    if (!f) return;
    try {
      const parsed = JSON.parse(await f.text());
      const d = parsed && typeof parsed === 'object' && 'data' in parsed ? parsed.data : parsed;
      if (!isAppData(d)) throw new Error('bad');
      if (!confirm(`This backup has ${d.sessions.length} workouts and ${d.days.length} days. Replace everything on this phone with it?`)) return;
      replace(d);
      setMsg('✅ Backup restored.');
    } catch {
      setMsg("❌ That file doesn't look like a backup from this app.");
    } finally {
      if (fileRef.current) fileRef.current.value = '';
    }
  };

  const resetProgram = () => {
    if (!confirm('Reset all 5 days to the original program? Your workout history is kept.')) return;
    update((d) => {
      d.days = buildDefaultDays(d.exercises, d.days.map((x) => x.id));
    });
    setMsg('✅ Program reset to the original.');
  };

  return (
    <div className="screen">
      <h1>Settings</h1>

      <section className="card">
        <h3>Rest timer</h3>
        <p className="muted small">Starts automatically when you tick a set.</p>
        <div className="stepper">
          <button className="btn" onClick={() => setRest(rest - 15)}>−15s</button>
          <b>{mmss(rest)}</b>
          <button className="btn" onClick={() => setRest(rest + 15)}>+15s</button>
        </div>
      </section>

      <section className="card">
        <h3>Backup</h3>
        <p className="muted small">
          Your data lives only on this phone. Export a backup now and then and save it to Files or iCloud Drive.
          <br />Last backup: <b>{data.settings.lastBackupAt ? agoLabel(data.settings.lastBackupAt) : 'never'}</b>
        </p>
        <button className="btn primary block" onClick={() => exportBackup(data, markBackup)}>💾 Export backup</button>
        <button className="btn block" onClick={() => fileRef.current?.click()}>📂 Import backup</button>
        <input ref={fileRef} type="file" accept="application/json,.json" hidden onChange={(e) => onImport(e.target.files?.[0])} />
        {msg && <p className="small">{msg}</p>}
      </section>

      <section className="card">
        <h3>Program</h3>
        <button className="btn danger-ghost block" onClick={resetProgram}>Reset program to original</button>
      </section>

      <p className="muted small center">
        {APP_NAME} · {plural(data.sessions.length, 'workout')} saved
        {persisted !== null && <><br />Storage: {persisted ? 'protected ✓' : 'standard (add to Home Screen for best protection)'}</>}
      </p>
    </div>
  );
}
