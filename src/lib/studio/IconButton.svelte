<script lang="ts">
	import type { Snippet } from 'svelte';

	/** Studio icon-only button, 26×26 — the same height as `Button`. */
	type Props = {
		label: string;
		pressed?: boolean;
		disabled?: boolean;
		onclick?: (e: MouseEvent) => void;
		children: Snippet;
	};
	let { label, pressed, disabled = false, onclick, children }: Props = $props();
</script>

<button
	type="button"
	class="st-icon-btn"
	aria-label={label}
	title={label}
	aria-pressed={pressed}
	{disabled}
	{onclick}
>
	{@render children()}
</button>

<style>
	.st-icon-btn {
		display: inline-grid;
		place-items: center;
		width: 26px;
		height: 26px;
		padding: 0;
		border: 0;
		border-radius: var(--st-radius);
		background: none;
		color: var(--st-muted);
		cursor: pointer;
		transition:
			background var(--st-fast),
			color var(--st-fast);
	}
	.st-icon-btn :global(svg) {
		width: 14px;
		height: 14px;
	}
	.st-icon-btn:hover:not(:disabled) {
		background: var(--st-hover);
		color: var(--st-text);
	}
	.st-icon-btn[aria-pressed='true'] {
		color: var(--st-accent);
	}
	.st-icon-btn:disabled {
		opacity: 0.4;
		cursor: default;
	}
</style>
