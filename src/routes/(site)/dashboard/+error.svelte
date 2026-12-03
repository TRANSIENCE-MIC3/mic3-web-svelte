<script lang="ts">
	import { refreshAll } from '$app/navigation';
	import { page } from '$app/state';

	import SignInButton from '#lib/components/SignInButton.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';
</script>

<main class="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center gap-6 px-6 py-16">
	<Alert.Root variant="destructive">
		<Alert.Title>Could not load your dashboard</Alert.Title>
		<Alert.Description class="text-pretty">
			The call to mic3-api did not succeed. If the API is not running yet, that is expected.
			<span class="mt-2 block font-mono text-xs text-muted-foreground">{page.error?.message}</span>
		</Alert.Description>
	</Alert.Root>
	<div class="flex gap-3">
		<Button onclick={() => refreshAll()}>Retry</Button>
		<SignInButton variant="ghost" callbackUrl="/dashboard">Sign in again</SignInButton>
	</div>
</main>
