# The Absence Engine

**What if something never existed?** A browser laboratory for counterfactual experiments: remove one thing from a small causal model and watch what depends on it change.

The outputs are model-derived illustrations. They are not measurements or forecasts.

## Run it

Requires Node.js 22 or newer.

```bash
npm install
npm run dev        # http://localhost:3000
npm run build      # static site in out/
npm run preview    # serves out/ on http://localhost:4173 (needs python3)
```

No server, database, account or API key is needed.

## Test

```bash
npm run typecheck
npm test                       # engine unit tests (Vitest)
npx playwright install chromium
npm run build && npm run test:e2e   # browser tests, desktop and phone viewport
```

Set `CHROMIUM_PATH` to use an already installed Chromium.

## Layout

| Path | Contents |
| --- | --- |
| `src/engine` | simulation, graph analysis, Monte Carlo, validation, Web Worker |
| `src/data` | 10 modelled scenarios, the 50-entry library, references |
| `src/components` | laboratory, causal graph, timeline, 3D scenes, builder |
| `src/app` | routes: Home, Scenarios, Scenario overview, Laboratory, Parallel Worlds, Reconstruct, Builder, Saved, Methodology, About |
| `src/lib` | English/Indonesian text, storage, export |
| `tests`, `e2e` | unit and browser tests |

See [methodology](docs/METHODOLOGY.md), [adding scenarios](docs/SCENARIO_GUIDE.md), [deployment](docs/DEPLOYMENT.md) and the [report](REPORT.md).
