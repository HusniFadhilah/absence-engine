# Adding a scenario

## In the app
Open **Builder**, add nodes, connect them, validate, run, then save or export JSON. Custom scenarios hold one language of text and are labelled as unreviewed.

## In the code
1. Copy the shape of an entry in `src/data/tech.ts` and use the helpers in `src/data/dsl.ts`:

```ts
export const gps = scenario({
  slug: 'gps', category: 'technology', target: 'invention', scene: 'network', stages: temporal,
  modes: ['never', 'sudden'],
  title: l('GPS', 'GPS'),
  question: l('…', '…'), description: l('…', '…'), removal: l('…', '…'),
  assumptions: [l('…', '…')], limitations: [l('…', '…')],
  claims: [{ level: 'C', text: l('…', '…') }],
  nodes: [
    node('gps', 'x', 'inf', 'B', 1, 1, l('Satellite positioning', 'Pemosisian satelit'), l('…', '…')),
    node('nav', 's', 'tec', 'C', 0.9, 0.4, l('Navigation', 'Navigasi'), l('…', '…')),
    node('maps', 'a', 'tec', 'C', 0.3, 0.1, l('Maps and beacons', 'Peta dan suar'), l('…', '…')),
  ],
  edges: [
    link('gps', 'nav', 0.8, 'req', 'B', 0, l('…', '…')),
    link('nav', 'maps', 0.6, 'neg', 'C', 1, l('…', '…')),   // unmet need grows the substitute
    link('maps', 'nav', 0.4, 'sup', 'C', 0, l('…', '…')),
  ],
});
```

2. Add it to `FLAGSHIPS` in `src/data/library.ts`, using the same slug as its library row. The library, overview page and laboratory then treat it as functional.
3. Scenes: `network`, `moon`, `city`, `ecosystem`, `math`, `ancient`, `sleep` (`src/components/Scene3D.tsx`). Some scenes read particular node ids; missing ids fall back to the baseline look.
4. Add a reference to `src/data/refs.ts` only after opening the source.
5. Run `npm test`. The tests check every flagship for validity, bounds and determinism. One test expects adaptation not to lower retention; if a scenario's substitute really does burden the system (as in the sleep scenario), say so in its limitations and test it explicitly.
