<script lang="ts">
	import type { ChartModel } from '../model/model.js';

	/** One legend for screen and export: the colour channel, then the dash channel. */
	let { legend }: { legend: ChartModel['legend'] } = $props();
</script>

{#if legend.color.length > 1 || legend.dash.length > 1}
	<div class="legend">
		{#if legend.color.length > 1}
			<div class="group">
				<span class="title">{legend.colorTitle}</span>
				{#each legend.color as item (item.value)}
					<span class="item"><i class="swatch" style:background={item.color}></i>{item.label}</span>
				{/each}
			</div>
		{/if}
		{#if legend.dash.length > 1}
			<div class="group">
				<span class="title">{legend.dashTitle}</span>
				{#each legend.dash as item (item.value)}
					<span class="item">
						<svg width="22" height="8" aria-hidden="true">
							<line
								x1="0"
								y1="4"
								x2="22"
								y2="4"
								stroke="currentColor"
								stroke-width="2"
								stroke-dasharray={item.dash}
							/>
						</svg>
						{item.label}
					</span>
				{/each}
			</div>
		{/if}
	</div>
{/if}

<style>
	.legend {
		display: flex;
		flex-wrap: wrap;
		gap: 6px 24px;
		font-size: 12px;
		color: var(--atlas-ink);
	}
	.group {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 4px 14px;
	}
	.title {
		font-size: 11px;
		font-weight: 600;
		letter-spacing: 0.04em;
		text-transform: uppercase;
		color: var(--atlas-muted);
	}
	.item {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		white-space: nowrap;
	}
	.swatch {
		width: 10px;
		height: 10px;
		border-radius: 2px;
	}
	svg {
		color: var(--atlas-muted);
	}
</style>
