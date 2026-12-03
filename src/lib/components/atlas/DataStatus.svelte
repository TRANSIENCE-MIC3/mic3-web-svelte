<script lang="ts">
	import type { Snippet } from 'svelte';
	import CircleDot from '@lucide/svelte/icons/circle-dot';

	/** Provenance chip: sits beside any figure built from prepared, illustrative values. */
	let { children }: { children?: Snippet } = $props();
</script>

<span class="data-status">
	<CircleDot size={12} aria-hidden="true" />
	{#if children}{@render children()}{:else}Illustrative data{/if}
</span>
