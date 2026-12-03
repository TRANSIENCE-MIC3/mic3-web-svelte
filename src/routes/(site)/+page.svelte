<script lang="ts">
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import Database from '@lucide/svelte/icons/database';
	import Workflow from '@lucide/svelte/icons/workflow';

	import { models } from '#lib/atlas-data.js';
	import Footer from '#lib/components/atlas/Footer.svelte';
	import Hero from '#lib/components/atlas/Hero.svelte';
	import { reveal } from '#lib/components/atlas/reveal.js';
</script>

<main class="atlas landing">
	<Hero />

	<section
		class="atlas-width landing-perspectives"
		id="perspectives"
		aria-labelledby="perspectives-title"
	>
		<div class="atlas-reveal" {@attach reveal}>
			<div class="section-title">
				<div>
					<span class="eyebrow">02 / Six perspectives</span>
					<h2 id="perspectives-title">
						Different expertise.
						<br />
						<em>Shared possibilities.</em>
					</h2>
				</div>
				<p>
					Each perspective answers its own question. Six perspectives are not six executable models:
					some hold several models, and one is a database.
				</p>
			</div>
		</div>
		<ol class="perspective-list">
			{#each models as m (m.id)}
				<li class="atlas-reveal" {@attach reveal}>
					<a href="/models/{m.id}" class="perspective-row">
						<span class="model-number">{m.number}</span>
						<span class="perspective-name">
							<span class="eyebrow">{m.perspective}</span>
							<strong>{m.name}</strong>
						</span>
						<span class="perspective-question">{m.question}</span>
						<span class="perspective-meta">
							<span class="kind-tag {m.kind === 'Database' ? 'is-db' : ''}">
								{#if m.kind === 'Database'}<Database size={12} />{:else}<Workflow size={12} />{/if}
								{m.kind}
							</span>
							<span class="availability">{m.availability}</span>
						</span>
						<ArrowUpRight size={18} class="row-arrow" />
					</a>
				</li>
			{/each}
		</ol>
		<a class="atlas-text-link" href="/models">
			Compare all components in the catalogue <ArrowRight size={16} />
		</a>
	</section>
	<Footer />
</main>
