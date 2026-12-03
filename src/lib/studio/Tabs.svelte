<script lang="ts" generics="T extends string">
	import type { Snippet } from 'svelte';

	/** Underline tabs (amber when selected). `badge` adds a count after a tab label. */
	let {
		tabs,
		value = $bindable(),
		badge,
		trailing
	}: {
		tabs: { id: T; label: string }[];
		value: T;
		badge?: (id: T) => number;
		trailing?: Snippet;
	} = $props();
</script>

<div class="st-tabs">
	<div class="list" role="tablist">
		{#each tabs as t (t.id)}
			<button
				type="button"
				role="tab"
				aria-selected={value === t.id}
				onclick={() => (value = t.id)}
			>
				{t.label}
				{#if badge?.(t.id)}<span class="badge">{badge(t.id)}</span>{/if}
			</button>
		{/each}
	</div>
	{@render trailing?.()}
</div>

<style>
	.st-tabs {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		height: 34px;
		padding: 0 8px 0 12px;
		border-bottom: 1px solid var(--st-border);
	}
	.list {
		display: flex;
		align-self: stretch;
		gap: 4px;
	}
	button {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		padding: 0 8px;
		border: 0;
		border-bottom: 2px solid transparent;
		background: none;
		font: inherit;
		font-size: var(--st-text-sm);
		color: var(--st-muted);
		cursor: pointer;
	}
	button:hover {
		color: var(--st-text);
	}
	button[aria-selected='true'] {
		border-bottom-color: var(--st-accent);
		color: var(--st-accent);
	}
	.badge {
		min-width: 16px;
		padding: 0 4px;
		border-radius: 999px;
		background: var(--st-accent-soft);
		font-size: 10px;
		color: var(--st-accent);
	}
</style>
