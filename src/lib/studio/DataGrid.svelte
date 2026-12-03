<script lang="ts">
	/**
	 * Studio data grid: row numbers, monospace cells, sticky header — the reference tool's
	 * data table. Fills its parent; scrolls only when the data overflows it.
	 */
	let {
		columns,
		rows,
		numeric = () => false,
		format = (v: unknown) =>
			typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean' ? String(v) : '',
		maxRows = 1000
	}: {
		columns: string[];
		rows: Record<string, unknown>[];
		numeric?: (column: string) => boolean;
		format?: (v: unknown, column: string) => string;
		maxRows?: number;
	} = $props();
</script>

<div class="st-grid">
	<table>
		<thead>
			<tr>
				<th class="rn"></th>
				{#each columns as c (c)}<th class:num={numeric(c)}>{c}</th>{/each}
			</tr>
		</thead>
		<tbody>
			{#each rows.slice(0, maxRows) as row, i (i)}
				<tr>
					<td class="rn">{i + 1}</td>
					{#each columns as c (c)}
						<td class:num={numeric(c)} title={format(row[c], c)}>{format(row[c], c)}</td>
					{/each}
				</tr>
			{/each}
		</tbody>
	</table>
	{#if rows.length > maxRows}
		<p class="more">{rows.length - maxRows} more rows — export the CSV for all of them.</p>
	{/if}
</div>

<style>
	.st-grid {
		height: 100%;
		overflow: auto;
	}
	table {
		min-width: 100%;
		border-collapse: separate;
		border-spacing: 0;
		font-family: var(--st-mono);
		font-size: var(--st-text-sm);
	}
	th,
	td {
		height: 22px;
		padding: 0 12px;
		border-bottom: 1px solid var(--st-border);
		white-space: nowrap;
		max-width: 280px;
		overflow: hidden;
		text-overflow: ellipsis;
		text-align: left;
	}
	th {
		position: sticky;
		top: 0;
		z-index: 1;
		background: var(--st-panel);
		font-weight: 600;
		color: var(--st-text);
	}
	td {
		color: #cfcac2;
	}
	.num {
		text-align: right;
		font-variant-numeric: tabular-nums;
	}
	.rn {
		position: sticky;
		left: 0;
		width: 36px;
		padding: 0 8px;
		background: var(--st-panel);
		color: var(--st-faint);
		text-align: center;
		border-right: 1px solid var(--st-border);
	}
	th.rn {
		z-index: 2;
	}
	tr:hover td:not(.rn) {
		background: var(--st-hover);
	}
	.more {
		margin: 0;
		padding: 8px 12px;
		font-size: var(--st-text-sm);
		color: var(--st-muted);
	}
</style>
