<script lang="ts">
	import type { Component, Snippet } from 'svelte';

	/** A row in the left rail: icon, label, optional trailing control; amber when selected. */
	let {
		icon: Icon,
		label,
		selected = false,
		depth = 0,
		onclick,
		trailing
	}: {
		icon?: Component;
		label: string;
		selected?: boolean;
		depth?: number;
		onclick?: () => void;
		trailing?: Snippet;
	} = $props();
</script>

<div class="st-rail-item" class:selected style:--depth={depth}>
	<button type="button" aria-current={selected ? 'true' : undefined} {onclick}>
		{#if Icon}<span class="icon"><Icon size={13} /></span>{/if}
		<span class="label">{label}</span>
	</button>
	{@render trailing?.()}
</div>

<style>
	.st-rail-item {
		display: flex;
		align-items: center;
		height: 28px;
		padding-right: 10px;
		border-radius: var(--st-radius-sm);
		transition: background var(--st-fast);
	}
	.st-rail-item:hover {
		background: var(--st-hover);
	}
	.st-rail-item.selected {
		background: var(--st-accent-soft);
	}
	button {
		display: flex;
		flex: 1;
		align-items: center;
		gap: 8px;
		min-width: 0;
		height: 100%;
		padding: 0 8px 0 calc(10px + var(--depth) * 14px);
		border: 0;
		background: none;
		font: inherit;
		font-size: var(--st-text-md);
		color: var(--st-text);
		text-align: left;
		cursor: pointer;
	}
	.icon {
		display: inline-grid;
		color: var(--st-muted);
	}
	.selected button,
	.selected .icon {
		color: var(--st-accent);
	}
	.label {
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
	}
</style>
