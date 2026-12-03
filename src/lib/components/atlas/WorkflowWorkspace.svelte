<script lang="ts">
	import AlertTriangle from '@lucide/svelte/icons/triangle-alert';
	import ArrowRight from '@lucide/svelte/icons/arrow-right';
	import ArrowUpRight from '@lucide/svelte/icons/arrow-up-right';
	import Check from '@lucide/svelte/icons/check';
	import Circle from '@lucide/svelte/icons/circle';
	import GitBranch from '@lucide/svelte/icons/git-branch';
	import History from '@lucide/svelte/icons/history';
	import Info from '@lucide/svelte/icons/info';
	import Loader2 from '@lucide/svelte/icons/loader-2';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import ShieldCheck from '@lucide/svelte/icons/shield-check';
	import Wrench from '@lucide/svelte/icons/wrench';

	import { caseIds, cases, type CaseId } from '#lib/atlas-data.js';
	import SignInButton from '../SignInButton.svelte';
	import AtlasMap from './AtlasMap.svelte';
	import DataStatus from './DataStatus.svelte';
	import Footer from './Footer.svelte';
	import PageHeading from './PageHeading.svelte';
	import type { NodeState } from './map-geometry.js';

	type Stage = 'configure' | 'review' | 'run';
	type Validation = 'idle' | 'validating' | 'blocked';
	type RunStatus = 'queued' | 'running' | 'succeeded' | 'cancelled';
	type Replay = {
		id: string;
		caseId: CaseId;
		status: RunStatus;
		started: number;
		finished?: number;
	};
	type ReplayNode = 'open-gem' | 'open-prom' | 'result';

	const steps = [
		{ id: 'configure', label: 'Configure' },
		{ id: 'review', label: 'Review' },
		{ id: 'run', label: 'Replay & inspect' }
	] as const;

	const events: { label: string; node?: ReplayNode }[] = [
		{ label: 'Configuration and mappings validated' },
		{ label: 'OPEN-GEM · prepared socioeconomic series loaded', node: 'open-gem' },
		{ label: 'Socioeconomic drivers handed to OPEN-PROM', node: 'open-prom' },
		{ label: 'OPEN-PROM · prepared energy series loaded', node: 'open-prom' },
		{ label: 'Compared against the shared baseline', node: 'result' },
		{ label: 'Sources, assumptions and manifest attached' }
	];

	const STEP_MS = 750;

	function elapsed(ms: number) {
		const s = Math.floor(ms / 1000);
		return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
	}

	let caseId = $state<CaseId>('circularity');
	let stage = $state<Stage>('configure');
	let validation = $state<Validation>('idle');
	let applied = $state<Record<string, boolean>>({});
	let progress = $state(0);
	let replays = $state<Replay[]>([]);
	let now = $state(0);
	let timers: ReturnType<typeof setTimeout>[] = [];

	const study = $derived(cases[caseId]);
	const mappings = $derived(
		study.mappings.map((m) => ({ ...m, ready: m.prepared || applied[`${caseId}:${m.id}`] }))
	);
	const missing = $derived(mappings.filter((m) => !m.ready));
	const current = $derived(
		replays[0]?.caseId === caseId && stage === 'run' ? replays[0] : undefined
	);
	const status = $derived(current?.status);

	const clearTimers = () => {
		timers.forEach(clearTimeout);
		timers = [];
	};
	$effect(() => clearTimers);

	// Elapsed time instead of a fabricated percentage.
	$effect(() => {
		if (status !== 'running' && status !== 'queued') return;
		const t = setInterval(() => (now = Date.now()), 250);
		return () => clearInterval(t);
	});

	const updateCurrent = (patch: Partial<Replay>) => {
		if (replays[0]) replays[0] = { ...replays[0], ...patch };
	};

	function chooseCase(id: CaseId) {
		caseId = id;
		validation = 'idle';
	}

	function validate() {
		clearTimers();
		validation = 'validating';
		timers.push(
			setTimeout(() => {
				if (missing.length) {
					validation = 'blocked';
				} else {
					validation = 'idle';
					stage = 'review';
				}
			}, 700)
		);
	}

	function applyMapping(id: string) {
		applied[`${caseId}:${id}`] = true;
		validation = 'idle';
	}

	function start() {
		clearTimers();
		const n = replays.filter((r) => r.caseId === caseId).length + 1;
		replays = [
			{
				id: `RPL-${caseId.slice(0, 4).toUpperCase()}-${String(n).padStart(3, '0')}`,
				caseId,
				status: 'queued',
				started: Date.now()
			},
			...replays
		];
		now = Date.now();
		progress = 0;
		stage = 'run';
		timers.push(setTimeout(() => updateCurrent({ status: 'running' }), 500));
		events.forEach((_, i) =>
			timers.push(
				setTimeout(
					() => {
						progress = i + 1;
						if (i === events.length - 1)
							updateCurrent({ status: 'succeeded', finished: Date.now() });
					},
					500 + STEP_MS * (i + 1)
				)
			)
		);
	}

	function cancel() {
		clearTimers();
		updateCurrent({ status: 'cancelled', finished: Date.now() });
	}

	function reset() {
		clearTimers();
		stage = 'configure';
		progress = 0;
		validation = 'idle';
	}

	const stageIndex = $derived(steps.findIndex((s) => s.id === stage));
	const nodeStates = $derived.by(() => {
		const states: Partial<Record<ReplayNode, NodeState>> = {};
		const active = events[progress]?.node;
		const done = new Set(events.slice(0, progress).map((e) => e.node));
		if (stage === 'run') {
			for (const n of ['open-gem', 'open-prom', 'result'] as const) {
				states[n] =
					done.has(n) && active !== n
						? 'done'
						: active === n && status === 'running'
							? 'running'
							: status === 'succeeded'
								? 'done'
								: 'waiting';
			}
		} else if (validation === 'blocked') {
			states['open-gem'] = 'blocked';
		}
		return states;
	});

	const statusLabel = $derived(
		stage !== 'run'
			? validation === 'validating'
				? 'Validating'
				: validation === 'blocked'
					? 'Blocked'
					: stage === 'review'
						? 'Ready'
						: 'Draft'
			: status === 'queued'
				? 'Queued'
				: status === 'running'
					? 'Replaying'
					: status === 'succeeded'
						? 'Succeeded'
						: 'Cancelled'
	);
	const missingName = $derived(missing[0]?.variable.split('· ')[1]);
