<script lang="ts">
	import { scaleLinear } from 'd3-scale';
	import { Area, Circle, LineChart, Rule, type ChartState } from 'layerchart';

	import * as Chart from '#lib/components/ui/chart/index.js';
	import type { ChartFrame, WideRow } from '../iamc/transform.js';
	import { chartConfig, seriesColors } from '../palette.js';

	/**
	 * Line renderer of the chart engine: a `ChartFrame` (already filtered and transformed)
	 * drawn with LayerChart inside shadcn's `Chart.Container`.
	 *
	 * Comparison-aware: the frame's reference series is drawn neutral and dashed, and the
	 * band between it and the first compared series shows the gap. A selected year
	 * (bindable) drives a crosshair; hover and the arrow keys move it.
	 */
	type Props = {
		frame: ChartFrame;
		/** Accessible description of the figure. */
		label: string;
		domain: [number, number];
		height?: number;
		/** Series keys to leave out (legend toggles). */
		hidden?: readonly string[];
		/** Shade the gap between the reference and the first compared series. */
		gap?: boolean;
		/** Label each line at its last point, instead of relying on a legend. */
		directLabels?: boolean;
		yTickStep?: number;
		selectedYear?: number;
	};

	let {
		frame,
		label,
		domain,
		height = 340,
		hidden = [],
		gap = true,
		directLabels = true,
		yTickStep,
		selectedYear = $bindable(frame.years.at(-1))
	}: Props = $props();

	let context = $state<ChartState<WideRow>>();
	let width = $state(700);

	const colors = $derived(seriesColors(frame.series));
	const config = $derived(chartConfig(frame.series));
	const visible = $derived(frame.series.filter((s) => !hidden.includes(s.key)));
	const reference = $derived(visible.find((s) => s.isReference));
	const primary = $derived(visible.find((s) => !s.isReference));
	const selectedRow = $derived(frame.rows.find((r) => r.year === selectedYear));
	const last = $derived(frame.rows.at(-1));

	const series = $derived(
		visible.map((s) => ({
			key: s.key,
			label: s.label,
			color: colors.get(s.key),
			props: { class: s.isReference ? 'chart-baseline' : s === primary ? 'chart-selected' : '' }
		}))
	);

	const yTicks = $derived(
		yTickStep
			? Array.from(
					{ length: Math.floor((domain[1] - domain[0]) / yTickStep) + 1 },
					(_, i) => domain[0] + i * yTickStep
				)
			: undefined
	);
	const xTicks = $derived(width > 480 ? frame.years : frame.years.filter((_, i) => i % 2 === 0));

	// Hover drives the selected year, so the summary panel follows the pointer.
	$effect(() => {
		const data = context?.tooltip.data as WideRow | null | undefined;
		if (data) selectedYear = data.year;
	});

	function onkeydown(e: KeyboardEvent) {
		const i = frame.years.indexOf(selectedYear ?? frame.years.at(-1)!);
		const to =
			e.key === 'ArrowRight' || e.key === 'ArrowUp'
				? Math.min(frame.years.length - 1, i + 1)
				: e.key === 'ArrowLeft' || e.key === 'ArrowDown'
					? Math.max(0, i - 1)
					: e.key === 'Home'
						? 0
						: e.key === 'End'
							? frame.years.length - 1
							: null;
		if (to === null) return;
		e.preventDefault();
		selectedYear = frame.years[to];
	}
</script>

<!-- A focusable figure: arrow keys move the selected year (the label says so). -->
<!-- svelte-ignore a11y_no_noninteractive_tabindex, a11y_no_noninteractive_element_interactions -->
<div
	class="iamc-chart"
	bind:clientWidth={width}
	role="img"
	tabindex="0"
	aria-label={label}
	{onkeydown}
>
	<Chart.Container {config} class="aspect-auto" style="height: {height}px">
		<LineChart
			bind:context
			data={frame.rows}
			x="year"
			xScale={scaleLinear()}
			yDomain={domain}
			{series}
			padding={{ left: 44, right: 24, top: 25, bottom: 42 }}
			highlight={false}
			props={{
				xAxis: { ticks: xTicks, format: (d: number) => String(d) },
				yAxis: { ticks: yTicks },
				spline: { strokeWidth: 2.5 }
			}}
		>
			{#snippet belowMarks()}
				{#if gap && reference && primary}
					<Area
						data={frame.rows}
						x="year"
						y0={(d: WideRow) => d[reference.key]}
						y1={(d: WideRow) => d[primary.key]}
						class="chart-gap"
					/>
				{/if}
			{/snippet}

			{#snippet aboveMarks({ context: chart })}
				{#if selectedYear !== undefined && selectedRow}
					<Rule x={selectedYear} class="chart-crosshair" />
					{#each visible as s (s.key)}
						{#if selectedRow[s.key] !== null}
							<Circle
								cx={chart.xScale(selectedYear)}
								cy={chart.yScale(selectedRow[s.key])}
								r={s.isReference ? 4 : 5}
								class={s.isReference ? 'chart-dot-baseline' : 'chart-dot'}
								fill={colors.get(s.key)}
							/>
						{/if}
					{/each}
				{/if}
				{#if directLabels && last && width > 420}
					{#each visible as s (s.key)}
						{#if last[s.key] !== null}
							<text
								x={chart.width}
								y={chart.yScale(last[s.key]) + (s.isReference ? -10 : 20)}
								text-anchor="end"
								class="chart-direct-label {s.isReference ? '' : 'selected'}"
								style:fill={colors.get(s.key)}
							>
								{s.label}
							</text>
						{/if}
					{/each}
				{/if}
			{/snippet}

			{#snippet tooltip()}
				<Chart.Tooltip labelFormatter={(v: unknown) => String(v)} />
			{/snippet}
		</LineChart>
	</Chart.Container>
</div>

<style>
	.iamc-chart {
		outline: none;
		border-radius: 4px;
	}
	.iamc-chart:focus-visible {
		box-shadow: 0 0 0 3px rgb(0 102 92 / 25%);
	}
</style>
