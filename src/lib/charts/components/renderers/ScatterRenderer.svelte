<script lang="ts">
	import { ScatterChart } from 'layerchart';

	import * as Chart from '#lib/components/ui/chart/index.js';
	import { formatTick, formatValue } from '../../format.js';
	import { buildScatter, type ScatterPoint } from '../../model/model.js';
	import ChartLegend from '../ChartLegend.svelte';
	import { PADDING, type RendererProps } from './types.js';

	/** One variable against another, one point per (model, scenario, region, year). */
	let { prepared, spec, height }: RendererProps = $props();

	const o = $derived(spec.chart.options ?? {});
	const data = $derived(
		buildScatter(prepared.frame, prepared.encoding, o.xVariable ?? '', o.yVariable ?? '', {
			palette: prepared.display.palette
		})
	);
	const groups = $derived(data.legend.length ? data.legend.map((l) => l.value) : ['all']);
	const series = $derived(
		groups.map((g, i) => ({
			key: `g${i}`,
			label: g,
			color: data.points.find((p) => p.group === g)?.color ?? '#00665c',
			data: data.points.filter((p) => p.group === g || g === 'all')
		}))
	);
	const config = $derived(
		Object.fromEntries(series.map((s) => [s.key, { label: s.label, color: s.color }]))
	);
</script>

<div class="axes">
	<span>y: {o.yVariable} <small>({data.yUnit})</small></span>
	<span>x: {o.xVariable} <small>({data.xUnit})</small></span>
</div>
<!-- Axis captions and legend live inside the fixed body height: nothing spills out. -->
<Chart.Container
	{config}
	class="aspect-auto"
	style="height: {height - 22 - (data.legend.length > 1 ? 28 : 0)}px"
>
	<ScatterChart
		x="x"
		y="y"
		{series}
		xNice
		yNice
		padding={{ ...PADDING, left: 56 }}
		props={{
			xAxis: { format: formatTick },
			yAxis: { format: formatTick },
			points: { r: 3.5, fillOpacity: 0.75 }
		}}
	>
		{#snippet tooltip({ context })}
			{@const d = context.tooltip.data as ScatterPoint | null}
			{#if d}
				<Chart.Tooltip hideLabel>
					{#snippet formatter()}
						<div class="grid gap-0.5">
							<span class="font-medium">{d.label}</span>
							<span class="text-muted-foreground">x {formatValue(d.x)} · y {formatValue(d.y)}</span>
						</div>
					{/snippet}
				</Chart.Tooltip>
			{/if}
		{/snippet}
	</ScatterChart>
</Chart.Container>
{#if data.legend.length > 1}
	<div class="legend-row">
		<ChartLegend
			legend={{ color: data.legend, dash: [], colorTitle: data.groupTitle, dashTitle: '' }}
		/>
	</div>
{/if}

<style>
	.axes {
		display: flex;
		justify-content: space-between;
		height: 22px;
		font-size: 12px;
		color: var(--atlas-ink);
	}
	.legend-row {
		height: 28px;
		padding-top: 8px;
		overflow: hidden;
	}
	small {
		color: var(--atlas-muted);
	}
</style>
