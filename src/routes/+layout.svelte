<script lang="ts">
	import './layout.css';

	import { Toaster } from '#lib/components/ui/sonner/index.js';
	import { APP_DESCRIPTION, APP_NAME } from '#lib/config.js';
	import type { LayoutProps } from './$types';

	/** Global styles and head only. The site chrome lives in `(site)/+layout.svelte`, so
	 * full-screen tools (`/maker`) can opt out of it. */
	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<title>{APP_NAME} · Connected models</title>
	<meta name="description" content={APP_DESCRIPTION} />
	<link rel="icon" href="/favicon.ico" />
</svelte:head>

{@render children()}
<Toaster />
