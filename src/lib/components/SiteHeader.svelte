<script lang="ts">
	import { page } from '$app/state';

	import AtlasNavigation from './atlas/Navigation.svelte';
	import SignInButton from './SignInButton.svelte';
	import UserMenu from './UserMenu.svelte';

	const session = $derived(page.data.session);
</script>

<header class="atlas-header">
	<a href="#main-content" class="skip-link">Skip to content</a>
	<div class="atlas-header-inner">
		<a href="/" class="atlas-wordmark" aria-label="MIC3 home">MIC<span>3</span></a>
		<AtlasNavigation />
		<div class="header-account">
			{#if session}
				<UserMenu name={session.user.name} email={session.user.email} image={session.user.image} />
			{:else}
				<SignInButton size="sm" variant="ghost" />
			{/if}
		</div>
	</div>
</header>
