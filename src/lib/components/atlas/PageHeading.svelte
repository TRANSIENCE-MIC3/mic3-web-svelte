<script lang="ts">
	import type { Snippet } from 'svelte';

	let {
		eyebrow,
		title,
		emphasis,
		lede,
		aside
	}: { eyebrow: string; title: string; emphasis?: string; lede: string; aside?: Snippet } =
		$props();
</script>

<header class="page-heading">
	<div>
		<span class="eyebrow">{eyebrow}</span>
		<h1>
			{title}
			{#if emphasis}<em>{emphasis}</em>{/if}
		</h1>
		<p>{lede}</p>
	</div>
	{@render aside?.()}
</header>
