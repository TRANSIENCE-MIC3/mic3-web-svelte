<script lang="ts">
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import ChevronUp from '@lucide/svelte/icons/chevron-up';
	import Copy from '@lucide/svelte/icons/copy';

	import { Button, DataGrid, IconButton, Tabs } from '#lib/studio/index.js';
	import { formatValue } from '../format.js';
	import { toWide } from '../frame/frame.js';
	import { DIMS } from '../frame/types.js';
	import { migrateSpec } from '../spec/migrate.js';
	import type { MakerState } from './state.svelte.js';

	/** Data · Spec · Checks, under the canvas (the reference tool's data panel). */
	let { m }: { m: MakerState } = $props();

	let tab = $state<'data' | 'spec' | 'checks'>('data');
	let text = $state('');
	let editing = $state(false);
	let error = $state('');

	const frame = $derived(m.prepared?.frame);
	const wide = $derived(frame ? toWide(frame) : { columns: [], rows: [] });
	const dimCols = $derived(
		frame ? DIMS.filter((d) => frame.varying.includes(d) || d === 'variable' || d === 'unit') : []
	);
	const columns = $derived([...dimCols, ...(frame?.years.map(String) ?? [])]);
	const checks = $derived(m.prepared?.checks ?? []);
	const issues = $derived(checks.filter((c) => c.level === 'caveat' || c.level === 'error').length);

	// The Spec tab follows the spec, except while it is being edited.
	$effect(() => {
		const next = JSON.stringify($state.snapshot(m.spec), null, 2);
		if (!editing) text = next;
	});

	function apply() {
		try {
			m.load(migrateSpec(JSON.parse(text)));
			error = '';
			editing = false;
		} catch (e) {
			error = (e as Error).message;
		}
	}
</script>

<section class="drawer" class:closed={!m.drawerOpen}>
	<Tabs
		tabs={[
			{ id: 'data', label: 'Data' },
			{ id: 'spec', label: 'Spec' },
			{ id: 'checks', label: 'Checks' }
		]}
		bind:value={tab}
		badge={(id) => (id === 'checks' ? issues : 0)}
	>
		{#snippet trailing()}
			<div class="tools">
				{#if frame}
					<span class="count st-mono">{wide.rows.length} series · {frame.years.length} years</span>
				{/if}
				<IconButton
					label={m.drawerOpen ? 'Collapse' : 'Expand'}
					onclick={() => (m.drawerOpen = !m.drawerOpen)}
				>
					{#if m.drawerOpen}<ChevronDown />{:else}<ChevronUp />{/if}
				</IconButton>
			</div>
		{/snippet}
	</Tabs>

	{#if m.drawerOpen}
		<div class="body">
			{#if tab === 'data'}
				<DataGrid
					{columns}
					rows={wide.rows}
					numeric={(c) => /^\d{4}$/.test(c)}
					format={(v, c) =>
						/^\d{4}$/.test(c) ? (v === null ? '' : formatValue(v)) : String(v ?? '')}
				/>
			{:else if tab === 'spec'}
				<div class="spec">
					<textarea
						class="st-input"
						bind:value={text}
						onfocus={() => (editing = true)}
						spellcheck="false"
						aria-label="Chart spec (JSON)"></textarea>
					<div class="spec-bar">
						<Button variant="primary" onclick={apply} disabled={!editing}>Apply</Button>
						<Button variant="ghost" onclick={() => navigator.clipboard.writeText(text)}>
							<Copy /> Copy
						</Button>
						<span class="st-hint">
							Paste a v2 spec or an IAM PARIS v1 config — it is migrated on apply.
						</span>
						{#if error}<span class="error">{error}</span>{/if}
					</div>
				</div>
			{:else}
				<ul class="checks">
					{#each checks as c, i (i)}
						<li class={c.level}>
							<b>{c.level}</b>
							<span>
								{c.title}{#if c.detail}<small>{c.detail}</small>{/if}
							</span>
						</li>
					{:else}
						<li class="info"><b>ok</b><span>No repairs or caveats.</span></li>
					{/each}
				</ul>
			{/if}
		</div>
	{/if}
</section>

<style>
	.drawer {
		display: flex;
		flex-direction: column;
		height: 280px;
		border-top: 1px solid var(--st-border);
		background: var(--st-panel);
	}
	.drawer.closed {
		height: 35px;
	}
	.tools {
		display: flex;
		align-items: center;
		gap: 10px;
	}
	.count {
		font-size: var(--st-text-sm);
		color: var(--st-faint);
	}
	.body {
		flex: 1;
		min-height: 0;
	}
	.spec {
		display: flex;
		flex-direction: column;
		gap: 8px;
		height: 100%;
		padding: 10px 12px;
	}
	.spec textarea {
		flex: 1;
		min-height: 0;
	}
	.spec-bar {
		display: flex;
		align-items: center;
		gap: 8px;
	}
	.error {
		font-size: var(--st-text-sm);
		color: var(--st-danger);
	}
	.checks {
		display: grid;
		align-content: start;
		gap: 6px;
		height: 100%;
		margin: 0;
		padding: 10px 12px;
		overflow-y: auto;
		list-style: none;
		font-size: var(--st-text-md);
	}
	.checks li {
		display: grid;
		grid-template-columns: 64px 1fr;
	}
	.checks b {
		font-size: var(--st-text-xs);
		font-weight: 700;
		letter-spacing: 0.08em;
		text-transform: uppercase;
		color: var(--st-muted);
	}
	.checks .fixed b {
		color: var(--st-success);
	}
	.checks .caveat b {
		color: var(--st-warning);
	}
	.checks .error b {
		color: var(--st-danger);
	}
	.checks small {
		display: block;
		color: var(--st-muted);
	}
</style>
