# Methodology

## Model
A scenario is a directed, weighted, signed graph. Each node has a state in [0,1], a baseline `b` and an adjustment rate `α`. Nodes are **removed**, **system** (something that depends) or **alternative** (a substitute).

Updates are synchronous and deterministic:

```
x_i(t+1) = clip( x_i(t) + α_i · (F_i(x) − x_i(t)), 0, 1 )
```

For each incoming edge, `d` is the source's relative shortfall below its baseline and `u` its relative surplus above it. Edges may have a delay in steps.

```
core = b · Π(1 − w·d)  [requires]
         · (1 − min(1, Σ w·d))  [supports]
         · (1 − max(w) · Π d)   [redundant: lost only as all sources fail]
F    = core + min(1, comp)·(b − core) + min(1, demand)·(1 − b)
```

`comp` is compensation from surplus in positive sources. `demand` comes from negative edges (unmet need) and, for substitutes, from surplus upstream. The adaptation multiplier scales substitute rates and the help they give. Feedback loops need no special handling because every update is bounded and uses the previous states.

## Absence modes
| Mode | Removed node |
| --- | --- |
| never, sudden | 0 from the start |
| gradual | falls linearly to 0 over 12 steps |
| inaccessible | held at 15 % of baseline |
| replaced | 0, and substitutes start half-developed |

`never` and `sudden` share the arithmetic. They differ in the wording and in the timeline (narrative stages instead of clock time).

## Indicators
* **Retained function**: 100 × (1 − mean shortfall of system nodes).
* **Substitute uptake**: mean surplus of alternative nodes.
* **Strongly affected**: system nodes more than 40 % below baseline.
* **Resilience**: average of (time-averaged retention) and (final retention).

## Uncertainty
Seeded Monte Carlo (mulberry32) in a Web Worker. Each run perturbs weights uniformly by ±10 / 15 / 25 / 40 % for evidence A–D (or the edge's own range), rates by ±30 %, and drops class C edges with probability 5 % and class D with 25 %. A spread slider scales all of these. The band shows the 10th to 90th percentile **of model runs**; it is not a confidence interval. Sensitivity changes one weight at a time by ±20 %.

This covers parameter and part of structural uncertainty. Model-form, data, historical and speculative uncertainty are described in words only.

## Evidence classes
A empirically supported · B model-based · C plausible inference · D speculative.

Classes on nodes and edges are the author's judgement. References in `src/data/refs.ts` support specific claims, not the numeric weights. They were looked up on the date in that file. The Lissauer 2012 entry has no verified DOI and links to an index page.

## Limits
These are small teaching models. Weights, rates and delays were chosen, not fitted or validated against data. Step numbers are not physical time. Regional and social differences are not modelled. Removing knowledge or an invention does not remove the underlying natural or mathematical reality.
