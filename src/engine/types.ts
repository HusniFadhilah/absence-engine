export type Lang = 'en' | 'id';
export type L = { en: string; id: string };
export type Evidence = 'A' | 'B' | 'C' | 'D';
export type Kind = 'system' | 'removed' | 'alternative';
export type NodeCategory = 'infrastructure' | 'communication' | 'technology' | 'economy' | 'society' | 'knowledge' | 'environment' | 'biology';
export type EdgeType = 'requires' | 'supports' | 'redundant';
export type Mode = 'never' | 'sudden' | 'gradual' | 'inaccessible' | 'replaced';

export interface SimNode {
  id: string; name: L; desc: L; kind: Kind; category: NodeCategory; evidence: Evidence;
  /** state in the baseline world, (0,1] */ base: number;
  /** adjustment rate per step, [0,1] */ alpha: number;
  x?: number; y?: number;
}
export interface SimEdge {
  id: string; from: string; to: string; weight: number; sign: 1 | -1; type: EdgeType;
  delay: number; evidence: Evidence; note: L; uncertainty?: number;
}
export interface Stage { step: number; label: L }
export interface Claim { level: Evidence; text: L; ref?: string }
export interface Scenario {
  id: string; slug: string; title: L; question: L; description: L;
  category: ScenarioCategory; target: 'phenomenon' | 'knowledge' | 'invention' | 'institution' | 'organism';
  removal: L; modes: Mode[]; scene: SceneKind; stages: Stage[];
  assumptions: L[]; limitations: L[]; claims: Claim[];
  nodes: SimNode[]; edges: SimEdge[]; custom?: boolean; references?: string[];
}
export type ScenarioCategory = 'technology' | 'mathematics' | 'earth' | 'biology' | 'civilization' | 'custom';
export type SceneKind = 'network' | 'moon' | 'city' | 'ecosystem' | 'math' | 'ancient' | 'sleep';

export interface Params {
  mode: Mode; steps: number;
  /** multiplies every dependency weight */ weightScale: number;
  /** multiplies substitute uptake, compensation and substitute adjustment rate; 0 = no adaptation */ adaptation: number;
  edgeWeights: Record<string, number>;
  seed: number; uncertaintyScale: number; runs: number;
}
export interface Metrics {
  retention: number; disruption: number; adaptation: number; recovery: number; strong: number;
  byCategory: Partial<Record<NodeCategory, number>>;
}
export interface Run { ids: string[]; states: number[][]; metrics: Metrics[] }
