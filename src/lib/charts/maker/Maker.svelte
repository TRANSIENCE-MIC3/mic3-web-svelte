<script lang="ts">
	import { untrack } from 'svelte';

	import '#lib/studio/index.js';
	import ChartView from '../components/ChartView.svelte';
	import { download, slug } from '../components/export.js';
	import { getChartLoader } from '../pipeline.js';
	import type { ChartSpec } from '../spec/types.js';
	import Drawer from './Drawer.svelte';
	import Inspector from './Inspector.svelte';
	import Rail from './Rail.svelte';
	import { MakerState } from './state.svelte.js';
	import TopBar from './TopBar.svelte';

	/**
	 * The chart maker: a full-screen spec editor on the Studio design system.
	 *
	 *   top bar ─────────────────────────────────────────────
	 *   rail │ inspector │ canvas (white chart surface)
	 *        │           ├─ drawer: Data · Spec · Checks
	 */
	let { initial }: { initial: ChartSpec } = $props();

	const m = new MakerState(untrack(() => initial));
	const loader = getChartLoader();
	let view = $state<ReturnType<typeof ChartView>>();

	// Unfiltered source for chips and options; only re-read when the source changes.
	const sourceKey = $derived(JSON.stringify(m.spec.source));
	$effect(() => {
		void sourceKey;
		const ctrl = new AbortController();
		const s: ChartSpec['source'] = untrack(() => $state.snapshot(m.spec.source));
		loader.load(s, {}, { signal: ctrl.signal }).then(
			(r) => (m.source = r),
			() => {}
		);
		return () => ctrl.abort();
	});

	// Undo history: every edit, coalesced.
	$effect(() => {
		m.record(JSON.stringify($state.snapshot(m.spec)));
	});

	function onexport(kind: 'csv' | 'svg' | 'json') {
		if (kind === 'csv') view?.downloadCsv();
		else if (kind === 'svg') void view?.downloadSvg();
		else
			download(
				JSON.stringify($state.snapshot(m.spec), null, 2),
				'application/json',
				`${slug(m.spec.title)}.json`
			);
	}

	function onkeydown(e: KeyboardEvent) {
		const target = e.target as HTMLElement;
		if (target.closest('input, textarea, select, [contenteditable]')) return;
		const mod = e.ctrlKey || e.metaKey;
		if (mod && e.key.toLowerCase() === 'z') {
			e.preventDefault();
			if (e.shiftKey) m.redo();
			else m.undo();
		} else if (mod && e.key.toLowerCase() === 'y') {
			e.preventDefault();
			m.redo();
		}
	}
</script>

<svelte:window {onkeydown} />

<div class="studio maker">
	<TopBar {m} {onexport} onreset={() => m.load(initial)} />
	<Rail {m} />
	<Inspector {m} />
	<main class="stage">
		<div class="canvas">
			<div class="surface">
				<ChartView
					bind:this={view}
					spec={m.spec}
					bind:prepared={m.prepared}
					header={false}
					toolbar={false}
					fill
				/>
			</div>
		</div>
		<Drawer {m} />
	</main>
</div>

<style>
	.maker {
		display: grid;
		grid-template-columns: 184px 280px minmax(0, 1fr);
		grid-template-rows: var(--st-bar) minmax(0, 1fr);
		height: 100svh;
		overflow: hidden;
	}
	.maker > :global(:first-child) {
		grid-column: 1 / -1;
	}
	.stage {
		display: flex;
		flex-direction: column;
		min-width: 0;
		min-height: 0;
	}
	.canvas {
		flex: 1;
		min-height: 0;
		padding: 14px;
	}
	/* The chart sits on paper, as it will be published; the tool around it stays dark. */
	.surface {
		height: 100%;
		padding: 18px 20px 12px;
		border-radius: var(--st-radius);
		background: #fff;
		color: #172b2a;
	}
</style>
