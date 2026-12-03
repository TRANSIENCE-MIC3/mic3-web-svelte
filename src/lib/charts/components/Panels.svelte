<script lang="ts" generics="P extends { key: string; label: string }">
	import type { Snippet } from 'svelte';

	/**
	 * Lays out one panel, or small multiples in a grid. Panel heights are fixed from the
	 * outset, so nothing reflows when a panel's contents change.
	 */
	let { panels, height, panel }: { panels: P[]; height: number; panel: Snippet<[P, number]> } =
		$props();

	const multi = $derived(panels.length > 1);
	const columns = $derived(panels.length <= 2 ? panels.length : panels.length <= 4 ? 2 : 3);
	const rows = $derived(Math.ceil(panels.length / columns));
	// Small multiples share the view's height budget, with a sensible floor.
	const panelHeight = $derived(
		multi ? Math.max(170, Math.floor((height - rows * 22) / rows)) : height
	);
</script>

{#if multi}
	<div class="grid" style:--cols={columns}>
		{#each panels as p (p.key)}
			<div class="panel">
				<div class="panel-label">{p.label}</div>
				{@render panel(p, panelHeight)}
			</div>
		{/each}
	</div>
{:else if panels[0]}
	{@render panel(panels[0], panelHeight)}
{/if}

<style>
	.grid {
		display: grid;
		grid-template-columns: repeat(var(--cols), minmax(0, 1fr));
		gap: 8px 20px;
	}
	.panel {
		min-width: 0;
	}
	.panel-label {
		height: 22px;
		font-size: 12px;
		font-weight: 600;
		color: var(--atlas-ink);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
</style>
