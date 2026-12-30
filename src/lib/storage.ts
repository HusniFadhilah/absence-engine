import { validateScenario } from '@/engine/schema';
import type { Scenario } from '@/engine/types';
import type { Config } from './config';

export interface Experiment { id: string; name: string; scenarioSlug: string; createdAt: number; config: Config; retention: number }

function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open('absence-engine', 1);
    req.onupgradeneeded = () => {
      req.result.createObjectStore('scenarios', { keyPath: 'id' });
      req.result.createObjectStore('experiments', { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
async function tx<T>(store: 'scenarios' | 'experiments', mode: IDBTransactionMode, fn: (s: IDBObjectStore) => IDBRequest<T>): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const t = db.transaction(store, mode), req = fn(t.objectStore(store));
    t.oncomplete = () => { db.close(); resolve(req.result); };
    t.onerror = () => { db.close(); reject(t.error); };
  });
}
export const listScenarios = () => tx<Scenario[]>('scenarios', 'readonly', (s) => s.getAll());
export async function loadScenario(id: string) {
  const raw = await tx<unknown>('scenarios', 'readonly', (s) => s.get(id));
  return raw ? (validateScenario(raw).scenario ?? (raw as Scenario)) : undefined;
}
export const saveScenario = (x: Scenario) => tx('scenarios', 'readwrite', (s) => s.put(x));
export const deleteScenario = (id: string) => tx('scenarios', 'readwrite', (s) => s.delete(id));
export const listExperiments = () => tx<Experiment[]>('experiments', 'readonly', (s) => s.getAll());
export const saveExperiment = (x: Experiment) => tx('experiments', 'readwrite', (s) => s.put(x));
export const deleteExperiment = (id: string) => tx('experiments', 'readwrite', (s) => s.delete(id));

export function readJSON<T>(key: string, fallback: T): T {
  try { const v = localStorage.getItem(key); return v ? (JSON.parse(v) as T) : fallback; } catch { return fallback; }
}
export function writeJSON(key: string, value: unknown) { try { localStorage.setItem(key, JSON.stringify(value)); } catch {} }
export function visit(slug: string) {
  writeJSON('ae.history', [slug, ...readJSON<string[]>('ae.history', []).filter((s) => s !== slug)].slice(0, 12));
}
