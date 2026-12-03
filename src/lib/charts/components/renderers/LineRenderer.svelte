<script lang="ts">
	import { scaleLinear } from 'd3-scale';
	import { Area, LineChart, Rule, Spline } from 'layerchart';

	import * as Chart from '#lib/components/ui/chart/index.js';
	import { formatTick, formatValue, formatYear } from '../../format.js';
	import type { ModelRow } from '../../model/model.js';
	import Panels from '../Panels.svelte';
	import { configFor, PADDING, type RendererProps } from './types.js';

	/**
	 * Line trajectories; with `band`, each series also gets its ensemble spread (`lo`–`hi`,
	 * from an Aggregate step). Gaps stay gaps; a faint bridge shows where data resumes.
	 */
	let { prepared, spec, height, band = false }: RendererProps & { band?: boolean } = $props();

	const model = $derived(prepared.model);
	const display = $derived(prepared.display);
	const xDomain = $derived([model.xValues[0] as number, model.xValues.at(-1) as number]);
	const annotations = $derived(spec.annotations ?? []);

	const has = (row: ModelRow, key: string) => typeof row[key] === 'number';
</script>

<Panels panels={model.panels} {height}>
	{#snippet panel(p, h)}
		<Chart.Container config={configFor(p)} class="aspect-auto" style="height: {h}px">
			<LineChart
				data={p.rows}
				x="x"
				xScale={scaleLinear()}
				{xDomain}
				yDomain={model.yDomain}
				yNice
				series={p.series.map((s) => ({
					key: s.key,
					label: s.label,
					color: s.color,
					props: s.dash ? { 'stroke-dasharray': s.dash } : {}
				}))}
				padding={PADDING}
				tooltipContext={display.interactive ? undefined : false}
				highlight={display.interactive ? { lines: false, points: true } : false}
				props={{
					xAxis: { format: formatYear, tickSpacing: 64 },
					yAxis: { format: formatTick },
					spline: { strokeWidth: 2 }
				}}
			>
				{#snippet belowMarks()}
					{#if band}
						{#each p.series as s (s.key)}
							<Area
								data={p.rows.filter((r) => has(r, `${s.key}__lo`) && has(r, `${s.key}__hi`))}
								x="x"
								y0={(d: ModelRow) => d[`${s.key}__lo`]}
								y1={(d: ModelRow) => d[`${s.key}__hi`]}
								fill={s.color}
								fillOpacity={0.14}
							/>
						{/each}
					{/if}
					{#if display.bridgeGaps}
						{#each p.series as s (s.key)}
							<Spline
								data={p.rows.filter((r) => has(r, s.key))}
								x="x"
								y={(d: ModelRow) => d[s.key]}
								stroke={s.color}
								opacity={0.3}
								stroke-dasharray="2 3"
							/>
						{/each}
					{/if}
					{#each annotations as a, i (i)}
						{#if a.type === 'yearLine'}
							<Rule x={a.year} class="stroke-muted-foreground [stroke-dasharray:4_4]" />
						{:else}
							<Rule y={a.value} class="stroke-muted-foreground [stroke-dasharray:4_4]" />
						{/if}
					{/each}
				{/snippet}
				{#snippet tooltip()}
					<Chart.Tooltip labelFormatter={formatYear}>
						{#snippet formatter({ value, name, item })}
							<div class="flex w-full items-center gap-2">
								<i class="size-2.5 shrink-0 rounded-[2px]" style:background={item.color}></i>
								<span class="text-muted-foreground">{name}</span>
								<span class="ml-auto pl-3 font-mono tabular-nums">{formatValue(value)}</span>
							</div>
						{/snippet}
					</Chart.Tooltip>
				{/snippet}
			</LineChart>
		</Chart.Container>
	{/snippet}
</Panels>
