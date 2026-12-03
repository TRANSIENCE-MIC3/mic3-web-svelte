/**
 * IAMC chart engine — public surface. See docs/chart-engine-plan.md.
 *
 *   source ─adapter→ IamcFrame ─transforms→ IamcFrame ─encoding→ ChartModel ─registry→ renderer
 */
export * from './frame/types.js';
export * from './frame/frame.js';
export * from './adapters/adapters.js';
export * from './query/loader.js';
export * from './transforms/transforms.js';
export * from './spec/types.js';
export { migrateSpec, type V1Config } from './spec/migrate.js';
export * from './encoding/encoding.js';
export * from './model/model.js';
export * from './palette.js';
export * from './format.js';
export { CHART_TYPES, CHART_TYPE_IDS, type ChartType } from './registry/types.js';
export {
	prepare,
	setChartLoader,
	getChartLoader,
	defaultLoader,
	type Prepared
} from './pipeline.js';
export { default as ChartView } from './components/ChartView.svelte';
export { default as DataTable } from './components/DataTable.svelte';
export { EXAMPLES } from './demo/examples.js';
export { syntheticDataset, resultsApiSample } from './demo/synthetic.js';
