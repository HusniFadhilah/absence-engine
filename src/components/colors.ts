import { condition } from '@/engine/engine';
import type { SimNode } from '@/engine/types';
export const COLORS = { removed: '#64748B', strong: '#F87171', moderate: '#FBBF24', stable: '#34D399', adapting: '#34D399', alternative: '#8B5CF6', selected: '#3B82F6' } as const;
/** icon per state so colour is never the only cue */
export const ICONS = { removed: '✕', strong: '▼', moderate: '!', stable: '●', adapting: '▲', alternative: '◇' } as const;
export const colorOf = (n: SimNode, x: number) => COLORS[condition(n, x)];
