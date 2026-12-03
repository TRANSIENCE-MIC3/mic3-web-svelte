import type { ChartConfig } from '#lib/components/ui/chart/index.js';
import type { ChartSeries } from './iamc/transform.js';

/**
 * Series colours come from the theme tokens (`--chart-1…5`, `--chart-reference` in
 * layout.css), so a chart restyles with the design system and stays legible in both
 * themes. The reference series is always neutral: the compared scenario carries colour.
 */
const CATEGORICAL = ['--chart-1', '--chart-2', '--chart-3', '--chart-4', '--chart-5'];

export function seriesColors(series: readonly ChartSeries[]): Map<string, string> {
	const colors = new Map<string, string>();
	let i = 0;
	for (const s of series) {
		colors.set(
			s.key,
			s.isReference ? 'var(--chart-reference)' : `var(${CATEGORICAL[i++ % CATEGORICAL.length]})`
		);
	}
	return colors;
}

/** shadcn-svelte `ChartConfig` for `<Chart.Container>` (labels + colours for tooltips). */
export function chartConfig(series: readonly ChartSeries[]): ChartConfig {
	const colors = seriesColors(series);
	return Object.fromEntries(
		series.map((s) => [s.key, { label: s.label, color: colors.get(s.key)! }])
	);
}
