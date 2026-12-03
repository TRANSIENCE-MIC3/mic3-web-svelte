<script lang="ts">
	import ChartNoAxesCombined from '@lucide/svelte/icons/chart-no-axes-combined';
	import Database from '@lucide/svelte/icons/database';
	import Funnel from '@lucide/svelte/icons/funnel';
	import Palette from '@lucide/svelte/icons/palette';
	import Plus from '@lucide/svelte/icons/plus';
	import Workflow from '@lucide/svelte/icons/workflow';

	import { IconButton, RailItem, Toggle } from '#lib/studio/index.js';
	import { DIMS } from '../frame/types.js';
	import { CHART_TYPES } from '../registry/types.js';
	import { TRANSFORM_LABELS } from '../transforms/transforms.js';
	import type { MakerState } from './state.svelte.js';

	/** The left rail: what you are editing, as a tree; quick display toggles at the bottom. */
	let { m }: { m: MakerState } = $props();

	const spec = $derived(m.spec);
	const frame = $derived(m.source.frame);
	const queried = $derived(DIMS.filter((d) => frame.dims[d].length > 1));

	const QUICK = [
		['legend', 'Legend', true],
		['labels', 'Value labels', false],
		['interactive', 'Tooltip', true],
		['yIncludeZero', 'Include zero', true],
		['bridgeGaps', 'Bridge gaps', true]
	] as const;
</script>

<nav class="rail" aria-label="Chart parts">
	<div class="tree">
		<RailItem
			icon={Database}
			label="Data"
			selected={m.panel === 'data'}
			onclick={() => (m.panel = 'data')}
		/>

		<RailItem
			icon={Funnel}
			label="Query"
			selected={m.panel === 'query'}
			onclick={() => (m.panel = 'query')}
		/>
		{#each queried as dim (dim)}
			{@const n = spec.query[dim]?.length ?? 0}
			<RailItem depth={1} label="{dim} · {n ? n : 'all'}" onclick={() => (m.panel = 'query')} />
		{/each}

		<RailItem
			icon={ChartNoAxesCombined}
			label="Chart · {CHART_TYPES[spec.chart.type].label}"
			selected={m.panel === 'chart'}
			onclick={() => (m.panel = 'chart')}
		/>

		<RailItem
			icon={Workflow}
			label="Transforms"
			selected={m.panel === 'transforms'}
			onclick={() => (m.panel = 'transforms')}
		>
			{#snippet trailing()}
				<IconButton label="Add a step" onclick={() => (m.panel = 'transforms')}>
					<Plus />
				</IconButton>
			{/snippet}
		</RailItem>
		{#each spec.transforms as step, i (i)}
			<RailItem
				depth={1}
				label="{i + 1}. {TRANSFORM_LABELS[step.type]}"
				selected={m.panel === 'transforms' && m.openStep === i}
				onclick={() => {
					m.panel = 'transforms';
					m.openStep = i;
				}}
			/>
		{/each}

		<RailItem
			icon={Palette}
			label="Display"
			selected={m.panel === 'display'}
			onclick={() => (m.panel = 'display')}
		/>
	</div>

	<div class="quick">
		{#each QUICK as [key, label, def] (key)}
			<div class="quick-row">
				<span>{label}</span>
				<Toggle
					{label}
					bind:checked={() => spec.display[key] ?? def, (v) => (spec.display[key] = v)}
				/>
			</div>
		{/each}
	</div>
</nav>

<style>
	.rail {
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		min-height: 0;
		background: var(--st-panel);
		border-right: 1px solid var(--st-border);
	}
	.tree {
		display: grid;
		align-content: start;
		gap: 1px;
		padding: 8px 6px;
		overflow-y: auto;
		min-height: 0;
	}
	.quick {
		display: grid;
		gap: 2px;
		padding: 8px 6px 10px;
		border-top: 1px solid var(--st-border);
	}
	.quick-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		height: 26px;
		padding: 0 10px;
		font-size: var(--st-text-md);
		color: var(--st-muted);
	}
</style>
