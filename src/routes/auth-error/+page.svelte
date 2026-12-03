<script lang="ts">
	import { page } from '$app/state';

	import SignInButton from '#lib/components/SignInButton.svelte';
	import * as Alert from '#lib/components/ui/alert/index.js';
	import { Button } from '#lib/components/ui/button/index.js';

	const MESSAGES: Record<string, { title: string; description: string }> = {
		Configuration: {
			title: 'Sign-in is misconfigured',
			description:
				'The server could not start the login flow. Check OIDC_ISSUER_URL, OIDC_CLIENT_ID and AUTH_SECRET, and that the realm is reachable.'
		},
		AccessDenied: {
			title: 'Access denied',
			description:
				'The identity provider refused the sign-in. Your account may not be permitted to use this application.'
		},
		Verification: {
			title: 'This sign-in link is no longer valid',
			description: 'It may have expired or already been used. Start again.'
		}
	};
	const FALLBACK = {
		title: 'Sign-in failed',
		description:
			'Something went wrong while signing you in. Try again, and check the server logs if it keeps happening.'
	};

	const code = $derived(page.url.searchParams.get('error') ?? undefined);
	const message = $derived((code && MESSAGES[code]) || FALLBACK);
</script>

<svelte:head><title>Sign-in failed · MIC3</title></svelte:head>

<main class="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-6 px-6 py-16">
	<Alert.Root variant="destructive">
		<Alert.Title>{message.title}</Alert.Title>
		<Alert.Description class="text-pretty">
			{message.description}
			{#if code}<span class="mt-2 block font-mono text-xs text-muted-foreground">
					error={code}
				</span>{/if}
		</Alert.Description>
	</Alert.Root>
	<div class="flex gap-3">
		<SignInButton>Try again</SignInButton>
		<Button href="/" variant="ghost">Back to home</Button>
	</div>
</main>
