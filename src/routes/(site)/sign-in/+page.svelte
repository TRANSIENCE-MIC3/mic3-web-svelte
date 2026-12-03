<script lang="ts">
	import { page } from '$app/state';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';

	import SignInButton from '#lib/components/SignInButton.svelte';
	import * as Card from '#lib/components/ui/card/index.js';
	import { APP_NAME } from '#lib/config.js';

	// The sign-in route re-validates this server-side; it only ever redirects same-origin.
	const callbackUrl = $derived(page.url.searchParams.get('callbackUrl') ?? '/dashboard');
</script>

<svelte:head><title>Sign in · {APP_NAME}</title></svelte:head>

<main class="mx-auto flex w-full max-w-md flex-1 flex-col justify-center px-6 py-16">
	<Card.Root>
		<Card.Header>
			<Card.Title class="text-xl">Sign in to {APP_NAME}</Card.Title>
			<Card.Description class="text-pretty">
				Authentication is handled by the {APP_NAME} identity provider. You will be redirected there and
				back again — {APP_NAME} never sees your password.
			</Card.Description>
		</Card.Header>
		<Card.Content class="flex flex-col gap-6">
			<SignInButton class="w-full" {callbackUrl}>Continue with {APP_NAME}</SignInButton>
			<!--
				Brokered identity providers (Google, GitHub, institutional, EOSC) get added here as
				<SignInButton idp="google" />, once the realm has them configured.
			-->
			<a
				href="/"
				class="inline-flex items-center gap-1.5 self-start text-sm text-muted-foreground transition-colors hover:text-foreground"
			>
				<ArrowLeft class="size-3.5" /> Back to home
			</a>
		</Card.Content>
	</Card.Root>
</main>
