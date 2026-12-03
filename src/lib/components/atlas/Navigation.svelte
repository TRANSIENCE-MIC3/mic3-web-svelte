<script lang="ts">
	import { page } from '$app/state';

	const links = [
		{ href: '/', label: 'Explore' },
		{ href: '/models', label: 'Models' },
		{ href: '/workflows', label: 'Workflows' },
		{ href: '/showcase', label: 'Showcase' },
		{ href: '/maker', label: 'Maker' }
	];

	const current = (href: string) =>
		href === '/'
			? page.url.pathname === '/'
			: !href.includes('#') && page.url.pathname.startsWith(href);
</script>

<nav class="atlas-nav" aria-label="Main navigation">
	{#each links as { href, label } (href)}
		<a
			{href}
			aria-current={current(href) ? 'page' : undefined}
			class={href.includes('#') ? 'nav-secondary' : undefined}
		>
			{label}
		</a>
	{/each}
</nav>