</script>

<main class="atlas workspace">
	<div class="atlas-width app-page">
		<PageHeading
			eyebrow="The research workspace"
			title="A question."
			emphasis="A pathway."
			lede="Choose a prepared study and follow it from assumptions to evidence."
		/>

		<div class="workflow-layout">
			<aside class="workflow-sidebar" aria-label="Workflow templates and replays">
				<span class="eyebrow">Templates</span>
				<div class="template-list">
					{#each caseIds as id (id)}
						<button
							class="template-option {caseId === id ? 'selected' : ''}"
							disabled={stage !== 'configure' || validation === 'validating'}
							onclick={() => chooseCase(id)}
							aria-pressed={caseId === id}
						>
							<GitBranch size={18} />
							<span>
								<strong>{cases[id].name}</strong>
								<small>OPEN-GEM ⇄ OPEN-PROM · prepared replay</small>
							</span>
						</button>
					{/each}
				</div>
				{#if stage !== 'configure'}<p class="sidebar-hint">
						Return to Configure to switch templates.
					</p>{/if}

				<span class="eyebrow"><History size={12} /> Replays this session</span>
				{#if replays.length}
					<ul class="replay-list">
						{#each replays as r (r.id)}
							<li>
								<code>{r.id}</code>
								<span class="run-badge status-{r.status}">
									{#if r.status === 'succeeded'}<Check
											size={12}
										/>{:else if r.status === 'cancelled'}<Circle size={12} />{:else}<Loader2
											size={12}
											class="spin"
										/>{/if}
									{r.status}
								</span>
							</li>
						{/each}
					</ul>
				{:else}
					<p class="sidebar-empty">No replays yet. Start with a template.</p>
				{/if}

				<div class="sidebar-note">
					<Info size={16} />
					<p>
						Replays play back prepared series step by step. They never execute a scientific model.
					</p>
				</div>
				<div class="sidebar-note">
					<SignInButton size="sm" variant="outline" callbackUrl="/workflows">
						Sign in to run models
					</SignInButton>
				</div>
			</aside>

			<section class="workflow-main" aria-labelledby="workflow-title">
				<div class="workflow-title">
					<div>
						<span class="eyebrow">Economy &amp; energy · Prepared study</span>
						<h2 id="workflow-title">{study.name}</h2>
						<p class="workflow-question">{study.question}</p>
					</div>
					<span class="run-badge large status-{statusLabel.toLowerCase()}">{statusLabel}</span>
				</div>

				<ol class="workflow-stepper">
					{#each steps as s, i (s.id)}
						<li
							class={i === stageIndex ? 'current' : i < stageIndex ? 'complete' : ''}
							aria-current={i === stageIndex ? 'step' : undefined}
						>
							<span>
								{#if i < stageIndex}<Check size={12} />{:else}0{i + 1}{/if}
							</span>
							{s.label}
						</li>
					{/each}
				</ol>

				<div class="workflow-graph">
					<AtlasMap
						label="Workflow: OPEN-GEM exchanges drivers and prices with OPEN-PROM, which feeds the comparison"
						focus={['open-gem', 'open-prom', 'result']}
						activeEdges={['gem-prom', 'prom-gem', 'prom-result']}
						states={nodeStates}
						result="Scenario comparison"
						variables
					/>
					<p class="graph-note">
						Conceptual relationship. The replay shows prepared series in order; it does not
						reproduce model coupling or iteration.
					</p>
				</div>

				{#if stage === 'configure'}
					<div class="workflow-stage">
						<h3>Set the context.</h3>
						<p>{study.description}</p>
						<div class="configuration-grid">
							<div>
								<span>Geography</span><strong>European Union</strong><small>
									Illustrative aggregate
								</small>
							</div>
							<div>
								<span>Time horizon</span><strong>2020 — 2050</strong><small>
									Five-year intervals
								</small>
							</div>
							<div>
								<span>Reference</span><strong>Shared baseline</strong><small>
									Index, 2020 = 100
								</small>
							</div>
						</div>

						<div class="mapping-block">
							<div class="mapping-head">
								<h4>Variable mappings</h4>
								<span>{mappings.length - missing.length} of {mappings.length} prepared</span>
							</div>
							<table class="mapping-table">
								<caption class="sr-only">
									Variables exchanged between OPEN-GEM and OPEN-PROM
								</caption>
								<thead>
									<tr>
										<th scope="col">Variable</th>
										<th scope="col">From → to</th>
										<th scope="col">Unit</th>
										<th scope="col">Status</th>
									</tr>
								</thead>
								<tbody>
									{#each mappings as m (m.id)}
										<tr class={m.ready ? '' : 'is-missing'}>
											<th scope="row">{m.variable}</th>
											<td>{m.from} → {m.to}</td>
											<td><code>{m.unit}</code></td>
											<td>
												{#if m.ready}
													<span class="map-status ok">
														<Check size={13} />
														{m.prepared ? 'Prepared' : 'Applied'}
													</span>
												{:else}
													<span class="map-status missing">
														<AlertTriangle size={13} /> Missing
													</span>
												{/if}
											</td>
										</tr>
									{/each}
								</tbody>
							</table>
						</div>

						{#if validation === 'blocked' && missing.length > 0}
							<div class="validation-error" role="alert">
								<AlertTriangle size={18} />
								<div>
									<strong>Energy price mapping is missing for {missingName}.</strong>
									<p>
										Review the mapping before starting this workflow. Your configuration is kept.
									</p>
									<button
										class="atlas-button secondary"
										onclick={() => applyMapping(missing[0].id)}
									>
										<Wrench size={15} /> Apply the prepared {missingName} mapping
									</button>
								</div>
							</div>
						{/if}

						<div class="assumption-note">
							<Info size={16} />
							<p>
								These settings belong to the selected prepared study. Choose another template to
								explore a different case.
							</p>
						</div>
						<button class="atlas-button" onclick={validate} disabled={validation === 'validating'}>
							{#if validation === 'validating'}
								<Loader2 size={16} class="spin" /> Validating mappings
							{:else}
								<ShieldCheck size={16} /> Validate &amp; review
							{/if}
						</button>
						<p role="status" class="sr-only">
							{validation === 'validating'
								? 'Validating mappings'
								: validation === 'blocked'
									? 'Validation blocked: a mapping is missing'
									: ''}
						</p>
					</div>
				{:else if stage === 'review'}
					<div class="workflow-stage">
						<h3>A clear starting point.</h3>
						<p>Everything this replay will use, before anything starts.</p>
						<dl class="review-list">
							<dt>Study</dt>
							<dd>{study.name}</dd>
							<dt>Comparison</dt>
							<dd>{study.short} case against the shared baseline</dd>
							<dt>Outputs</dt>
							<dd>Industrial emissions and energy demand · Index, 2020 = 100</dd>
							<dt>Models represented</dt>
							<dd>OPEN-GEM, OPEN-PROM · versions not supplied</dd>
							<dt>Mappings</dt>
							<dd>
								{mappings.length} validated{mappings.some((m) => !m.prepared)
									? ' · 1 applied in this session'
									: ''}
							</dd>
							<dt>Data source</dt>
							<dd>Prepared illustrative fixture · v0.1</dd>
							<dt>Execution</dt>
							<dd>Local replay · no model computation · a new replay ID is issued</dd>
						</dl>
						<div class="atlas-actions">
							<button class="atlas-button" onclick={start}>
								Start replay <ArrowRight size={16} />
							</button>
							<button class="atlas-button secondary" onclick={reset}>Edit configuration</button>
						</div>
					</div>
				{:else if stage === 'run' && current}
					<div class="workflow-stage">
						<div class="run-heading">
							<div>
								<h3>
									{status === 'succeeded'
										? 'Ready to explore.'
										: status === 'cancelled'
											? 'Replay cancelled.'
											: status === 'queued'
												? 'Queued.'
												: 'Bringing the picture together.'}
								</h3>
								<p class="run-meta">
									<code>{current.id}</code>
									<span>
										Elapsed {elapsed(Math.max(0, (current.finished ?? now) - current.started))}
									</span>
									{#if status === 'running'}<span>Active: {events[progress]?.label}</span>{/if}
								</p>
							</div>
							{#if status === 'succeeded'}<Check
									size={22}
								/>{:else if status !== 'cancelled'}<Loader2 size={22} class="spin" />{/if}
						</div>
						<ol class="run-events">
							{#each events as event, i (event.label)}
								{@const isDone = i < progress}
								{@const isActive = i === progress && status === 'running'}
								<li class={isDone ? 'done' : isActive ? 'active' : ''}>
									{#if isDone}<Check size={17} />{:else if isActive}<Loader2
											size={17}
											class="spin"
										/>{:else}<Circle size={17} />{/if}
									<span>{event.label}</span>
									<small>
										{isDone
											? 'Complete'
											: isActive
												? 'In progress'
												: status === 'cancelled'
													? 'Stopped'
													: 'Waiting'}
									</small>
								</li>
							{/each}
						</ol>
						<p role="status" class="run-status">
							{status === 'succeeded'
								? `Replay ${current.id} succeeded.`
								: status === 'cancelled'
									? 'The replay stopped. Your template and mappings are kept.'
									: status === 'queued'
										? 'Waiting to start.'
										: `${progress} of ${events.length} stages complete.`}
						</p>
						<div class="atlas-actions">
							{#if status === 'running' || status === 'queued'}
								<button class="atlas-button secondary" onclick={cancel}>Cancel replay</button>
							{:else}
								<button class="atlas-button secondary" onclick={start}>
									<RotateCcw size={15} /> Replay again
								</button>
								<button class="atlas-text-link" onclick={reset}>
									Configure another study <ArrowRight size={15} />
								</button>
							{/if}
						</div>
					</div>
				{/if}

				<div class="workflow-foot">
					<DataStatus>Prepared fixture v0.1 · not model output</DataStatus>
					<a href="/models" class="atlas-text-link">
						View the model ecosystem <ArrowUpRight size={14} />
					</a>
				</div>
			</section>
		</div>
	</div>
	<Footer />
</main>
