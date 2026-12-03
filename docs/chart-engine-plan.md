# Chart engine plan

One IAMC chart engine for **MIC3** and **IAM PARIS**. Both apps chart the same kind of
data — the IAMC template: one value per _(model, scenario, region, variable, unit, year)_ — so
they should share one engine instead of two.

The engine starts inside this repo at `src/lib/charts/`. Once it covers what IAM PARIS needs
(phase 2), it moves into a shared package that both apps use (phase 6).

Status: **phase 0 done.** The interfaces exist and the line renderer works on the illustrative
fixture turned into IAMC rows. The `/results` page that used it has been removed for now, so the
engine has no page in the app yet: phase 2's dev-only `/charts` gallery becomes its first home.

---

## 1. Architecture

```
 source ──adapter──▶ IamcDataset ──buildFrame(rows, ChartSpec)──▶ ChartFrame ──▶ renderer
 (API, upload,       { rows: IamcRow[],   pure TS: filter, pivot,        { series, rows   (Svelte 5 +
  fixture, run        provenance }         transform, domain             (wide), years,   LayerChart 2 +
  artifact)                                                               units }          shadcn Chart)
```

| Layer           | Lives in                                             | Rules                                                                                                                                    |
| --------------- | ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| **Adapters**    | `charts/iamc/adapters/*.ts`                          | The only code that knows a source's shape or does I/O. They return an `IamcDataset` (long rows plus `Provenance`).                       |
| **Core**        | `charts/iamc/*.ts`, `charts/spec.ts`                 | Pure TypeScript: no Svelte, no DOM, no fetch. Covered by unit tests. Runs on the server too (exports, posters) or in a worker.           |
| **Spec**        | `charts/spec.ts`                                     | `ChartSpec` is plain, versioned JSON. It is what gets saved, shared in a URL, placed on a board and written into a manifest.             |
| **Renderers**   | `charts/components/*.svelte`                         | Take a `ChartFrame` and draw it. They never filter or transform data. Colours come from CSS tokens (`--chart-1…5`, `--chart-reference`). |
| **Composition** | `charts/builder/`, `charts/board/`, `charts/export/` | Query builder (GraphMaker), boards, export dialogs. They are built from shadcn-svelte components.                                        |

### Contracts that exist today

```ts
// charts/iamc/types.ts
type IamcRow = { model; scenario; region; variable; unit; year: number; value: number | null };
type IamcQuery = Partial<Record<IamcDimension, string[]>> & { years?: [from, to] };
type IamcDataset = { rows: IamcRow[]; provenance: Provenance };

// charts/spec.ts
type ChartSpec = {
  version: 1;
  kind: 'line' | 'area' | 'stacked-area' | 'bar' | 'stacked-bar' | 'table';
  query: IamcQuery;
  seriesBy: IamcDimension[];        // which dimensions make up one series
  facetBy?: IamcDimension;          // small multiples
  transform?: { kind: 'none' | 'index' | 'difference' | 'difference-percent' | 'share' };
  reference?: SeriesSelector;       // drawn in a neutral colour; the gap band and differences are measured against it
  y?: { zero?: boolean; nice?: number; label?: string };
};

// charts/iamc/transform.ts
buildFrame(rows, spec): ChartFrame  // long → wide, one column per series; missing values are null, never 0
valueDomain(frame, spec)            // starts at zero by default and rounds the top up to a step
```

`IamcLineChart.svelte` draws a `ChartFrame` with LayerChart's `LineChart` inside shadcn's
`Chart.Container`. It handles the reference series (dashed, neutral), the gap band, a selected
year you can bind to (crosshair, hover, arrow keys), direct labels and the shadcn tooltip.

---

## 2. Where each piece of the IAM PARIS engine goes

Source: `IAMPARIS/i2amparis-frontend/src/lib` (Svelte 4, LayerChart 1, Carbon, daisyUI).

