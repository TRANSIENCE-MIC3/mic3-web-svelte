<script lang="ts">
	import type { Snippet } from 'svelte';

	/** Pressable chip for multi-select values. */
	let {
		pressed = false,
		title,
		onclick,
		children
	}: { pressed?: boolean; title?: string; onclick?: () => void; children: Snippet } = $props();
</script>

<button type="button" class="st-chip" aria-pressed={pressed} {title} {onclick}>
	{@render children()}
</button>

<style>
	.st-chip {
		max-width: 100%;
		height: 22px;
		padding: 0 8px;
		border: 1px solid var(--st-border-strong);
		border-radius: var(--st-radius-sm);
		background: var(--st-raised);
		font: inherit;
		font-size: var(--st-text-sm);
		color: var(--st-muted);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
		cursor: pointer;
		transition:
			color var(--st-fast),
			border-color var(--st-fast),
			background var(--st-fast);
	}
	.st-chip:hover {
		color: var(--st-text);
	}
	.st-chip[aria-pressed='true'] {
		border-color: var(--st-accent-line);
		background: var(--st-accent-soft);
		color: var(--st-accent);
	}
</style>
