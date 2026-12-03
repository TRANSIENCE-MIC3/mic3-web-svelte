<script lang="ts">
	import Trash2 from '@lucide/svelte/icons/trash-2';

	import {
		Button,
		Chip,
		Field,
		IconButton,
		NumberField,
		Section,
		Select,
		Toggle
	} from '#lib/studio/index.js';
	import { resultsApiSample } from '../demo/synthetic.js';
	import { DIMS } from '../frame/types.js';
	import { PALETTES, PALETTE_IDS } from '../palette.js';
	import { CHART_TYPES, CHART_TYPE_IDS } from '../registry/types.js';
	import type { Encoding, HeightPreset } from '../spec/types.js';
	import {
		TRANSFORM_LABELS,
		type Transform,
		type TransformType
	} from '../transforms/transforms.js';
	import { TYPE_ICONS } from './icons.js';
	import type { MakerState } from './state.svelte.js';
	import StepEditor from './StepEditor.svelte';

	let { m }: { m: MakerState } = $props();

	const spec = $derived(m.spec);
	const frame = $derived(m.source.frame);
	const type = $derived(CHART_TYPES[spec.chart.type]);
	const resolved = $derived(m.prepared?.encoding);
	let paste = $state('');

	const DIM_CHOICES = ['auto', 'none', ...DIMS] as const;
	const HEIGHTS: HeightPreset[] = ['compact', 'medium', 'tall'];

	function addStep(kind: TransformType) {
		const years = frame.years;
		const v = frame.dims.variable;
		const total = v.find((x) => !x.includes('|')) ?? v[0] ?? '';
		const steps: Record<TransformType, Transform> = {
			yearRange: { type: 'yearRange', from: years[0], to: years.at(-1) },
			interpolate: { type: 'interpolate', step: 'auto' },
			dropEmptyYears: { type: 'dropEmptyYears' },
			aggregate: { type: 'aggregate', over: 'model', stat: 'median', band: 'minmax' },
			indexTo: { type: 'indexTo', year: years[0] ?? 2020, as: 'percent' },
			shareOf: { type: 'shareOf', total },
			changeInShare: { type: 'changeInShare', total, baseYear: years[0] ?? 2020, as: 'points' },
			diffVs: {
				type: 'diffVs',
				dim: 'scenario',
				reference: frame.dims.scenario[0] ?? '',
				as: 'percent'
			},
			cumulative: { type: 'cumulative', from: years[0] },
			convertUnit: { type: 'convertUnit', to: frame.dims.unit[0] ?? '' },
			threshold: { type: 'threshold', rules: [{ op: '>', value: 0 }], logic: 'all' }
		};
		spec.transforms.push(steps[kind]);
		m.openStep = spec.transforms.length - 1;
		if (kind === 'aggregate' && spec.chart.type === 'line') m.setType('band');
	}

	const display = (
		key: 'legend' | 'labels' | 'interactive' | 'yIncludeZero' | 'bridgeGaps',
		def: boolean
	) => spec.display[key] ?? def;

	const TITLES = {
		data: 'Data',
		query: 'Query',
		chart: 'Chart',
		transforms: 'Transforms',
		display: 'Display'
	};
</script>

