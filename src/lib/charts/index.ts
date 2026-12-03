/**
 * MIC3 chart engine — public surface. See docs/chart-engine-plan.md.
 *
 *   adapter → IamcDataset → buildFrame(rows, ChartSpec) → ChartFrame → renderer
 */
export * from './iamc/types.js';
export * from './iamc/transform.js';
export * from './spec.js';
export * from './palette.js';
export { atlasFixture } from './iamc/adapters/atlas-fixture.js';
export { default as IamcLineChart } from './components/IamcLineChart.svelte';
