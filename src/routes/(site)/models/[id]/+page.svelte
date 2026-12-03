<script lang="ts">
	import { goto } from '$app/navigation';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import Database from '@lucide/svelte/icons/database';
	import Info from '@lucide/svelte/icons/info';
	import Workflow from '@lucide/svelte/icons/workflow';

	import { findModel, models, relationshipsFor } from '#lib/atlas-data.js';
	import AtlasMap from '#lib/components/atlas/AtlasMap.svelte';
	import Footer from '#lib/components/atlas/Footer.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();

	const tabs = [
		{ id: 'overview', label: 'Overview' },
		{ id: 'io', label: 'Inputs & outputs' },
		{ id: 'connections', label: 'Connections' },
		{ id: 'versions', label: 'Versions & access' }
	] as const;
	type Tab = (typeof tabs)[number]['id'];

	const model = $derived(data.model);
	const index = $derived(models.findIndex((m) => m.id === model.id));
	const prev = $derived(models[(index - 1 + models.length) % models.length]);
	const next = $derived(models[(index + 1) % models.length]);
	const links = $derived(relationshipsFor(model.id));
	const neighbours = $derived(Array.from(new Set(links.flatMap((r) => [r.from, r.to]))));
	const replayable = $derived(model.availability === 'Replay available');

	let tab = $state<Tab>('overview');

	// Tabs are addressable (#io, #connections…) so a specific view can be linked.
	$effect(() => {
		void model.id; // re-read the hash when moving to another model
		const fromHash = () => {
			const h = location.hash.slice(1);
			tab = tabs.some((t) => t.id === h) ? (h as Tab) : 'overview';
		};
		fromHash();
		addEventListener('hashchange', fromHash);
		return () => removeEventListener('hashchange', fromHash);
	});

	function select(t: Tab) {
		tab = t;
		void goto(t === 'overview' ? location.pathname : `#${t}`, {
			replace: true,
			shallow: true,
			reset: false
		});
	}

	function onkeydown(e: KeyboardEvent) {
		const i = tabs.findIndex((t) => t.id === tab);
		const to =
			e.key === 'ArrowRight'
				? i + 1
				: e.key === 'ArrowLeft'
					? i - 1
					: e.key === 'Home'
						? 0
						: e.key === 'End'
							? tabs.length - 1
							: null;
		if (to === null) return;
		e.preventDefault();
		const t = tabs[(to + tabs.length) % tabs.length].id;
		select(t);
		document.getElementById(`tab-${t}`)?.focus();
	}
</script>

<svelte:head>
	<title>{model.name} · MIC3</title>
	<meta name="description" content={model.description} />
</svelte:head>