<div class="inspector">
	<header>{TITLES[m.panel]}</header>
	<div class="scroll">
		{#if m.panel === 'data'}
			<Section title="Source">
				<Field label="Source">
					<Select
						label="Source"
						value={spec.source.kind === 'inline' ? 'inline' : 'dataset'}
						options={[
							{ value: 'dataset', label: 'Synthetic demo data' },
							{ value: 'inline', label: 'Pasted data' }
						]}
						onchange={(v) => {
							spec.query = {};
							spec.transforms = [];
							spec.source =
								v === 'inline'
									? {
											kind: 'inline',
											format: 'auto',
											data: paste || JSON.stringify(resultsApiSample())
										}
									: { kind: 'dataset', id: 'synthetic' };
						}}
					/>
				</Field>
				<p class="st-hint">
					{m.source.provenance?.label ?? 'Pasted data'} · {frame.points.length.toLocaleString()} values
					·
					{frame.dims.model.length} models · {frame.dims.scenario.length} scenarios ·
					{frame.dims.region.length} regions · {frame.dims.variable.length} variables
				</p>
			</Section>
			{#if spec.source.kind === 'inline'}
				<Section title="Paste">
					<textarea
						class="st-input"
						rows="8"
						bind:value={paste}
						placeholder="IAMC wide CSV, long CSV or results-API JSON"></textarea>
					<div class="row">
						<Button
							variant="primary"
							disabled={!paste.trim()}
							onclick={() =>
								spec.source.kind === 'inline' && (spec.source = { ...spec.source, data: paste })}
						>
							Load
						</Button>
						<Button
							variant="ghost"
							onclick={() => (paste = JSON.stringify(resultsApiSample(), null, 1))}
						>
							API sample
						</Button>
					</div>
				</Section>
			{/if}
			<Section title="Reading checks">
				{#each m.source.checks as c, i (i)}
					<p class="check {c.level}"><b>{c.level}</b>{c.title}</p>
				{:else}
					<p class="st-hint">Read without repairs.</p>
				{/each}
			</Section>
		{:else if m.panel === 'query'}
			{#each DIMS.filter((d) => frame.dims[d].length > 1) as dim (dim)}
				<Section title={dim}>
					{#snippet trailing()}
						{#if spec.query[dim]?.length}
							<button class="clear" onclick={() => delete spec.query[dim]}>All</button>
						{/if}
					{/snippet}
					<div class="chips">
						{#each frame.dims[dim] as value (value)}
							<Chip
								pressed={spec.query[dim]?.includes(value) ?? false}
								title={value}
								onclick={() => m.toggleValue(dim, value)}
							>
								{value}
							</Chip>
						{/each}
					</div>
				</Section>
			{/each}
			<Section title="Years">
				<Field label="From">
					<NumberField
						label="From year"
						value={spec.query.years?.[0]}
						placeholder={String(frame.years[0] ?? '')}
						onchange={(v) =>
							(spec.query.years =
								v === undefined
									? undefined
									: [v, spec.query.years?.[1] ?? frame.years.at(-1) ?? v])}
					/>
				</Field>
				<Field label="To">
					<NumberField
						label="To year"
						value={spec.query.years?.[1]}
						placeholder={String(frame.years.at(-1) ?? '')}
						onchange={(v) =>
							(spec.query.years =
								v === undefined ? undefined : [spec.query.years?.[0] ?? frame.years[0] ?? v, v])}
					/>
				</Field>
			</Section>
		{:else if m.panel === 'chart'}
			<Section title="Type">
				<div class="types">
					{#each CHART_TYPE_IDS as id (id)}
						{@const Icon = TYPE_ICONS[id]}
						<button
							class="type"
							aria-pressed={spec.chart.type === id}
							title={CHART_TYPES[id].description}
							onclick={() => m.setType(id)}
						>
							<Icon size={16} />
							<span>{CHART_TYPES[id].label}</span>
						</button>
					{/each}
				</div>
				<p class="st-hint">{type.description}</p>
			</Section>
			{#if spec.chart.type !== 'table'}
				<Section title="Encoding">
					{#if type.controls.categoryAxis}
						<Field label="Axis">
							<Select
								label="Category axis"
								bind:value={spec.chart.encoding.x}
								options={['auto', 'year', ...DIMS] as Encoding['x'][]}
							/>
						</Field>
					{/if}
					{#if type.controls.categoryAxis && resolved?.x !== 'year'}
						<Field label="Year">
							<Select
								label="Year shown"
								value={String(spec.chart.encoding.year ?? 'latest')}
								options={['latest', 'first', ...frame.years.map(String)]}
								onchange={(v) =>
									(spec.chart.encoding.year = v === 'latest' || v === 'first' ? v : Number(v))}
							/>
						</Field>
					{/if}
					<Field label="Colour">
						<Select
							label="Colour by"
							bind:value={spec.chart.encoding.color}
							options={DIM_CHOICES}
						/>
					</Field>
					{#if type.controls.dash}
						<Field label="Dash">
							<Select
								label="Dash by"
								value={spec.chart.encoding.dash ?? 'auto'}
								options={DIM_CHOICES}
								onchange={(v) => (spec.chart.encoding.dash = v)}
							/>
						</Field>
					{/if}
					{#if spec.chart.type !== 'heatmap' && spec.chart.type !== 'scatter'}
						<Field label="Panels">
							<Select
								label="Small multiples by"
								value={spec.chart.encoding.facet ?? 'none'}
								options={DIM_CHOICES}
								onchange={(v) => (spec.chart.encoding.facet = v)}
							/>
						</Field>
					{/if}
					{#if type.controls.scatterVariables}
						<Field label="x variable" stack>
							<Select
								label="x variable"
								value={spec.chart.options?.xVariable ?? ''}
								options={frame.dims.variable}
								onchange={(v) => (spec.chart.options = { ...spec.chart.options, xVariable: v })}
							/>
						</Field>
						<Field label="y variable" stack>
							<Select
								label="y variable"
								value={spec.chart.options?.yVariable ?? ''}
								options={frame.dims.variable}
								onchange={(v) => (spec.chart.options = { ...spec.chart.options, yVariable: v })}
							/>
						</Field>
					{/if}
					{#if resolved}
						<p class="st-hint resolved">
							→ x <b>{resolved.x}</b>{resolved.year ? ` (${resolved.year})` : ''} · colour
							<b>{resolved.color ?? '–'}</b>{#if resolved.dash}
								· dash <b>{resolved.dash}</b>{/if}{#if resolved.facet}
								· panels <b>{resolved.facet}</b>{/if}
						</p>
					{/if}
				</Section>
				{#if type.controls.stack || type.controls.sort || type.controls.normalize}
					<Section title="Layout">
						{#if type.controls.stack}
							<Field label="Stacked">
								<Toggle
									label="Stacked"
									bind:checked={
										() => spec.chart.encoding.stack ?? false, (v) => (spec.chart.encoding.stack = v)
									}
								/>
							</Field>
						{/if}
						{#if type.controls.normalize}
							<Field label="100 %">
								<Toggle
									label="Normalise to 100 %"
									bind:checked={
										() => spec.chart.options?.normalize ?? false,
										(v) => (spec.chart.options = { ...spec.chart.options, normalize: v })
									}
								/>
							</Field>
						{/if}
						{#if type.controls.sort}
							<Field label="Sort">
								<Select
									label="Sort categories"
									value={spec.chart.options?.sort ?? 'none'}
									options={[
										{ value: 'none', label: 'Data order' },
										{ value: 'desc', label: 'Largest first' },
										{ value: 'asc', label: 'Smallest first' }
									]}
									onchange={(v) => (spec.chart.options = { ...spec.chart.options, sort: v })}
								/>
							</Field>
						{/if}
					</Section>
				{/if}
			{/if}
		{:else if m.panel === 'transforms'}
			{#each spec.transforms as step, i (i)}
				<Section
					title="{i + 1} · {TRANSFORM_LABELS[step.type]}"
					bind:open={() => m.openStep === i, (v) => (m.openStep = v ? i : null)}
				>
					{#snippet trailing()}
						<IconButton label="Remove step" onclick={() => spec.transforms.splice(i, 1)}>
							<Trash2 />
						</IconButton>
					{/snippet}
					<StepEditor bind:step={spec.transforms[i]} {frame} />
				</Section>
			{:else}
				<p class="empty st-hint">No steps. Data is charted as loaded.</p>
			{/each}
			<div class="add">
				<Select
					label="Add a step"
					value={'' as TransformType | ''}
					options={[
						{ value: '', label: '+ Add a step…' },
						...Object.entries(TRANSFORM_LABELS).map(([value, label]) => ({
							value: value as TransformType,
							label
						}))
					]}
					onchange={(v) => v && addStep(v)}
				/>
			</div>
		{:else}
			<Section title="Palette">
				<div class="swatches">
					{#each PALETTE_IDS as id (id)}
						<button
							class="swatch"
							aria-pressed={(spec.display.palette ?? 'atlas') === id}
							aria-label={PALETTES[id].label}
							title={PALETTES[id].label}
							style:background="conic-gradient({PALETTES[id].colors
								.slice(0, 4)
								.map((c, i) => `${c} ${i * 25}% ${(i + 1) * 25}%`)
								.join(', ')})"
							onclick={() => (spec.display.palette = id)}
						></button>
					{/each}
				</div>
			</Section>
			<Section title="Size">
				<div class="chips">
					{#each HEIGHTS as h (h)}
						<Chip
							pressed={(spec.display.height ?? 'medium') === h}
							onclick={() => (spec.display.height = h)}
						>
							{h}
						</Chip>
					{/each}
				</div>
				<p class="st-hint">Used where the chart is embedded; the maker fills the canvas.</p>
			</Section>
			<Section title="Show">
				{#each [['legend', 'Legend', true], ['labels', 'Value labels', false], ['interactive', 'Tooltip', true], ['yIncludeZero', 'Include zero', true], ['bridgeGaps', 'Bridge gaps', true]] as const as [key, label, def] (key)}
					<Field {label}>
						<Toggle
							{label}
							bind:checked={() => display(key, def), (v) => (spec.display[key] = v)}
						/>
					</Field>
				{/each}
			</Section>
		{/if}
	</div>
</div>

<style>
	.inspector {
		display: flex;
		flex-direction: column;
		min-height: 0;
		background: var(--st-panel);
		border-right: 1px solid var(--st-border);
	}
	header {
		display: flex;
		align-items: center;
		height: 36px;
		padding: 0 12px;
		border-bottom: 1px solid var(--st-border);
		font-size: var(--st-text-md);
		font-weight: 700;
		color: var(--st-text);
		flex: none;
	}
	.scroll {
		flex: 1;
		min-height: 0;
		overflow-y: auto;
	}
	.row {
		display: flex;
		gap: 6px;
	}
	.chips {
		display: flex;
		flex-wrap: wrap;
		gap: 4px;
	}
	.clear {
		padding: 0;
		border: 0;
		background: none;
		font: inherit;
		font-size: var(--st-text-sm);
		color: var(--st-muted);
		cursor: pointer;
	}
	.clear:hover {
		color: var(--st-accent);
	}
	.types {
		display: grid;
		grid-template-columns: repeat(4, 1fr);
		gap: 4px;
	}
	.type {
		display: grid;
		justify-items: center;
		gap: 4px;
		height: 52px;
		padding: 8px 2px 6px;
		border: 1px solid var(--st-border-strong);
		border-radius: var(--st-radius);
		background: var(--st-raised);
		font: inherit;
		font-size: var(--st-text-xs);
		color: var(--st-muted);
		cursor: pointer;
	}
	.type:hover {
		color: var(--st-text);
	}
	.type[aria-pressed='true'] {
		border-color: var(--st-accent-line);
		background: var(--st-accent-soft);
		color: var(--st-accent);
	}
	.resolved b {
		font-weight: 600;
		color: var(--st-text);
	}
	.swatches {
		display: flex;
		gap: 10px;
	}
	.swatch {
		width: 22px;
		height: 22px;
		padding: 0;
		border: 2px solid var(--st-panel);
		border-radius: 50%;
		outline: 1px solid var(--st-border-strong);
		cursor: pointer;
	}
	.swatch[aria-pressed='true'] {
		outline: 2px solid var(--st-accent);
	}
	.add {
		padding: 12px;
	}
	.empty {
		padding: 12px;
	}
	.check {
		display: grid;
		grid-template-columns: 52px 1fr;
		margin: 0;
		font-size: var(--st-text-sm);
		color: var(--st-text);
	}
	.check b {
		font-size: var(--st-text-xs);
		font-weight: 600;
		text-transform: uppercase;
		color: var(--st-muted);
	}
	.check.fixed b {
		color: var(--st-success);
	}
	.check.caveat b {
		color: var(--st-warning);
	}
	.check.error b {
		color: var(--st-danger);
	}
</style>
