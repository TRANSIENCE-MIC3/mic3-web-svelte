# Chart engine

One IAMC chart engine for **MIC3** and **IAM PARIS**, built to the rewrite blueprint in
`IAMPARIS/i2amparis-frontend/docs/chart-engine/07-rewrite-blueprint.md`. Code: `src/lib/charts/`.
Demo: `/showcase` (gallery, site theme) and `/maker` (full-screen spec editor, Studio theme).

## Pipeline

```
Source ─adapter→ IamcFrame ─loader (cache · dedupe · abort · pool)→ IamcFrame
       ─transforms (pure, per series)→ IamcFrame ─encoding (auto → concrete)→ ChartModel ─registry→ renderer
```

| Layer      | File                               | Notes                                                                                                                                                                                                                                                                                                                                             |
| ---------- | ---------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Frame      | `frame/types.ts`, `frame/frame.ts` | `IamcPoint` is always long; `year` is a number, `null` means missing and `0` is a real zero. `toWide` / `toCsv` are derived views (findings A1, A2, A9).                                                                                                                                                                                          |
| Adapters   | `adapters/adapters.ts`             | `fromResultsApi` (`modelName → model`, years sent as a string, zero padding past a model's horizon becomes `null`), `fromIamcWide`, `fromIamcLong`, `parseCsv`, `fromRaw` (detects the format). Every repair is reported as a `Check`.                                                                                                            |
| Loader     | `query/loader.ts`                  | `createLoader({ client, datasets })`. The cache key is the normalised request (`years` excluded: it is a transform). In-flight requests are deduped; a request is aborted only when every caller has gone. Concurrency limit; a series-count caveat replaces the silent 1000-row cut (A10). The IAM PARIS API client plugs in as `ResultsClient`. |
| Transforms | `transforms/transforms.ts`         | `yearRange`, `interpolate`, `dropEmptyYears`, `aggregate` (with a band), `indexTo`, `shareOf`, `changeInShare`, `diffVs`, `cumulative`, `convertUnit`, `threshold`. Each works per series; a failing step is reported and skipped (B1–B6, A8).                                                                                                    |
| Spec       | `spec/types.ts`, `spec/migrate.ts` | `ChartSpec` v2: source / query / transforms / chart{type, encoding, options} / display / annotations. `'auto'` is a saved value (A6, A11). `migrateSpec` takes an IAM PARIS v1 config (object or string) or a v2 spec and returns v2.                                                                                                             |
| Encoding   | `encoding/encoding.ts`             | A series is **every** varying dimension (A3). Colour, dash and facet are parts of that identity; `resolveYear` never picks a year without data (A5); `createLabelFormatter` strips `A\|B\|…` prefixes.                                                                                                                                            |
| Model      | `model/model.ts`                   | `buildChartModel` → panels, rows, series (key-safe `s0…`), colours, dashes, a shared y domain, legend. `buildScatter` pairs two variables.                                                                                                                                                                                                        |
| Registry   | `registry/types.ts`                | `line · area · column · bar · band · scatter · heatmap · table`. Each declares `accepts(frame, enc)`, its defaults and which editor controls apply.                                                                                                                                                                                               |
| Renderers  | `components/renderers/*`           | Thin LayerChart 2 components inside shadcn `Chart.Container` (Line + Band, Area, Bar, Scatter); the heatmap is plain SVG. They never see raw rows.                                                                                                                                                                                                |
| View       | `components/ChartView.svelte`      | Loads only when the request key changes and re-derives everything else. Chart/table switch, CSV export (with provenance), SVG figure export, legend, checks, lazy loading. Fixed body height in every state, so nothing reflows.                                                                                                                  |
| Maker      | `maker/*`                          | Full-screen tool on the Studio design system (`#lib/studio`). `MakerState` holds one `$state` spec and undo history; rail → inspector panels (data, query, chart, transforms, display); Data / Spec / Checks drawer (a pasted v1 config is migrated); Export (SVG, CSV, JSON), Copy link (`/maker#spec=…`), Ctrl+Z / Ctrl+Shift+Z.                |

Tests: `src/lib/charts/core.spec.ts` covers the adapters, every transform, encoding, the
migrator, the loader and the consistency of the synthetic data.

## Demo data

`demo/synthetic.ts` is a deterministic, internally consistent dataset with fictional models
IAM-A to IAM-D. It is **not model output** and is labelled as such everywhere. IAM-D stops in
2050 and IAM-C reports every 10 years after 2050, so horizons, gaps and ensemble bands are
exercised. `resultsApiSample()` returns the same data in the IAM PARIS API shape, including the
zero padding.

## Next

1. **IAM PARIS API adapter.** Implement `ResultsClient` over `POST /results`, provide it with
   `setChartLoader(createLoader({ client }))`, and add fixture tests from real responses.
2. **Golden migration test.** Export every `block_graph.config`, run `migrateSpec` over all of
   them, and snapshot the resolved frame and encoding (blueprint §7.9). Fixing B2–B4 changes some
   published numbers; list those charts for a human check.
3. **Figure export parity.** Port `posterExport` (typeset legend, embedded fonts, raster at a
   chosen DPI); `components/export.ts` is the minimal SVG version.
4. **Boards.** A board is `{ tiles: { spec, layout }[], params, colors }`. Board params overlay
   `spec.query` at render time; colour sync goes through the `colorMap` prop.
5. **More types.** Choropleth (LayerChart geo), waterfall, and canvas renderers for large frames.
6. **Shared package.** Extract `src/lib/charts` once IAM PARIS is on Svelte 5.
