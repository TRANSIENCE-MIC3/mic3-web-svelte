<script lang="ts">
	import ChartNoAxesCombined from '@lucide/svelte/icons/chart-no-axes-combined';
	import FileDown from '@lucide/svelte/icons/file-down';
	import Image from '@lucide/svelte/icons/image';
	import Table2 from '@lucide/svelte/icons/table-2';
	import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
	import { tick, untrack, type Component, type Snippet } from 'svelte';

	import ButtonGroup from '#lib/components/ButtonGroup.svelte';
	import IconButton from '#lib/components/IconButton.svelte';
	import { toCsv } from '../frame/frame.js';
	import type { FrameResult } from '../frame/types.js';
	import { getChartLoader, prepare, type Prepared } from '../pipeline.js';
	import { requestKey } from '../query/loader.js';
	import {
		heightOf,
		type ChartSpec,
		type ChartTypeId,
		type DisplayOptions
	} from '../spec/types.js';
	import ChartLegend from './ChartLegend.svelte';
	import DataTable from './DataTable.svelte';
	import { composeSvg, download, slug } from './export.js';
	import AreaRenderer from './renderers/AreaRenderer.svelte';
	import BarRenderer from './renderers/BarRenderer.svelte';
	import HeatmapRenderer from './renderers/HeatmapRenderer.svelte';
	import LineRenderer from './renderers/LineRenderer.svelte';
	import ScatterRenderer from './renderers/ScatterRenderer.svelte';
	import type { RendererProps } from './renderers/types.js';

	/**
	 * spec → loader → transforms → encoding → registry → renderer (blueprint §7.8).
	 *
	 * Everything downstream of the request is `$derived`: changing a transform, the
	 * encoding or the display re-draws without re-fetching, and a new spec re-derives
	 * (no `{#key}` remounts). The body has a fixed height in every state — loading,
	 * error, chart, table — so nothing around it ever moves.
	 */
	type Props = {
		spec: ChartSpec;
		/** Host override of display options (last wins). */
		display?: DisplayOptions;
		/** Pinned series colours (board colour sync). */
		colorMap?: Record<string, string>;
		/** Wait until the chart is near the viewport before loading. */
		lazy?: boolean;
		header?: boolean;
		toolbar?: boolean;
		/** Take the container's height instead of the display preset (full-screen hosts). */
		fill?: boolean;
		/** Extra toolbar buttons from the host (e.g. "Open in maker"). */
		actions?: Snippet;
		/** The pipeline result, for hosts (the editor's data grid). */
		prepared?: Prepared | null;
	};

	let {
		spec,
		display,
		colorMap,
		lazy = false,
		header = true,
		toolbar = true,
		fill = false,
		actions,
		prepared = $bindable(null)
	}: Props = $props();

	const loader = getChartLoader();
	const RENDERERS: Partial<
		Record<ChartTypeId, Component<RendererProps & Record<string, unknown>>>
	> = {
		line: LineRenderer,
		band: LineRenderer,
		area: AreaRenderer,
		column: BarRenderer,
		bar: BarRenderer,
		scatter: ScatterRenderer,
		heatmap: HeatmapRenderer
	};

	let visible = $state(false);
	let loaded = $state.raw<FrameResult | null>(null);
	let error = $state<string | null>(null);
	let loading = $state(false);
	let view = $state<'chart' | 'table'>('chart');
	let body = $state<HTMLElement>();
	let filledHeight = $state(0);

	const key = $derived(requestKey(spec.source, spec.query));

	const nearViewport = (el: HTMLElement) => {
		if (!lazy) {
			visible = true;
			return;
		}
		const io = new IntersectionObserver(
			([e]) => {
				if (e.isIntersecting) {
					visible = true;
					io.disconnect();
				}
			},
			{ rootMargin: '400px' }
		);
		io.observe(el);
		return () => io.disconnect();
	};

	// Fetch only when the request changes; a stale request is aborted (blueprint §7.7).
	$effect(() => {
		void key;
		if (!visible) return;
		const ctrl = new AbortController();
		loading = true;
		error = null;
		const [source, query] = untrack(() => [
			$state.snapshot(spec.source),
			$state.snapshot(spec.query)
		]);
		loader.load(source, query, { signal: ctrl.signal }).then(
			(r) => {
				loaded = r;
				loading = false;
			},
			(e: Error) => {
				if (e.name === 'AbortError') return;
				error = e.message;
				loading = false;
			}
		);
		return () => ctrl.abort();
	});

	const result = $derived(loaded ? prepare(spec, loaded, { display, colorMap }) : null);
	$effect(() => {
		prepared = result;
	});

	const height = $derived(
		fill
			? Math.max(160, filledHeight)
			: heightOf(result?.display.height ?? display?.height ?? spec.display.height ?? 'medium')
	);
	const type = $derived(spec.chart.type);
	const Renderer = $derived(RENDERERS[type]);
	const issues = $derived(
		(result?.checks ?? []).filter((c) => c.level === 'caveat' || c.level === 'error')
	);
	const provenance = $derived(loaded?.provenance);

	export function downloadCsv() {
		if (!result) return;
		const preamble = [
			spec.title,
			provenance ? `${provenance.label}${provenance.detail ? ` — ${provenance.detail}` : ''}` : ''
		].filter(Boolean);
		download(toCsv(result.frame, preamble), 'text/csv;charset=utf-8', `${slug(spec.title)}.csv`);
	}

	/** Exports the figure even from the table view: it is drawn for the export, then restored. */
	export async function downloadSvg() {
		if (!result || type === 'table') return;
		const previous = view;
		view = 'chart';
		await tick();
		if (body) download(composeSvg(body, spec.title), 'image/svg+xml', `${slug(spec.title)}.svg`);
		view = previous;
	}
