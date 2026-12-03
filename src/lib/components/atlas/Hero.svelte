<script lang="ts">
	import ArrowDown from '@lucide/svelte/icons/arrow-down';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';

	import {
		findModel,
		models,
		relationships,
		relationshipsFor,
		type ModelId,
		type Relationship
	} from '#lib/atlas-data.js';
	import AtlasMap from './AtlasMap.svelte';
	import FlowField from './FlowField.svelte';

	/**
	 * The landing hero: the model architecture, large and unframed, fitted to the window.
	 * Selecting a model swaps the intro copy for that model's question and exchanges.
	 *
	 * Layout rule: hovering or selecting never changes the size of anything. Every copy
	 * variant is rendered into the same grid cell, so the cell is always as tall as the
	 * tallest one, and only visibility changes.
	 */
	let selected = $state<ModelId | null>(null);
	let preview = $state<ModelId | null>(null);

	const active = $derived(preview ?? selected);
	const activeModel = $derived(findModel(active));
	const links = $derived(active ? relationshipsFor(active) : []);
	const described = relationships.filter((r) => r.basis === 'Described in the MIC3 brief');

	const focus = $derived(active ? [active, ...links.flatMap((r) => [r.from, r.to])] : undefined);
	// Nothing selected: lead with the one exchange the brief describes.
	const activeEdges = $derived(active ? links.map((r) => r.id) : described.map((r) => r.id));

	const nameOf = (id: ModelId) => findModel(id)?.name ?? id;

	// Leaving a node clears the preview after a short grace, so crossing from one node to
	// the next (or a hair outside a hit area) never flickers back to the intro.
	let leaveTimer: ReturnType<typeof setTimeout> | undefined;
	function onpreview(id: ModelId | null) {
		clearTimeout(leaveTimer);
		if (id) preview = id;
		else leaveTimer = setTimeout(() => (preview = null), 140);
	}

	/** "Energy prices (OPEN-GEM, FORECAST-Sites / ITOM)": one entry per variable. */
	function summarise(list: Relationship[], side: 'from' | 'to') {
		const variables = list.map((r) => r.variable).filter((v, i, all) => all.indexOf(v) === i);
		return variables
			.map((v) => {
				const names = list.filter((r) => r.variable === v).map((r) => nameOf(r[side]));
				return `${v} (${names.join(', ')})`;
			})
			.join(' · ');
	}

	// Computed once: the copy for every model exists up front (see the layout rule above).
	const panels = models.map((m) => {
		const own = relationshipsFor(m.id);
		return {
			model: m,
			inputs: summarise(
				own.filter((r) => r.to === m.id),
				'from'
			),
			outputs: summarise(
				own.filter((r) => r.from === m.id),
				'to'
			)
		};
	});
</script>

