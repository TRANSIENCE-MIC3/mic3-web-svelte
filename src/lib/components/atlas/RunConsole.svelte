<script lang="ts">
	import { browserFetch } from '#lib/api/browser.js';
	import { RunsFeed, type Connection } from '#lib/runs-feed.svelte.js';
	import {
		defaultParameters,
		parseParameters,
		releaseLabel,
		type Model,
		type Run
	} from '#lib/runs.js';
	import SignInButton from '../SignInButton.svelte';
	import Footer from './Footer.svelte';
	import PageHeading from './PageHeading.svelte';

	const connectionLabels: Record<Connection, string> = {
		connecting: 'Connecting',
		live: 'Live',
		polling: 'Refreshing periodically',
		'signed-out': 'Session ended',
		denied: 'Access denied'
	};
	const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

	const feed = new RunsFeed();
	$effect(() => feed.connect());

	let models = $state<Model[]>();
	let modelsError = $state<string>();
	let attempt = $state(0);
	let modelId = $state<string>();
	let releaseId = $state<string>();
	// Kept per release, so switching never discards what was typed.
	let drafts = $state<Record<string, string>>({});
	let submitting = $state(false);
	let submitError = $state<string>();

	$effect(() => {
		void attempt;
		let stopped = false;
		browserFetch<Model[]>('/models').then(
			(list) => !stopped && (models = list.filter((model) => model.releases.length > 0)),
			(error) => !stopped && (modelsError = message(error))
		);
		return () => (stopped = true);
	});

	const model = $derived(models?.find((m) => m.id === modelId) ?? models?.[0]);
	const release = $derived(
		model?.releases.find((r) => r.id === releaseId) ?? model?.releases.at(-1)
	);
	const text = $derived(
		release
			? (drafts[release.id] ?? JSON.stringify(defaultParameters(release.parameters), null, 2))
			: ''
	);
	const parsed = $derived(parseParameters(text));
	const parameterError = $derived(release && 'error' in parsed ? parsed.error : undefined);

	async function onsubmit(event: SubmitEvent) {
		event.preventDefault();
		if (!release || 'error' in parsed || submitting) return;
		submitting = true;
		submitError = undefined;
		try {
			await feed.submit(release.id, parsed.value);
		} catch (error) {
			submitError = message(error);
		} finally {
			submitting = false;
		}
	}

	const modelName = (run: Run) =>
		models?.find((m) => m.releases.some((r) => r.id === run.model_release_id))?.display_name ??
		'Unknown model';
</script>

<!-- Deliberately plain: pick a release, edit the parameters JSON, watch runs arrive. -->
<main class="atlas workspace">
	<div class="atlas-width app-page">
		<PageHeading
			eyebrow="The research workspace"
			title="Run a model."
			lede="Choose a model release, set its parameters and follow the run."
		/>

		<div class="run-console">
			<form {onsubmit} aria-label="New run">
				{#if modelsError && !models}
					<div role="alert" class="run-error">
						<p>Models could not be loaded. {modelsError}</p>
						<button
							type="button"
							class="atlas-button secondary"
							onclick={() => {
								modelsError = undefined;
								attempt += 1;
							}}
						>
							Try again
						</button>
					</div>
				{:else if !models}
					<p role="status">Loading models…</p>
				{:else if !release || !model}
					<p>No model releases are available.</p>
				{:else}
					<label>
						Model
						<select value={model.id} onchange={(e) => (modelId = e.currentTarget.value)}>
							{#each models as m (m.id)}<option value={m.id}>{m.display_name}</option>{/each}
						</select>
					</label>
					<label>
						Release
						<select value={release.id} onchange={(e) => (releaseId = e.currentTarget.value)}>
							{#each [...model.releases].reverse() as r, i (r.id)}
								<option value={r.id}>
									{releaseLabel(r.image_digest)}{i === 0 ? ' (latest)' : ''}
								</option>
							{/each}
						</select>
					</label>
					<label>
						Parameters (JSON)
						<textarea
							rows={8}
							spellcheck={false}
							value={text}
							oninput={(e) => (drafts[release.id] = e.currentTarget.value)}
							aria-invalid={Boolean(parameterError)}
							aria-describedby="parameter-error"></textarea>
					</label>
					<p id="parameter-error" class="run-error">{parameterError ?? ''}</p>
					<button class="atlas-button" disabled={submitting || Boolean(parameterError)}>
						{submitting ? 'Starting…' : 'Start run'}
					</button>
					{#if submitError}<p role="alert" class="run-error">{submitError}</p>{/if}
				{/if}
			</form>

			<section aria-labelledby="runs-title">
				<div class="run-console-head">
					<h2 id="runs-title">Your runs</h2>
					<span role="status" class="run-badge {feed.connection === 'live' ? 'status-ready' : ''}">
						{connectionLabels[feed.connection]}
					</span>
				</div>
				{#if feed.connection === 'signed-out'}
					<div class="run-error">
						<p>Your session has ended. Sign in again to see updates.</p>
						<SignInButton callbackUrl="/workflows" />
					</div>
				{/if}
				{#if feed.runs.length}
					<ul class="run-list">
						{#each feed.runs as run (run.id)}
							<li>
								<details>
									<summary>
										<span class="run-badge status-{run.status}">{run.status}</span>
										<strong>{modelName(run)}</strong>
										<code>{run.id.slice(0, 8)}</code>
										{#if run.created_at}
											<time datetime={run.created_at}>
												{new Date(run.created_at).toLocaleString()}
											</time>
										{/if}
									</summary>
									<pre>{JSON.stringify(run, null, 2)}</pre>
								</details>
							</li>
						{/each}
					</ul>
				{:else}
					<p>{feed.connection === 'connecting' ? 'Loading runs…' : 'No runs yet.'}</p>
				{/if}
			</section>
		</div>
	</div>
	<Footer />
</main>
