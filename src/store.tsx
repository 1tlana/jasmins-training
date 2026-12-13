import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { get, set } from 'idb-keyval';
import type { AppData } from './types';
import { makeDefaultData } from './defaultProgram';
import { migrate } from './logic';

const KEY = 'training-data-v1';

interface Store {
  data: AppData;
  /** Change data by editing a copy: update(d => { d.x = 1 }) */
  update: (fn: (draft: AppData) => void) => void;
  replace: (d: AppData) => void;
}

const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [data, setData] = useState<AppData | null>(null);

  useEffect(() => {
    get<AppData>(KEY)
      .then((d) => setData(d ? migrate(d) : makeDefaultData()))
      .catch(() => setData(makeDefaultData()));
    // Ask the phone to keep our data even when storage runs low.
    navigator.storage?.persist?.().catch(() => {});
  }, []);

  // Save on every change (this is the autosave).
  useEffect(() => {
    if (data) set(KEY, data).catch((e) => console.error('Save failed', e));
  }, [data]);

  const update = useCallback((fn: (draft: AppData) => void) => {
    setData((prev) => {
      if (!prev) return prev;
      const next = structuredClone(prev);
      fn(next);
      return next;
    });
  }, []);
  const replace = useCallback((d: AppData) => setData(migrate(d)), []);

  if (!data) return <div className="loading">Loading…</div>;
  return <Ctx.Provider value={{ data, update, replace }}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('useStore outside StoreProvider');
  return s;
}