<section class="hero atlas-width" aria-labelledby="hero-title">
	<div class="hero-head">
		<h1 id="hero-title">
			See the connections.<br /><span class="soft">Explore what <em>comes next.</em></span>
		</h1>

		<div class="hero-copy">
			<div class="panel" class:shown={!active} inert={Boolean(active)}>
				<h2>The connected picture.</h2>
				<p>
					OPEN-GEM and OPEN-PROM exchange economic drivers and energy prices. The other links show
					complementary perspectives. Select a model to explore its role.
				</p>
				<a class="atlas-text-link" href="#perspectives">
					Meet the perspectives <ArrowDown size={14} />
				</a>
			</div>

			{#each panels as { model, inputs, outputs } (model.id)}
				<div class="panel" class:shown={active === model.id} inert={active !== model.id}>
					<span class="eyebrow">{model.number} · {model.perspective}</span>
					<h2>{model.name}</h2>
					<p>{model.question}</p>
					<dl>
						{#if inputs}<dt>In</dt>
							<dd>{inputs}</dd>{/if}
						{#if outputs}<dt>Out</dt>
							<dd>{outputs}</dd>{/if}
					</dl>
					<a class="atlas-text-link" href="/models/{model.id}">
						Open {model.name}
						<ArrowUpRight size={15} />
					</a>
				</div>
			{/each}
		</div>
		<p class="sr-only" aria-live="polite">
			{activeModel ? `${activeModel.name}: ${activeModel.question}` : ''}
		</p>
	</div>

	<div class="map-stage">
		<FlowField {activeEdges} />
		<AtlasMap
			class="hero-map"
			label="MIC3 model architecture. Select a model to see its exchanges."
			{focus}
			{activeEdges}
			variables
			{selected}
			onselect={(id) => {
				selected = id as ModelId | null;
				clearTimeout(leaveTimer);
				preview = null;
			}}
			onpreview={(id) => onpreview(id as ModelId | null)}
		/>
	</div>
</section>

<style>
	/* Fits the window under the 72px sticky header; the map takes whatever is left. */
	.hero {
		display: flex;
		flex-direction: column;
		height: calc(100svh - 73px);
		min-height: 560px;
		padding-top: clamp(24px, 4vh, 48px);
		padding-bottom: clamp(16px, 3vh, 32px);
	}
	.hero-head {
		display: grid;
		grid-template-columns: minmax(0, 1fr) minmax(260px, 360px);
		align-items: end;
		gap: clamp(24px, 5vw, 64px);
		flex: none;
	}
	h1 {
		margin: 0;
		font-size: clamp(36px, 4.5vw, 64px);
		line-height: 1.06;
		letter-spacing: -0.055em;
		color: var(--atlas-ink);
	}
	.soft {
		color: var(--atlas-muted);
	}
	h1 em {
		font-style: normal;
		color: var(--atlas-teal);
	}
	/* All panels share one cell: its height is the tallest panel's, always. */
	.hero-copy {
		display: grid;
		align-items: end;
	}
	.panel {
		grid-area: 1 / 1;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 8px;
		visibility: hidden;
		opacity: 0;
		transition:
			opacity var(--atlas-fast) var(--atlas-ease),
			visibility 0s linear var(--atlas-fast);
	}
	.panel.shown {
		visibility: visible;
		opacity: 1;
		transition: opacity var(--atlas-fast) var(--atlas-ease);
	}
	h2 {
		margin: 0;
		font-size: 17px;
		letter-spacing: -0.025em;
		color: var(--atlas-ink);
	}
	.panel p {
		margin: 0;
		font-size: 14px;
		line-height: 1.7;
		color: var(--atlas-muted);
	}
	dl {
		display: grid;
		grid-template-columns: auto 1fr;
		gap: 2px 10px;
		margin: 0;
		font-size: 13px;
		line-height: 1.5;
	}
	dt {
		font-family: var(--atlas-mono);
		font-size: 11px;
		line-height: 1.8;
		color: var(--atlas-teal);
	}
	dd {
		margin: 0;
		color: var(--atlas-ink);
	}
	.panel a {
		margin-top: 4px;
	}
	/* The flow canvas and the SVG map share one box, so particles ride the drawn curves. */
	.map-stage {
		position: relative;
		flex: 1 1 0;
		min-height: 0;
		display: flex;
		margin-top: clamp(8px, 2vh, 24px);
	}
	.map-stage :global(.hero-map) {
		position: relative;
		z-index: 1;
	}
	.hero :global(.hero-map) {
		flex: 1 1 0;
		min-width: 0;
		min-height: 0;
		display: flex;
		margin: 0;
	}
	/* Scales to fit the leftover height (the viewBox keeps its aspect, centred). */
	.hero :global(.hero-map svg) {
		width: 100%;
		height: 100%;
	}
	@media (max-width: 760px) {
		.hero {
			height: auto;
			min-height: 0;
		}
		.hero-head {
			grid-template-columns: 1fr;
			gap: 16px;
		}
		/* The flow canvas and the SVG map share one box, so particles ride the drawn curves. */
		.map-stage {
			position: relative;
			flex: 1 1 0;
			min-height: 0;
			display: flex;
			margin-top: clamp(8px, 2vh, 24px);
		}
		.map-stage :global(.hero-map) {
			position: relative;
			z-index: 1;
		}
		.hero :global(.hero-map) {
			flex: none;
		}
		.hero :global(.hero-map svg) {
			height: auto;
		}
	}
</style>