| IAM PARIS                                                                                                | Target in the engine                                                                                                   | Notes                                                                                                                                                                                                                                                   |
| -------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `utils/charts/chartPipeline.ts` `processQuery()`                                                         | `adapters/iamparis-api.ts` (fetch) + `buildFrame()`                                                                    | Split the I/O from the transformation. The three `DataSource` kinds (api / upload / raw) become three adapters.                                                                                                                                         |
| `utils/charts/chartQueryUtils.ts`, `filterUtils.ts`                                                      | `iamc/query.ts`                                                                                                        | Query validation and `analyzeQueryFilters`.                                                                                                                                                                                                             |
| `detectGroupAndAxis` (pipeline)                                                                          | `iamc/detect.ts` → suggests `seriesBy` / `facetBy` from how many values each dimension has                             | Returns a suggested `ChartSpec`; it does not render anything.                                                                                                                                                                                           |
| `chartDataTransformer.js` `configCreator`, `interpolateData`, `trimYears`, `removeNullYears`             | `iamc/transform.ts` (new `Transform` kinds + frame options)                                                            | Port with golden-value tests taken from IAM PARIS outputs.                                                                                                                                                                                              |
| `data/metadata_indicators` (percentage change, share, change in share, relative share change, base year) | `Transform` kinds: `index`, `share`, plus new `change-in-share`, `relative-share-change`                               | The base-year logic is the same as `index`.                                                                                                                                                                                                             |
| `legacyAdapter.ts` `fromLegacyConfig` / `toLegacyConfig`                                                 | `spec/legacy.ts` `migrateSpec(old) → ChartSpec`                                                                        | Saved graphs must keep loading. Migrate them; don't keep the old shape alive.                                                                                                                                                                           |
| `formatVariables.ts`                                                                                     | `iamc/variables.ts`                                                                                                    | Pipe-hierarchy helpers for labels, breadcrumbs and stacked breakdowns.                                                                                                                                                                                  |
| `chartPalettes.ts`, `GraphMaker/themeColors.js`, `insights/palette.js`                                   | `palette.ts`                                                                                                           | Use CSS tokens only, never hex values in components. Give each scenario a stable colour across charts.                                                                                                                                                  |
| `core/MultiLineChart.svelte`                                                                             | `components/IamcLineChart.svelte` ✅                                                                                   | Extend it with facets and confidence bands if needed.                                                                                                                                                                                                   |
| `core/MultiBarChartComponent.svelte`, `NEWMultiBarChart.svelte`                                          | `components/IamcBarChart.svelte`                                                                                       | LayerChart `BarChart` with `seriesLayout: 'group' \| 'stack'`.                                                                                                                                                                                          |
| `core/PieChart.svelte`, `TreeMapD3.svelte`, `ProgressBars.svelte`                                        | `IamcPieChart.svelte`, `IamcTreemap.svelte` (`layerchart/hierarchy`), `IamcBars.svelte`                                | Drop raw D3 where LayerChart has a primitive for it.                                                                                                                                                                                                    |
| `core/ChartRenderer.svelte`, `GraphComponent.svelte`, `LazyGraphComponent.svelte`                        | `components/IamcChart.svelte`: picks the renderer from `spec.kind` and renders lazily when the chart scrolls into view | Contains the empty, loading, error and mixed-unit states.                                                                                                                                                                                               |
| `core/ChartToolbar`, `ChartFilterBar`, `ChartLegend`                                                     | `components/ChartToolbar.svelte`, `ChartLegend.svelte`                                                                 | Toolbar: chart/table switch, export, share. Legend items toggle series (`hidden` prop).                                                                                                                                                                 |
| `common/MultiSelect`, `CustomDropdown`, `TabNav`, `InputField`                                           | shadcn-svelte `Select`, `Command`/`Popover` combobox, `Tabs`, `Input`                                                  | Don't port these; use the shadcn components instead.                                                                                                                                                                                                    |
| `GraphMaker/*` (+ `stores.ts`)                                                                           | `builder/` (shell, panels, presets)                                                                                    | Replace the stores with a `ChartBuilder` class using `$state`.                                                                                                                                                                                          |
| `Board/*`, `boardLayout.js`, `boardParams.js`                                                            | `board/`                                                                                                               | A board is `{ tiles: { spec, layout }[] }`, so it can be saved as JSON.                                                                                                                                                                                 |
| `Analysis/*`, `analysisDirectory.js`                                                                     | Stays app-level (IAM PARIS)                                                                                            | It is product UI, not engine code.                                                                                                                                                                                                                      |
| `export/ChartExportModal`, `chartExport.js`, `posterExport.js`, `metadataExport.js`                      | `export/`                                                                                                              | CSV (long and wide) and a manifest that carries provenance, as the former `/results` page did (`resultCsv` / `resultManifest` in `atlas-data.ts`). PNG/SVG: serialize the SVG on the client first; check `layerchart/server` for server-side rendering. |
| `persistGraph.js`, `graphCollection.ts`                                                                  | App-level persistence of `ChartSpec` JSON                                                                              | Not in the engine.                                                                                                                                                                                                                                      |
| `@carbon/charts-svelte`, `carbon-components-svelte`, `svelte-ux`, daisyUI                                | Removed                                                                                                                | Use LayerChart 2 and shadcn-svelte.                                                                                                                                                                                                                     |

---

## 3. Rules for the port

**Svelte 5 / SvelteKit 3 (this repo)**

- Use runes only: `$props`, `$state`, `$derived`, `$effect`. No `export let`, no `$:`, no
  `writable` stores (use classes with `$state` fields, as in `src/lib/runs-feed.svelte.ts`).
  Use snippets instead of slots, and `onclick` instead of `on:click`.
