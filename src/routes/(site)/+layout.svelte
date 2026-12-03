<script lang="ts">
	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<div class="flex min-h-full flex-col">
	<SiteHeader />
	<div id="main-content" class="flex min-w-0 flex-1 flex-col">
		{@render children()}
	</div>
</div>
