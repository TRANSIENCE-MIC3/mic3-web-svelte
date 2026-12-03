<script lang="ts">
	import { Field, NumberField, Select } from '#lib/studio/index.js';
	import { DIMS, type Dim, type IamcFrame } from '../frame/types.js';
	import { unitTargets, type Stat, type Transform } from '../transforms/transforms.js';

	/** The parameters of one transform step, edited in place. `frame` = unfiltered source. */
	let { step = $bindable(), frame }: { step: Transform; frame: IamcFrame } = $props();

	const years = $derived(frame.years);
	const variables = $derived(frame.dims.variable);
	const units = $derived([...new Set(frame.dims.unit.flatMap((u) => [u, ...unitTargets(u)]))]);
	const STATS: Stat[] = ['median', 'mean', 'sum', 'min', 'max'];
</script>

{#if step.type === 'yearRange' || step.type === 'cumulative'}
	<Field label="From"><NumberField label="From year" bind:value={step.from} /></Field>
	<Field label="To"><NumberField label="To year" bind:value={step.to} /></Field>
{:else if step.type === 'interpolate'}
	<Field label="Grid">
		<Select
			label="Interpolation grid"
			value={String(step.step ?? 'auto')}
			options={[
				{ value: 'auto', label: 'Years present' },
				{ value: '5', label: 'Every 5 years' },
				{ value: '1', label: 'Every year' }
			]}
			onchange={(v) =>
				step.type === 'interpolate' && (step.step = v === 'auto' ? 'auto' : Number(v))}
		/>
	</Field>
{:else if step.type === 'dropEmptyYears'}
	<p class="st-hint">Removes years with no value in any series.</p>
{:else if step.type === 'aggregate'}
	<Field label="Over">
		<Select label="Aggregate over" bind:value={step.over} options={DIMS} />
	</Field>
	<Field label="Statistic">
		<Select label="Statistic" bind:value={step.stat} options={STATS} />
	</Field>
	<Field label="Band">
		<Select
			label="Band"
			value={step.band ?? 'none'}
			options={[
				{ value: 'none', label: 'None' },
				{ value: 'minmax', label: 'Min – max' },
				{ value: 'iqr', label: 'Interquartile' }
			]}
			onchange={(v) => step.type === 'aggregate' && (step.band = v === 'none' ? null : v)}
		/>
	</Field>
{:else if step.type === 'indexTo'}
	<Field label="Base year">
		<Select label="Base year" bind:value={step.year} options={years} />
	</Field>
	<Field label="As">
		<Select
			label="Express as"
			bind:value={step.as}
			options={[
				{ value: 'percent', label: '% change' },
				{ value: 'index', label: 'Index = 100' },
				{ value: 'ratio', label: 'Ratio' },
				{ value: 'diff', label: 'Difference' }
			]}
		/>
	</Field>
{:else if step.type === 'shareOf' || step.type === 'changeInShare'}
	<Field label="Total" stack>
		<Select label="Total variable" bind:value={step.total} options={variables} />
	</Field>
	{#if step.type === 'changeInShare'}
		<Field label="Base year">
			<Select label="Base year" bind:value={step.baseYear} options={years} />
		</Field>
		<Field label="As">
			<Select
				label="Express as"
				bind:value={step.as}
				options={[
					{ value: 'points', label: 'Percentage points' },
					{ value: 'percent', label: '% change' }
				]}
			/>
		</Field>
	{/if}
{:else if step.type === 'diffVs'}
	<Field label="Dimension">
		<Select
			label="Dimension"
			value={step.dim}
			options={DIMS}
			onchange={(d: Dim) =>
				step.type === 'diffVs' && ((step.dim = d), (step.reference = frame.dims[d][0] ?? ''))}
		/>
	</Field>
	<Field label="Reference" stack>
		<Select label="Reference" bind:value={step.reference} options={frame.dims[step.dim]} />
	</Field>
	<Field label="As">
		<Select
			label="Express as"
			bind:value={step.as}
			options={[
				{ value: 'percent', label: '%' },
				{ value: 'diff', label: 'Difference' }
			]}
		/>
	</Field>
{:else if step.type === 'convertUnit'}
	<Field label="To unit" stack>
		<Select label="Target unit" bind:value={step.to} options={units} />
	</Field>
{:else if step.type === 'threshold'}
	{#each step.rules as rule, i (i)}
		<Field label="Rule {i + 1}">
			<Select
				label="Operator"
				bind:value={rule.op}
				options={['>', '>=', '<', '<=', 'between', 'outside'] as const}
			/>
			<NumberField label="Value" bind:value={rule.value} />
			{#if rule.op === 'between' || rule.op === 'outside'}
				<NumberField label="Upper value" bind:value={rule.max} />
			{/if}
		</Field>
	{/each}
	<Field label="Combine">
		<Select
			label="Combine rules"
			bind:value={step.logic}
			options={[
				{ value: 'all', label: 'All rules' },
				{ value: 'any', label: 'Any rule' }
			]}
		/>
	</Field>
	<button
		type="button"
		class="add-rule"
		onclick={() => step.type === 'threshold' && step.rules.push({ op: '>', value: 0 })}
	>
		+ Add rule
	</button>
{/if}

<style>
	.add-rule {
		justify-self: start;
		padding: 0;
		border: 0;
		background: none;
		font: inherit;
		font-size: var(--st-text-sm);
		color: var(--st-accent);
		cursor: pointer;
	}
</style>