<main class="atlas">
	<div class="atlas-width app-page model-page">
		<nav class="breadcrumb" aria-label="Breadcrumb">
			<a href="/models"><ArrowLeft size={14} /> Models</a>
			<span aria-hidden="true">/</span>
			<span aria-current="page">{model.name}</span>
		</nav>

		<header class="model-hero">
			<div>
				<span class="eyebrow">{model.number} · {model.perspective} perspective</span>
				<h1>{model.name}</h1>
				<p class="model-lede">{model.detail}</p>
				<div class="model-tags">
					<span class="kind-tag {model.kind === 'Database' ? 'is-db' : ''}">
						{#if model.kind === 'Database'}<Database size={12} />{:else}<Workflow size={12} />{/if}
						{model.kind}
					</span>
					<span class="availability {replayable ? 'is-replay' : ''}">{model.availability}</span>
					{#if model.components.length > 1}
						<span class="components-note">Includes {model.components.join(' and ')}</span>
					{/if}
				</div>
			</div>
			<blockquote class="model-question">
				<span class="eyebrow">The question it answers</span>
				<p>{model.question}</p>
			</blockquote>
		</header>

		<div class="model-body">
			<section class="model-tabs-panel">
				<!-- svelte-ignore a11y_interactive_supports_focus -->
				<div class="tabs" role="tablist" aria-label="{model.name} details" {onkeydown}>
					{#each tabs as t (t.id)}
						<button
							id="tab-{t.id}"
							role="tab"
							aria-selected={tab === t.id}
							aria-controls="panel-{t.id}"
							tabindex={tab === t.id ? 0 : -1}
							onclick={() => select(t.id)}
						>
							{t.label}
						</button>
					{/each}
				</div>

				{#key tab}
					<div
						class="tab-panel"
						role="tabpanel"
						id="panel-{tab}"
						aria-labelledby="tab-{tab}"
						tabindex="0"
					>
						{#if tab === 'overview'}
							<h2>{model.description}</h2>
							<p>{model.detail}</p>
							<dl class="spec-list">
								<dt>Perspective</dt>
								<dd>{model.perspective}</dd>
								<dt>Component type</dt>
								<dd>
									{model.kind === 'Database'
										? 'Database — supplies data, does not execute'
										: 'Executable model'}
								</dd>
								<dt>Role in MIC3</dt>
								<dd>{model.role}</dd>
								<dt>Geographical &amp; temporal scope</dt>
								<dd class="pending">To be confirmed with the model owners</dd>
							</dl>
						{:else if tab === 'io'}
							<h2>What it needs, and what it gives.</h2>
							<div class="io-grid">
								<div>
									<span class="eyebrow">Typical inputs</span>
									<ul>
										{#each model.inputs as i (i)}<li>{i}</li>{/each}
									</ul>
								</div>
								<ArrowRight class="io-arrow" size={22} aria-hidden="true" />
								<div>
									<span class="eyebrow">Typical outputs</span>
									<ul>
										{#each model.outputs as o (o)}<li>{o}</li>{/each}
									</ul>
								</div>
							</div>
							<p class="tab-note">
								<Info size={15} /> Variable names, units and resolutions follow the model owners’ documentation
								once supplied.
							</p>
						{:else if tab === 'connections'}
							<h2>Where it connects.</h2>
							<ul class="connection-list">
								{#each links as r (r.id)}
									{@const outgoing = r.from === model.id}
									{@const other = findModel(outgoing ? r.to : r.from)!}
									<li>
										<span class="direction">{outgoing ? 'Sends to' : 'Receives from'}</span>
										<a href="/models/{other.id}">{other.name}</a>
										<span class="variable">{r.variable}</span>
										<span
											class="basis {r.basis === 'Described in the MIC3 brief'
												? 'is-described'
												: ''}"
										>
											{r.basis}
										</span>
									</li>
								{/each}
							</ul>
							<p class="tab-note">
								<Info size={15} /> A relationship on this map is not a validated coupling. Execution order
								and iteration need model-owner confirmation.
							</p>
						{:else}
							<h2>Versions &amp; access.</h2>
							<dl class="spec-list">
								<dt>Current version</dt>
								<dd class="pending">Not yet supplied</dd>
								<dt>Availability</dt>
								<dd>
									{replayable
										? 'Replay available — prepared series can be replayed in a workflow. The model itself is not executed.'
										: 'Documentation only — not yet available in workflows.'}
								</dd>
								<dt>Scientific validation</dt>
								<dd class="pending">Not assessed here. Availability is not a validation claim.</dd>
								<dt>Documentation</dt>
								<dd class="pending">Link to follow from the model owners</dd>
							</dl>
						{/if}
					</div>
				{/key}

				<div class="model-actions">
					{#if replayable}
						<a href="/workflows" class="atlas-button">
							Use in a workflow <ArrowUpRight size={16} />
						</a>
					{:else}
						<span class="disabled-reason"><Info size={15} /> Not yet available in workflows</span>
					{/if}
					<a href="/models/{next.id}" class="atlas-text-link">
						Next: {next.name}
						<ArrowRight size={16} />
					</a>
				</div>
			</section>

			<aside class="model-map" aria-label="{model.name} in the wider framework">
				<span class="eyebrow">In the framework</span>
				<AtlasMap
					label="{model.name} and the components it exchanges with"
					focus={[model.id, ...neighbours]}
					activeEdges={links.map((r) => r.id)}
					variables
					linked
					caption="Select a node to open that component"
				/>
			</aside>
		</div>

		<nav class="pager" aria-label="Other components">
			<a href="/models/{prev.id}">
				<ArrowLeft size={16} />
				<span><small>Previous</small>{prev.name}</span>
			</a>
			<a href="/models/{next.id}">
				<span><small>Next</small>{next.name}</span>
				<ArrowRight size={16} />
			</a>
		</nav>
	</div>
	<Footer />
</main>
