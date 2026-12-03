<script lang="ts">
	import type { Snippet } from 'svelte';

	/**
	 * The site's one icon-only button: 32×32, one border, muted icon, teal on hover.
	 * Inside a `ButtonGroup` the borders join into a single segmented control of the
	 * same height (docs/ui-consistency.md, rule 3).
	 */
	type Props = {
		/** Accessible name; also the tooltip. */
		label: string;
		pressed?: boolean;
		disabled?: boolean;
		href?: string;
		onclick?: (e: MouseEvent) => void;
		children: Snippet;
	};

	let { label, pressed, disabled = false, href, onclick, children }: Props = $props();
</script>

{#if href && !disabled}
	<a class="icon-btn" {href} aria-label={label} title={label}>{@render children()}</a>
{:else}
	<button
		type="button"
		class="icon-btn"
		aria-label={label}
		title={label}
		aria-pressed={pressed}
		{disabled}
		{onclick}
	>
		{@render children()}
	</button>
{/if}

<style>
	.icon-btn {
		display: inline-grid;
		place-items: center;
		width: 32px;
		height: 32px;
		padding: 0;
		border: 1px solid var(--atlas-divider);
		border-radius: var(--atlas-radius-control);
		background: var(--atlas-surface);
		color: var(--atlas-muted);
		cursor: pointer;
		transition:
			color var(--atlas-fast),
			border-color var(--atlas-fast),
			background var(--atlas-fast);
	}
	.icon-btn :global(svg) {
		width: 14px;
		height: 14px;
	}
	.icon-btn:hover:not(:disabled) {
		color: var(--atlas-teal);
		border-color: var(--atlas-teal);
	}
	.icon-btn[aria-pressed='true'] {
		background: var(--atlas-quiet);
		color: var(--atlas-ink);
	}
	.icon-btn:disabled {
		opacity: 0.4;
		cursor: default;
	}
	.icon-btn:focus-visible {
		outline: 2px solid var(--atlas-teal);
		outline-offset: 2px;
	}
</style>
