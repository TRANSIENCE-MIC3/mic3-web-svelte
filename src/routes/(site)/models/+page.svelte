<script lang="ts">
	import { goto } from '$app/navigation';
	import { page } from '$app/state';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import Database from '@lucide/svelte/icons/database';
	import Search from '@lucide/svelte/icons/search';
	import Workflow from '@lucide/svelte/icons/workflow';
	import X from '@lucide/svelte/icons/x';
	import { untrack } from 'svelte';

	import { models, relationshipsFor, type ModelId } from '#lib/atlas-data.js';
	import AtlasMap from '#lib/components/atlas/AtlasMap.svelte';
	import Footer from '#lib/components/atlas/Footer.svelte';
	import PageHeading from '#lib/components/atlas/PageHeading.svelte';

	const perspectives = models.map((m) => m.perspective);
	const initial = untrack(() => page.url.searchParams);

	let query = $state(initial.get('q') ?? '');
	let perspective = $state(
		perspectives.includes(initial.get('perspective') ?? '') ? initial.get('perspective')! : ''
	);
	let kind = $state(
		['Model', 'Database'].includes(initial.get('kind') ?? '') ? initial.get('kind')! : ''
	);
	let hovered = $state<ModelId | null>(null);

	const visible = $derived.by(() => {
		const q = query.trim().toLowerCase();
		return models.filter(
			(m) =>
				(!perspective || m.perspective === perspective) &&
				(!kind || m.kind === kind) &&
				`${m.name} ${m.components.join(' ')} ${m.perspective} ${m.description} ${m.role}`
					.toLowerCase()
					.includes(q)
		);
	});

	// Filters live in the URL so a filtered catalogue can be linked and survives back/forward.
	$effect(() => {
		// eslint-disable-next-line svelte/prefer-svelte-reactivity -- local, built and discarded per run
		const params = new URLSearchParams();
		if (query) params.set('q', query);
		if (perspective) params.set('perspective', perspective);
		if (kind) params.set('kind', kind);
		const search = params.toString();
		void goto(search ? `/models?${search}` : '/models', {
			replace: true,
			shallow: true,
			reset: false
		});
	});

	const filtered = $derived(Boolean(query || perspective || kind));
	const clear = () => {
		query = '';
		perspective = '';
		kind = '';
	};

	const focus = $derived(
		hovered
			? [hovered, ...relationshipsFor(hovered).flatMap((r) => [r.from, r.to])]
			: filtered
				? visible.map((m) => m.id)
				: undefined
	);
</script>

<svelte:head><title>Models · MIC3</title></svelte:head>

<main class="atlas">
	<div class="atlas-width app-page">
		<PageHeading
			eyebrow="The model ecosystem"
			title="Expertise,"
			emphasis="connected."
			lede="Six perspectives and the eight components behind them. Compare their roles, then open one to see what it needs and what it gives."
		/>

		<div class="catalogue-tools" role="search">
			<label class="search-field">
				<Search size={17} aria-hidden="true" />
				<span class="sr-only">Search models</span>
				<input bind:value={query} placeholder="Find a model or perspective…" />
			</label>
			<label class="select-field">
				<span>Perspective</span>
				<select bind:value={perspective}>
					<option value="">All perspectives</option>
					{#each perspectives as p (p)}<option>{p}</option>{/each}
				</select>
			</label>
			<label class="select-field">
				<span>Type</span>
				<select bind:value={kind}>
					<option value="">Models &amp; databases</option>
					<option value="Model">Models</option>
					<option value="Database">Databases</option>
				</select>
			</label>
			{#if filtered}
				<button class="atlas-text-link" onclick={clear}><X size={15} /> Clear</button>
			{/if}
			<span class="result-count" aria-live="polite">
				{visible.length} of {models.length} entries
			</span>
		</div>

		<div class="catalogue-layout catalogue-balanced">
			<div class="catalogue-table-wrap">
				<table class="catalogue-table">
					<caption class="sr-only">
						MIC3 components by perspective, type, role and availability
					</caption>
					<thead>
						<tr>
							<th scope="col">Component</th>
							<th scope="col">Type</th>
							<th scope="col">Role</th>
							<th scope="col">Availability</th>
						</tr>
					</thead>
					<tbody>
						{#each visible as m (m.id)}
							<tr onmouseenter={() => (hovered = m.id)} onmouseleave={() => (hovered = null)}>
								<th scope="row">
									<a
										href="/models/{m.id}"
										onfocus={() => (hovered = m.id)}
										onblur={() => (hovered = null)}
									>
										<span class="model-number">{m.number}</span>
										<span>
											<span class="eyebrow">{m.perspective}</span>
											<strong>{m.name}</strong>
											<small>{m.description}</small>
										</span>
										<ArrowUpRight size={17} class="row-arrow" />
									</a>
								</th>
								<td>
									<span class="kind-tag {m.kind === 'Database' ? 'is-db' : ''}">
										{#if m.kind === 'Database'}<Database size={12} />{:else}<Workflow
												size={12}
											/>{/if}
										{m.kind}
									</span>
								</td>
								<td>{m.role}</td>
								<td>
									<span
										class="availability {m.availability === 'Replay available' ? 'is-replay' : ''}"
									>
										{m.availability}
									</span>
								</td>
							</tr>
						{/each}
					</tbody>
				</table>
				{#if !visible.length}
					<div class="empty-state">
						<Search size={24} />
						<h2>No matching components</h2>
						<p>Try a different name, perspective or type.</p>
						<button class="atlas-button secondary" onclick={clear}>Clear filters</button>
					</div>
				{/if}
			</div>

			<aside class="catalogue-map" aria-label="Map of the components">
				<span class="eyebrow">Where they sit</span>
				<AtlasMap
					label="Map of MIC3 components; selected components are highlighted"
					{focus}
					activeEdges={hovered ? relationshipsFor(hovered).map((r) => r.id) : []}
					linked
				/>
				<p class="map-note">
					Hover or focus a row to see its relationships. Only the OPEN-GEM ⇄ OPEN-PROM exchange is
					described in detail; other links are conceptual.
				</p>
			</aside>
		</div>
	</div>
	<Footer />
</main>
