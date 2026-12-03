<script lang="ts">
	import { BarChart, type ChartState } from 'layerchart';

	import * as Chart from '#lib/components/ui/chart/index.js';
	import { formatTick, formatValue } from '../../format.js';
	import type { ModelRow } from '../../model/model.js';
	import Panels from '../Panels.svelte';
	import { configFor, PADDING, type RendererProps } from './types.js';

	/**
	 * Columns (vertical) or bars (horizontal), grouped or stacked, over years or across a
	 * dimension. Threshold flags dim the bars that don't meet the rules.
	 */
	let {
		prepared,
		spec,
		height,
		horizontal = false
	}: RendererProps & { horizontal?: boolean } = $props();

	const model = $derived(prepared.model);
	const display = $derived(prepared.display);
	const normalize = $derived(Boolean(spec.chart.options?.normalize) && prepared.encoding.stack);
	const layout = $derived(
		prepared.encoding.stack ? (normalize ? 'stackExpand' : 'stack') : 'group'
	);
	const valueTick = $derived(
		normalize ? (v: unknown) => `${Math.round(Number(v) * 100)}%` : formatTick
	);
	// Category axes need strings (a band scale); years too, so each gets a slot.
	const panels = $derived(
		model.panels.map((p) => ({
			...p,
			rows: p.rows.map((r): ModelRow => ({ ...r, x: String(r.x) }))
		}))
	);
	const longestLabel = $derived(Math.max(0, ...model.xValues.map((x) => String(x).length)));
	const padding = $derived(
		horizontal ? { ...PADDING, left: Math.min(180, 16 + longestLabel * 6.5) } : PADDING
	);
	const domain = $derived(normalize ? undefined : model.yDomain);

	/** Stacked segments of one row (positives up, negatives down), as data values. */
	function segments(row: ModelRow, series: { key: string }[], expand: boolean) {
		const total = expand
			? series.reduce((t, s) => t + Math.abs(Number(row[s.key]) || 0), 0) || 1
			: 1;
		let pos = 0;
		let neg = 0;
		const out: { key: string; from: number; to: number; value: number }[] = [];
		for (const s of series) {
			const v = row[s.key];
			if (typeof v !== 'number' || v === 0) continue;
			const from = v > 0 ? pos : neg;
			if (v > 0) pos += v;
			else neg += v;
			out.push({ key: s.key, from: from / total, to: (from + v) / total, value: v });
		}
		return out;
	}

	type Scale = ((v: unknown) => number) & { bandwidth: () => number };
	const valueScale = (c: ChartState) => (horizontal ? c.xScale : c.yScale) as unknown as Scale;
	const categoryScale = (c: ChartState) => (horizontal ? c.yScale : c.xScale) as unknown as Scale;
	/** LayerChart's inner band scale for grouped series (null when not grouped). */
	const innerScale = (c: ChartState) =>
		(horizontal ? c.y1Scale : c.x1Scale) as unknown as Scale | null;
</script>

<Panels {panels} {height}>
	{#snippet panel(p, h)}
		<Chart.Container config={configFor(p)} class="aspect-auto" style="height: {h}px">
			<BarChart
				data={p.rows}
				{...horizontal
					? { y: 'x', xDomain: domain, xNice: true }
					: { x: 'x', yDomain: domain, yNice: true }}
				orientation={horizontal ? 'horizontal' : 'vertical'}
				series={p.series.map((s) => ({
					key: s.key,
					label: s.label,
					color: s.color,
					props: model.hasFlags
						? { fillOpacity: (d: ModelRow) => (d[`${s.key}__flag`] === false ? 0.28 : 1) }
						: {}
				}))}
				seriesLayout={layout}
				bandPadding={0.25}
				groupPadding={0.08}
				{padding}
				tooltipContext={display.interactive ? undefined : false}
				props={{
					xAxis: horizontal ? { format: valueTick } : {},
					yAxis: horizontal ? {} : { format: valueTick },
					bars: { radius: 2, strokeWidth: 0 }
				}}
			>
				{#snippet aboveMarks({ context })}
					<!-- Value labels, drawn from the chart's own scales so they sit exactly on the bars. -->
					{#if display.labels}
						{#each p.rows as row (row.x)}
							{#if prepared.encoding.stack}
								{#each segments(row, p.series, normalize) as g (g.key)}
									{@const a = valueScale(context)(g.from)}
									{@const b = valueScale(context)(g.to)}
									{@const c =
										categoryScale(context)(row.x) + categoryScale(context).bandwidth() / 2}
									{#if Math.abs(b - a) > 13}
										<text
											x={horizontal ? (a + b) / 2 : c}
											y={horizontal ? c : (a + b) / 2}
											text-anchor="middle"
											dominant-baseline="central"
											class="bar-label inside"
										>
											{formatValue(g.value, g.value < 10 ? 1 : 0)}
										</text>
									{/if}
								{/each}
							{:else}
								{#each p.series as s (s.key)}
									{@const v = row[s.key]}
									{#if typeof v === 'number'}
										{@const inner = innerScale(context)}
										{@const c =
											categoryScale(context)(row.x) +
											(inner && p.series.length > 1
												? inner(s.key) + inner.bandwidth() / 2
												: categoryScale(context).bandwidth() / 2)}
										{@const end = valueScale(context)(v)}
										{@const away = (horizontal ? 1 : -1) * (v < 0 ? -1 : 1) * 5}
										<text
											x={horizontal ? end + away : c}
											y={horizontal ? c : end + away}
											text-anchor={horizontal ? (v < 0 ? 'end' : 'start') : 'middle'}
											dominant-baseline={horizontal ? 'central' : v < 0 ? 'hanging' : 'auto'}
											class="bar-label"
										>
											{formatValue(v, Math.abs(v) < 10 ? 1 : 0)}
										</text>
									{/if}
								{/each}
							{/if}
						{/each}
					{/if}
				{/snippet}
				{#snippet tooltip()}
					<Chart.Tooltip>
						{#snippet formatter({ value, name, item })}
							<div class="flex w-full items-center gap-2">
								<i class="size-2.5 shrink-0 rounded-[2px]" style:background={item.color}></i>
								<span class="text-muted-foreground">{name}</span>
								<span class="ml-auto pl-3 font-mono tabular-nums">{formatValue(value)}</span>
							</div>
						{/snippet}
					</Chart.Tooltip>
				{/snippet}
			</BarChart>
		</Chart.Container>
	{/snippet}
</Panels>

<style>
	:global(.bar-label) {
		font-size: 10px;
		font-variant-numeric: tabular-nums;
		fill: var(--atlas-ink, #172b2a);
		pointer-events: none;
	}
	:global(.bar-label.inside) {
		fill: #fff;
	}
</style>