- Import with `#lib/...` and the `.js` extension (`$lib` no longer exists in Kit 3).
  `$app/state` replaces `$app/stores`. Read env from `$app/env/private` (declared in `src/env.ts`).
- Code under a `server` directory, or in a file named `*.server.ts`, is server-only.

**LayerChart 1 → 2**

- Simplified charts (`LineChart`, `BarChart`, `AreaChart`) take `series=[{ key, label, color, props }]`
  and draw through snippets: `belowMarks`, `marks`, `aboveMarks`, `tooltip`, `belowContext`,
  `aboveContext`. Per-mark props go through `props={{ xAxis, yAxis, spline, area, bars, highlight, tooltip }}`.
- Get chart state with `bind:context` (`ChartState`: `xScale`, `yScale`, `width`, `height`,
  `tooltip.data`). In snippets: `{#snippet aboveMarks({ context })}`.
- Use the shadcn `<Chart.Container config>` and `<Chart.Tooltip />` (in `src/lib/components/ui/chart`).
  The `config` comes from `chartConfig(frame.series)`.
- With numeric years on the x axis, pass `xScale={scaleLinear()}` and explicit `ticks`.

**Engine**

- Renderers get a `ChartFrame`. They don't receive raw rows and don't call APIs.
- Every dataset has `provenance`. Show it next to the figure and include it in exports.
  Illustrative data must say so.
- Missing values stay `null`, so lines break at gaps instead of dropping to zero.
- More than one unit in a frame is an explicit state: split the axis, facet, or warn. Never plot
  mixed units on one axis without saying so.
- Accessibility: charts can take keyboard focus, have a meaningful `aria-label`, and offer a table
  view with the same numbers.
- Tests: every IAM PARIS transform you port gets a vitest case with values computed in the old
  app (`src/lib/charts/iamc/transform.spec.ts` shows the pattern).

---

## 4. Phases

| #    | Scope                                                                                                                                                                                                                   | Done when                                                                                                                  |
| ---- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| 0 ✅ | Scaffold. `IamcRow`, `ChartSpec`, `buildFrame`, the transforms `index`, `difference`, `difference-percent` and `share`, the token palette, `IamcLineChart`, fixture adapter. (`/results` used it until it was removed.) | Done. 18 tests pass.                                                                                                       |
| 1    | **Core parity.** Port IAM PARIS transforms, `detect.ts`, interpolation, year trimming, variable-hierarchy helpers and `migrateSpec` (legacy configs).                                                                   | Golden tests match IAM PARIS output for a set of real saved graphs.                                                        |
| 2    | **Renderers.** Bar (grouped/stacked), area/stacked-area, table, facets (LayerChart `Facet`), pie/treemap. Plus the `IamcChart` dispatcher, `ChartToolbar` and `ChartLegend`.                                            | Each IAM PARIS chart type renders from a migrated spec. A demo page at `/charts` (dev only) shows the gallery.             |
| 3    | **Sources.** IAM PARIS API adapter (`postFilteredResults` / distinct values), upload adapter (IAMC CSV/XLSX, wide → long), mic3-api run-artifact adapter.                                                               | The same spec renders from all three. The mic3-api adapter is **blocked** until the API has an artifact download endpoint. |
| 4    | **Builder and boards.** GraphMaker becomes `builder/` (shadcn); Board becomes `board/`.                                                                                                                                 | You can build, save and reload a chart and a board as JSON.                                                                |
| 5    | **Export.** CSV (long/wide) and manifest for every chart; PNG/SVG; poster.                                                                                                                                              | Each export carries provenance and the spec.                                                                               |
| 6    | **Shared package.** Move `src/lib/charts` into `@transience/iamc-charts` (a workspace package). IAM PARIS uses it once it has moved to Svelte 5.                                                                        | Both apps import the same engine.                                                                                          |

Phases 1 and 2 can run in parallel once the `Transform` union and the renderer props are agreed.

---

## 5. Decisions to make

1. **Shared package vs. copying code.** Recommendation: build in this repo until phase 2, then
   extract the package. A package needs IAM PARIS on Svelte 5 first; Svelte 4 can't use runes
   components.
2. **Where IAM PARIS moves to Svelte 5.** Either in place (`npx sv migrate svelte-5`, then Kit 3),
   or IAM PARIS screens get rebuilt on this stack as they come up. That decision sets the order of
   phase 6.
3. **Canvas for large frames.** LayerChart 2 ships canvas versions of each chart (`LineChart.canvas`
   etc., via `layerchart/canvas`). Use them when a frame has more than
   about 200 series × 100 years; keep SVG for everything else (sharper, accessible, exportable).
4. **Stable scenario colours across a board.** Either hash series keys onto the palette, or keep
   a per-board colour map in the board JSON (recommended: the board map, falling back to the hash).
