<script lang="ts">
	import type { Snippet } from 'svelte';
	import Loader2 from '@lucide/svelte/icons/loader-2';

	import { Button, type ButtonSize, type ButtonVariant } from '#lib/components/ui/button/index.js';

	type Props = {
		callbackUrl?: string;
		/**
		 * Keycloak identity-provider alias. Keycloak is the broker, so "Continue with
		 * Google" is this same flow with idp="google" — the token contract mic3-api
		 * validates does not change.
		 */
		idp?: string;
		variant?: ButtonVariant;
		size?: ButtonSize;
		class?: string;
		children?: Snippet;
	};

	// The rest (variant, size, class) goes straight to the shadcn Button.
	let { callbackUrl = '/dashboard', idp, children, ...button }: Props = $props();

	let pending = $state(false);
	const href = $derived(
		`/api/auth/signin?${new URLSearchParams({ callbackUrl, ...(idp ? { idp } : {}) })}`
	);
</script>

<!-- A full navigation (not client routing): the server redirects to Keycloak. -->
<Button
	{...button}
	{href}
	data-sveltekit-reload
	aria-disabled={pending}
	onclick={() => (pending = true)}
>
	{#if pending}<Loader2 class="animate-spin" />{/if}
	{#if children}{@render children()}{:else}Sign in{/if}
</Button>
