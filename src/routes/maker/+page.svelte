<script lang="ts">
	import { page } from '$app/state';

	import { EXAMPLES } from '#lib/charts/index.js';
	import Maker from '#lib/charts/maker/Maker.svelte';
	import { MakerState } from '#lib/charts/maker/state.svelte.js';

	/**
	 * Full-screen tool, outside the site chrome. Opens a shared link (`#spec=…`), a gallery
	 * example (`?example=n`), or the first example.
	 */
	const index = $derived(
		Math.min(
			EXAMPLES.length - 1,
			Math.max(0, Number(page.url.searchParams.get('example') ?? 0) || 0)
		)
	);
	const initial = $derived(MakerState.fromHash(page.url.hash) ?? EXAMPLES[index]);
</script>

<svelte:head><title>Chart Maker · MIC3</title></svelte:head>

{#key initial}
	<Maker {initial} />
{/key}
