<script lang="ts">
	import { DIMS } from '../frame/types.js';
	import { toWide } from '../frame/frame.js';
	import type { IamcFrame } from '../frame/types.js';
	import { formatValue } from '../format.js';

	/** The frame as a wide table: one row per series. Same numbers as the chart (A9). */
	let {
		frame,
		height,
		maxRows = 500
	}: { frame: IamcFrame; height?: number; maxRows?: number } = $props();

	const wide = $derived(toWide(frame));
	// Only show identity columns that vary, plus the first one, to keep the table narrow.
	const dimCols = $derived(
		DIMS.filter((d) => frame.varying.includes(d) || d === 'variable' || d === 'unit')
	);
	const yearCols = $derived(frame.years.map(String));
</script>

<div class="wrap" style:height={height ? `${height}px` : undefined}>
	<table>
		<thead>
			<tr>
				{#each dimCols as c (c)}<th class="dim">{c}</th>{/each}
				{#each yearCols as y (y)}<th class="num">{y}</th>{/each}
			</tr>
		</thead>
		<tbody>
			{#each wide.rows.slice(0, maxRows) as row, i (i)}
				<tr>
					{#each dimCols as c (c)}<td class="dim">{row[c]}</td>{/each}
					{#each yearCols as y (y)}<td class="num">{formatValue(row[y])}</td>{/each}
				</tr>
			{/each}
		</tbody>
	</table>
	{#if wide.rows.length > maxRows}
		<p class="more">
			Showing {maxRows} of {wide.rows.length} series. Download the CSV for all of them.
		</p>
	{/if}
</div>

<style>
	.wrap {
		overflow: auto;
		border: 1px solid var(--atlas-divider);
		border-radius: var(--atlas-radius-control);
	}
	table {
		border-collapse: separate;
		border-spacing: 0;
		width: 100%;
		font-size: 12px;
	}
	th {
		position: sticky;
		top: 0;
		z-index: 1;
		background: var(--atlas-quiet);
		font-weight: 600;
		color: var(--atlas-muted);
		text-transform: capitalize;
	}
	th,
	td {
		padding: 6px 10px;
		border-bottom: 1px solid var(--atlas-divider);
		white-space: nowrap;
	}
	.num {
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
	td.dim {
		color: var(--atlas-ink);
	}
	tr:hover td {
		background: rgb(0 102 92 / 4%);
	}
	.more {
		margin: 0;
		padding: 8px 10px;
		font-size: 12px;
		color: var(--atlas-muted);
	}
</style>
