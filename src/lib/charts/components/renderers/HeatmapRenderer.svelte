<script lang="ts">
	import { scaleQuantize } from 'd3-scale';

	import { formatValue } from '../../format.js';
	import { SEQUENTIAL } from '../../palette.js';
	import type { RendererProps } from './types.js';

	/**
	 * Series × years as a colour grid. Plain SVG: a heatmap is a grid of rects, and drawing
	 * it directly keeps cells crisp and the hover title native (no reflow, no overlay).
	 */
	let { prepared, height }: RendererProps = $props();

	let width = $state(800);

	const model = $derived(prepared.model);
	const panel = $derived(model.panels[0]);
	const rows = $derived(panel?.series ?? []);
	const years = $derived(model.xValues as number[]);
	const labelW = $derived(
		Math.min(220, 16 + Math.max(0, ...rows.map((s) => s.label.length)) * 6.4)
	);
	const top = 4;
	const bottom = 22;
	const cellW = $derived(Math.max(4, (width - labelW) / Math.max(1, years.length)));
	const cellH = $derived(
		Math.max(4, Math.min(36, (height - top - bottom - 22) / Math.max(1, rows.length)))
	);
	const svgH = $derived(top + bottom + cellH * rows.length);
	const color = $derived(scaleQuantize<string>().domain(model.yDomain).range(SEQUENTIAL));
	const dark = (c: string) => SEQUENTIAL.indexOf(c) >= 4;
	const tickEvery = $derived(Math.ceil(28 / cellW));
</script>

<div class="heatmap" bind:clientWidth={width} style:height="{height}px">
	<svg
		{width}
		height={svgH}
		role="img"
		aria-label="Heatmap of {rows.length} series over {years.length} years"
	>
		{#each rows as s, i (s.key)}
			<text
				x={labelW - 8}
				y={top + i * cellH + cellH / 2}
				class="label"
				text-anchor="end"
				dominant-baseline="middle"
			>
				{s.label}
			</text>
			{#each panel.rows as r, j (r.x)}
				{@const v = r[s.key]}
				<rect
					x={labelW + j * cellW}
					y={top + i * cellH}
					width={cellW - 1}
					height={cellH - 1}
					fill={typeof v === 'number' ? color(v) : 'var(--atlas-quiet)'}
				>
					<title>{s.label} · {r.x}: {formatValue(v)} {s.unit}</title>
				</rect>
				{#if typeof v === 'number' && cellW > 38 && cellH > 16}
					<text
						x={labelW + j * cellW + cellW / 2}
						y={top + i * cellH + cellH / 2}
						class="cell"
						class:light={dark(color(v))}
						text-anchor="middle"
						dominant-baseline="middle"
					>
						{formatValue(v, 0)}
					</text>
				{/if}
			{/each}
		{/each}
		{#each years as y, j (y)}
			{#if j % tickEvery === 0}
				<text x={labelW + j * cellW + cellW / 2} y={svgH - 6} class="tick" text-anchor="middle">
					{y}
				</text>
			{/if}
		{/each}
	</svg>
	<div class="scale">
		<span>{formatValue(model.yDomain[0])}</span>
		{#each SEQUENTIAL as c (c)}<i style:background={c}></i>{/each}
		<span>{formatValue(model.yDomain[1])}</span>
		<span class="unit">{model.unitLabel}</span>
	</div>
</div>

<style>
	/* Fits its box: cells shrink instead of the area scrolling. */
	.heatmap {
		display: flex;
		flex-direction: column;
		overflow: hidden;
	}
	svg {
		display: block;
		flex: none;
	}
	.label,
	.tick {
		font-size: 11px;
		fill: var(--atlas-muted);
	}
	.label {
		fill: var(--atlas-ink);
	}
	.cell {
		font-size: 10px;
		fill: var(--atlas-ink);
		pointer-events: none;
	}
	.cell.light {
		fill: #fff;
	}
	.scale {
		display: flex;
		align-items: center;
		gap: 2px;
		margin-top: 6px;
		font-size: 11px;
		color: var(--atlas-muted);
	}
	.scale i {
		width: 22px;
		height: 8px;
	}
	.scale span {
		margin: 0 6px;
	}
	.unit {
		margin-left: auto !important;
	}
</style>
