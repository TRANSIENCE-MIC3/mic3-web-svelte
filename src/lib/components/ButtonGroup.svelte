<script lang="ts">
	import type { Snippet } from 'svelte';

	/** Joins `IconButton`s into one segmented control: shared borders, same 32px height. */
	let { label, children }: { label: string; children: Snippet } = $props();
</script>

<div class="btn-group" role="group" aria-label={label}>{@render children()}</div>

<style>
	.btn-group {
		display: inline-flex;
	}
	.btn-group :global(.icon-btn) {
		border-radius: 0;
	}
	.btn-group :global(.icon-btn:not(:first-child)) {
		margin-left: -1px;
	}
	.btn-group :global(.icon-btn:first-child) {
		border-radius: var(--atlas-radius-control) 0 0 var(--atlas-radius-control);
	}
	.btn-group :global(.icon-btn:last-child) {
		border-radius: 0 var(--atlas-radius-control) var(--atlas-radius-control) 0;
	}
	/* The hovered / pressed segment draws its full border over its neighbours. */
	.btn-group :global(.icon-btn:hover),
	.btn-group :global(.icon-btn[aria-pressed='true']) {
		position: relative;
		z-index: 1;
	}
</style>
