<script lang="ts">
	import { scaleLinear } from 'd3-scale';
	import { AreaChart } from 'layerchart';

	import * as Chart from '#lib/components/ui/chart/index.js';
	import { formatTick, formatValue, formatYear } from '../../format.js';
	import Panels from '../Panels.svelte';
	import { configFor, PADDING, type RendererProps } from './types.js';

	/** Stacked (or overlapping) areas over time; `normalize` shows each part's share. */
	let { prepared, spec, height }: RendererProps = $props();

	const model = $derived(prepared.model);
	const display = $derived(prepared.display);
	const normalize = $derived(Boolean(spec.chart.options?.normalize));
	const layout = $derived(
		prepared.encoding.stack ? (normalize ? 'stackExpand' : 'stack') : 'overlap'
	);
	const xDomain = $derived([model.xValues[0] as number, model.xValues.at(-1) as number]);
	const tick = $derived(normalize ? (v: unknown) => `${Math.round(Number(v) * 100)}%` : formatTick);
</script>

<Panels panels={model.panels} {height}>
	{#snippet panel(p, h)}
		<Chart.Container config={configFor(p)} class="aspect-auto" style="height: {h}px">
			<AreaChart
				data={p.rows}
				x="x"
				xScale={scaleLinear()}
				{xDomain}
				yDomain={layout === 'stack' || layout === 'overlap' ? model.yDomain : undefined}
				yNice
				series={p.series.map((s) => ({ key: s.key, label: s.label, color: s.color }))}
				seriesLayout={layout}
				padding={PADDING}
				tooltipContext={display.interactive ? undefined : false}
				props={{
					xAxis: { format: formatYear, tickSpacing: 64 },
					yAxis: { format: tick },
					area: { fillOpacity: layout === 'overlap' ? 0.25 : 0.85, line: { strokeWidth: 1 } }
				}}
			>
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
			</AreaChart>
		</Chart.Container>
	{/snippet}
</Panels>
