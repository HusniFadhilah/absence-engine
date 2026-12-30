import { monteCarlo, sensitivity } from './montecarlo';
import type { Params, Scenario } from './types';

self.onmessage = (e: MessageEvent<{ id: number; scenario: Scenario; params: Params }>) => {
  const { id, scenario, params } = e.data;
  try {
    self.postMessage({ id, mc: monteCarlo(scenario, params), sens: sensitivity(scenario, params) });
  } catch (err) {
    self.postMessage({ id, error: String(err) });
  }
};
