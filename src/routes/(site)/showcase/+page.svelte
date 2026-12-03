<script lang="ts">
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import SquarePen from '@lucide/svelte/icons/square-pen';

	import { ChartView, EXAMPLES } from '#lib/charts/index.js';
	import Footer from '#lib/components/atlas/Footer.svelte';
	import IconButton from '#lib/components/IconButton.svelte';
</script>

<svelte:head><title>Showcase · MIC3</title></svelte:head>

<main class="atlas">
	<div class="atlas-width app-page">
		<header class="intro">
			<div>
				<span class="eyebrow">IAMC chart engine</span>
				<h1>Showcase</h1>
				<p>
					Each figure is a saved spec over one dataset: query, transforms, encoding and display.
					Open any of them in the maker to change it.
				</p>
			</div>
			<a class="atlas-button" href="/maker">Open the maker <ArrowUpRight size={16} /></a>
		</header>

		<div class="gallery">
			{#each EXAMPLES as spec, i (spec.title)}
				<article>
					<ChartView {spec} lazy>
						{#snippet actions()}
							<IconButton label="Open in maker" href="/maker?example={i}"><SquarePen /></IconButton>
						{/snippet}
					</ChartView>
				</article>
			{/each}
		</div>
	</div>
	<Footer />
</main>

<style>
	.intro {
		display: flex;
		align-items: flex-end;
		justify-content: space-between;
		gap: 24px;
		margin-bottom: 36px;
	}
	.intro h1 {
		margin: 8px 0;
		font-size: clamp(32px, 4vw, 48px);
		letter-spacing: -0.04em;
	}
	.intro p {
		max-width: 620px;
		margin: 0;
		color: var(--atlas-muted);
		line-height: 1.6;
	}
	.gallery {
		display: grid;
		grid-template-columns: repeat(auto-fill, minmax(min(100%, 520px), 1fr));
		gap: 48px 56px;
	}
	article {
		min-width: 0;
		padding-top: 20px;
		border-top: 1px solid var(--atlas-divider);
	}
	@media (max-width: 760px) {
		.intro {
			flex-direction: column;
			align-items: flex-start;
		}
	}
</style>
