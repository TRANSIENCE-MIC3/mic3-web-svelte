<script lang="ts">
	import './layout.css';

	import SiteHeader from '#lib/components/SiteHeader.svelte';
	import { Toaster } from '#lib/components/ui/sonner/index.js';
	import { APP_DESCRIPTION, APP_NAME } from '#lib/config.js';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<title>{APP_NAME} · Connected models</title>
	<meta name="description" content={APP_DESCRIPTION} />
	<link rel="icon" href="/favicon.ico" />
</svelte:head>

<div class="flex min-h-full flex-col">
	<SiteHeader />
	<div id="main-content" class="flex min-w-0 flex-1 flex-col">
		{@render children()}
	</div>
</div>
<Toaster />
