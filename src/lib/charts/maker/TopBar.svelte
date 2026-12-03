<script lang="ts">
	import { page } from '$app/state';
	import Check from '@lucide/svelte/icons/check';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import Download from '@lucide/svelte/icons/download';
	import LayoutGrid from '@lucide/svelte/icons/layout-grid';
	import Link from '@lucide/svelte/icons/link';
	import LogIn from '@lucide/svelte/icons/log-in';
	import Plus from '@lucide/svelte/icons/plus';
	import Redo2 from '@lucide/svelte/icons/redo-2';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import Undo2 from '@lucide/svelte/icons/undo-2';

	import * as DropdownMenu from '#lib/components/ui/dropdown-menu/index.js';
	import { Button, IconButton } from '#lib/studio/index.js';
	import { EXAMPLES } from '../demo/examples.js';
	import type { MakerState } from './state.svelte.js';
	import { newChart } from './state.svelte.js';

	let {
		m,
		onexport,
		onreset
	}: { m: MakerState; onexport: (kind: 'csv' | 'svg' | 'json') => void; onreset: () => void } =
		$props();

	let copied = $state(false);
	const session = $derived(page.data.session);

	async function copyLink() {
		await navigator.clipboard.writeText(m.shareUrl());
		copied = true;
		setTimeout(() => (copied = false), 1600);
	}
</script>

<header class="topbar">
	<div class="left">
		<a class="brand" href="/" title="MIC3 home">MIC<span>3</span></a>

		<DropdownMenu.Root>
			<DropdownMenu.Trigger>
				{#snippet child({ props })}
					<button {...props} class="product">Chart Maker <ChevronDown size={13} /></button>
				{/snippet}
			</DropdownMenu.Trigger>
			<DropdownMenu.Content align="start" class="st-menu w-72">
				<DropdownMenu.Label>Start from an example</DropdownMenu.Label>
				{#each EXAMPLES as ex (ex.title)}
					<DropdownMenu.Item onSelect={() => m.load(ex)}>{ex.title}</DropdownMenu.Item>
				{/each}
				<DropdownMenu.Separator />
				<DropdownMenu.Item onSelect={() => m.load(newChart())}>
					<Plus /> New chart
				</DropdownMenu.Item>
			</DropdownMenu.Content>
		</DropdownMenu.Root>

		<input class="st-input title" bind:value={m.spec.title} aria-label="Chart title" />

		<span class="divider"></span>

		<DropdownMenu.Root>
			<DropdownMenu.Trigger>
				{#snippet child({ props })}
					<Button {...props} variant="ghost"><Download /> Export <ChevronDown /></Button>
				{/snippet}
			</DropdownMenu.Trigger>
			<DropdownMenu.Content align="start" class="st-menu w-48">
				<DropdownMenu.Item onSelect={() => onexport('svg')}>Figure (SVG)</DropdownMenu.Item>
				<DropdownMenu.Item onSelect={() => onexport('csv')}>Data (CSV)</DropdownMenu.Item>
				<DropdownMenu.Item onSelect={() => onexport('json')}>Spec (JSON)</DropdownMenu.Item>
			</DropdownMenu.Content>
		</DropdownMenu.Root>

		<!-- Fixed width: the label swap on copy never moves the buttons after it. -->
		<Button variant="ghost" class="copy" onclick={copyLink}>
			{#if copied}<Check /> Copied{:else}<Link /> Copy link{/if}
		</Button>

		<span class="divider"></span>
		<IconButton label="Undo" disabled={!m.canUndo} onclick={m.undo}><Undo2 /></IconButton>
		<IconButton label="Redo" disabled={!m.canRedo} onclick={m.redo}><Redo2 /></IconButton>
		<IconButton label="Reset to the example" onclick={onreset}><RotateCcw /></IconButton>
	</div>

	<div class="right">
		<Button variant="ghost" href="/showcase"><LayoutGrid /> Showcase</Button>
		<Button variant="ghost" onclick={() => m.load(newChart())}><Plus /> New chart</Button>
		{#if session}
			<span class="user" title={session.user.email ?? ''}>
				{session.user.name ?? session.user.email}
			</span>
		{:else}
			<Button variant="primary" href="/api/auth/signin?callbackUrl=%2Fmaker">
				<LogIn /> Sign in
			</Button>
		{/if}
	</div>
</header>

<style>
	.topbar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		height: var(--st-bar);
		padding: 0 10px 0 14px;
		border-bottom: 1px solid var(--st-border);
		background: var(--st-panel);
	}
	.left,
	.right {
		display: flex;
		align-items: center;
		gap: 4px;
		min-width: 0;
	}
	.brand {
		margin-right: 10px;
		font-size: 15px;
		font-weight: 800;
		letter-spacing: -0.03em;
		color: var(--st-text);
		text-decoration: none;
	}
	.brand span {
		position: relative;
		top: -6px;
		font-size: 10px;
		color: var(--st-accent);
	}
	.product {
		display: inline-flex;
		align-items: center;
		gap: 6px;
		height: 26px;
		padding: 0 8px;
		border: 0;
		border-radius: var(--st-radius);
		background: none;
		font: inherit;
		font-size: var(--st-text-md);
		font-weight: 700;
		color: var(--st-text);
		cursor: pointer;
	}
	.product:hover {
		background: var(--st-hover);
	}
	.title {
		width: 240px;
		height: 26px;
		margin-left: 6px;
		font-weight: 600;
	}
	.divider {
		width: 1px;
		height: 18px;
		margin: 0 6px;
		background: var(--st-border-strong);
	}
	:global(.st-btn.copy) {
		width: 96px;
	}
	.user {
		max-width: 160px;
		padding: 0 8px;
		overflow: hidden;
		text-overflow: ellipsis;
		white-space: nowrap;
		color: var(--st-muted);
	}
</style>