</script>

<figure class="chart-view" class:fill {@attach nearViewport}>
	{#if header || toolbar}
		<div class="head">
			<div class="titles">
				{#if header}
					<h3 class="title">{spec.title}</h3>
					{#if spec.description}<p>{spec.description}</p>{/if}
				{/if}
			</div>
			{#if toolbar}
				<div class="tools">
					{#if type !== 'table'}
						<ButtonGroup label="View">
							<IconButton label="Chart" pressed={view === 'chart'} onclick={() => (view = 'chart')}>
								<ChartNoAxesCombined />
							</IconButton>
							<IconButton label="Table" pressed={view === 'table'} onclick={() => (view = 'table')}>
								<Table2 />
							</IconButton>
						</ButtonGroup>
					{/if}
					<ButtonGroup label="Download">
						<IconButton label="Download data (CSV)" disabled={!result} onclick={downloadCsv}>
							<FileDown />
						</IconButton>
						{#if type !== 'table'}
							<IconButton label="Download figure (SVG)" disabled={!result} onclick={downloadSvg}>
								<Image />
							</IconButton>
						{/if}
					</ButtonGroup>
					{@render actions?.()}
				</div>
			{/if}
		</div>
	{/if}

	<div class="meta">
		{#if result && type !== 'scatter' && type !== 'heatmap' && type !== 'table'}
			<span class="unit">{result.model.unitLabel}</span>
			{#if result.display.legend}<ChartLegend legend={result.model.legend} />{/if}
		{/if}
	</div>

	<div class="body-frame" bind:clientHeight={filledHeight}>
		<div class="body" bind:this={body} style:height="{height}px">
			{#if error}
				<div class="state error"><TriangleAlert size={16} /> {error}</div>
			{:else if !result}
				<div class="state" aria-busy="true"><span class="pulse"></span></div>
			{:else if result.model.empty}
				<div class="state">No data for this selection.</div>
			{:else if type === 'table' || view === 'table'}
				<DataTable frame={result.frame} {height} />
			{:else if result.rejected}
				<div class="state">{result.rejected}</div>
			{:else if Renderer}
				<Renderer
					prepared={result}
					{spec}
					{height}
					band={type === 'band'}
					horizontal={type === 'bar'}
				/>
			{/if}
			{#if loading && result}<span class="refreshing" aria-hidden="true"></span>{/if}
		</div>
	</div>

	<div class="foot">
		{#if provenance}<span class="provenance">
				{provenance.label}{provenance.detail ? ` · ${provenance.detail}` : ''}
			</span>{/if}
		{#each issues as c, i (i)}
			<span class="issue" class:error={c.level === 'error'} title={c.detail}>{c.title}</span>
		{/each}
	</div>
</figure>

<style>
	.chart-view {
		display: flex;
		flex-direction: column;
		gap: 10px;
		min-width: 0;
		margin: 0;
	}
	.chart-view.fill {
		height: 100%;
	}
	.head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 16px;
		/* Two lines of description, reserved: cards in a row keep their charts aligned. */
		min-height: 32px;
	}
	.title {
		margin: 0;
		font-size: 15px;
		font-weight: 700;
		line-height: 1.3;
		letter-spacing: -0.01em;
		color: var(--atlas-ink);
	}
	.titles p {
		margin: 3px 0 0;
		font-size: 13px;
		line-height: 1.5;
		color: var(--atlas-muted);
	}
	.tools {
		display: flex;
		align-items: center;
		gap: 8px;
		flex: none;
	}
	.meta {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 6px 20px;
		min-height: 18px;
	}
	.unit {
		font-size: 12px;
		color: var(--atlas-muted);
	}
	.body-frame {
		min-width: 0;
	}
	.fill .body-frame {
		flex: 1;
		min-height: 0;
	}
	.body {
		position: relative;
		min-width: 0;
		overflow: hidden;
	}
	.state {
		display: grid;
		place-items: center;
		height: 100%;
		padding: 0 24px;
		border: 1px dashed var(--atlas-divider);
		border-radius: var(--atlas-radius-control);
		font-size: 13px;
		text-align: center;
		color: var(--atlas-muted);
	}
	.state.error {
		display: flex;
		justify-content: center;
		align-items: center;
		gap: 8px;
		color: var(--atlas-error);
	}
	.pulse {
		width: 40%;
		height: 2px;
		border-radius: 2px;
		background: linear-gradient(90deg, transparent, var(--atlas-teal), transparent);
		animation: slide 1.2s ease-in-out infinite;
	}
	@keyframes slide {
		from {
			transform: translateX(-60%);
		}
		to {
			transform: translateX(60%);
		}
	}
	.refreshing {
		position: absolute;
		top: 0;
		left: 0;
		right: 0;
		height: 2px;
		background: linear-gradient(90deg, transparent, var(--atlas-teal), transparent);
	}
	.foot {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 12px;
		min-height: 16px;
		font-size: 11px;
		color: var(--atlas-muted);
	}
	.issue {
		color: var(--atlas-warning);
	}
	.issue.error {
		color: var(--atlas-error);
	}
</style>
