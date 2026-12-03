<script lang="ts">
	import { Badge } from '#lib/components/ui/badge/index.js';
	import * as Card from '#lib/components/ui/card/index.js';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
	const user = $derived(data.session?.user);
</script>

<svelte:head><title>Dashboard · MIC3</title></svelte:head>

<main class="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-6 py-12">
	<div class="flex flex-col gap-1">
		<h1 class="font-heading text-2xl font-semibold tracking-tight">
			Signed in as {user?.name ?? user?.email ?? user?.id}
		</h1>
		<p class="text-sm text-muted-foreground">
			Runs, artifacts and cached results land here once the control plane exposes them.
		</p>
	</div>

	<Card.Root>
		<Card.Header>
			<Card.Title class="flex items-center gap-2 text-base">
				<code class="font-mono text-sm">GET /users/me</code>
				<Badge variant="secondary">mic3-api</Badge>
			</Card.Title>
			<Card.Description>
				The application profile mic3-api resolved from the token's issuer/subject.
			</Card.Description>
		</Card.Header>
		<Card.Content>
			<pre class="overflow-x-auto rounded-md bg-muted/50 p-4 font-mono text-xs">{JSON.stringify(
					data.profile,
					null,
					2
				)}</pre>
		</Card.Content>
	</Card.Root>
</main>
