<script lang="ts">
	import type { Snippet } from 'svelte';
	import type { HTMLButtonAttributes } from 'svelte/elements';

	/**
	 * Studio button. `primary` is amber (one per bar), `outline` is the bordered secondary,
	 * `ghost` is text with an icon. All share one height so a bar of them lines up.
	 */
	type Props = HTMLButtonAttributes & {
		variant?: 'primary' | 'outline' | 'ghost';
		href?: string;
		children: Snippet;
	};
	let { variant = 'ghost', href, children, class: className = '', ...rest }: Props = $props();
</script>

{#if href}
	<a class="st-btn {variant} {className}" {href}>{@render children()}</a>
{:else}
	<button type="button" class="st-btn {variant} {className}" {...rest}>{@render children()}</button>
{/if}

<style>
	.st-btn {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		height: 26px;
		padding: 0 10px;
		border: 1px solid transparent;
		border-radius: var(--st-radius);
		background: none;
		font: inherit;
		font-size: var(--st-text-md);
		color: var(--st-text);
		white-space: nowrap;
		cursor: pointer;
		text-decoration: none;
		transition:
			background var(--st-fast),
			border-color var(--st-fast),
			color var(--st-fast);
	}
	.st-btn :global(svg) {
		width: 14px;
		height: 14px;
		flex: none;
		color: var(--st-muted);
	}
	.ghost:hover:not(:disabled) {
		background: var(--st-hover);
	}
	.outline {
		border-color: var(--st-border-strong);
	}
	.outline:hover:not(:disabled) {
		background: var(--st-hover);
		border-color: #4a4a4a;
	}
	.primary {
		background: var(--st-accent);
		border-color: var(--st-accent);
		color: var(--st-accent-ink);
		font-weight: 600;
	}
	.primary :global(svg) {
		color: var(--st-accent-ink);
	}
	.primary:hover:not(:disabled) {
		background: var(--st-accent-hover);
		border-color: var(--st-accent-hover);
	}
	.st-btn:disabled {
		opacity: 0.4;
		cursor: default;
	}
</style>
