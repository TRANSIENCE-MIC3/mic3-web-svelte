<script lang="ts">
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import type { Snippet } from 'svelte';

	/**
	 * Inspector accordion: amber uppercase header with a chevron; optional trailing
	 * control (a toggle, a count) that does not open the section.
	 */
	let {
		title,
		open = $bindable(true),
		muted = false,
		trailing,
		children
	}: {
		title: string;
		open?: boolean;
		/** Grey header: the section is off / not applicable. */
		muted?: boolean;
		trailing?: Snippet;
		children: Snippet;
	} = $props();
</script>

<section class="st-section" class:muted>
	<div class="head">
		<button type="button" class="toggle" aria-expanded={open} onclick={() => (open = !open)}>
			<span class="chev" class:open><ChevronRight size={12} /></span>
			{title}
		</button>
		{@render trailing?.()}
	</div>
	{#if open}<div class="body">{@render children()}</div>{/if}
</section>

<style>
	.st-section {
		border-bottom: 1px solid var(--st-border);
	}
	.head {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 8px;
		height: 32px;
		padding-right: 12px;
	}
	.toggle {
		display: flex;
		flex: 1;
		align-items: center;
		gap: 6px;
		height: 100%;
		padding: 0 12px;
		border: 0;
		background: none;
		font: inherit;
		font-size: var(--st-text-xs);
		font-weight: 700;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--st-accent);
		cursor: pointer;
		text-align: left;
	}
	.muted .toggle {
		color: var(--st-faint);
	}
	.chev {
		display: inline-grid;
		transition: transform var(--st-fast);
	}
	.chev.open {
		transform: rotate(90deg);
	}
	.body {
		display: grid;
		gap: 8px;
		padding: 2px 12px 14px;
	}
</style>
