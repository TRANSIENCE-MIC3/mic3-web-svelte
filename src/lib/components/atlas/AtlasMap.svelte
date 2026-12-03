<script lang="ts">
	import { models, relationships, type Relationship } from '#lib/atlas-data.js';
	import {
		H,
		W,
		curve,
		inset,
		positions,
		reciprocal,
		shortNames,
		type NodeId,
		type NodeState
	} from './map-geometry.js';

	type Props = {
		/** Accessible name for the figure. */
		label: string;
		caption?: string;
		tone?: 'paper' | 'night';
		/** Hide labels so only pathways and points remain. */
		labels?: boolean;
		/** Faint trajectories behind the map, echoing the hero plate. */
		pathways?: boolean;
		/** When set, everything else recedes. */
		focus?: readonly NodeId[];
		activeEdges?: readonly string[];
		states?: Partial<Record<NodeId, NodeState>>;
		/** Adds a result node fed by OPEN-PROM. */
		result?: string;
		/** Show the exchanged variable on active edges. */
		variables?: boolean;
		/** Nodes become links to their model pages. */
		linked?: boolean;
		/**
		 * Selectable mode (wins over `linked`): nodes become buttons. Click, Enter or Space
		 * pins a component (again to unpin); hover and focus preview it.
		 */
		selected?: NodeId | null;
		onselect?: (id: NodeId | null) => void;
		onpreview?: (id: NodeId | null) => void;
		class?: string;
	};

	let {
		label,
		caption,
		tone = 'paper',
		labels = true,
		pathways = false,
		focus,
		activeEdges = [],
		states = {},
		result,
		variables = false,
		linked = false,
		selected = null,
		onselect,
		onpreview,
		class: className = ''
	}: Props = $props();

	function choose(id: NodeId) {
		onselect?.(selected === id ? null : id);
	}

	const uid = $props.id();
	const focused = (id: NodeId) => !focus || focus.includes(id);

	type Edge = Omit<Relationship, 'from' | 'to'> & { from: NodeId; to: NodeId };
	const edges: Edge[] = $derived([
		...relationships,
		...(result
			? [
					{
						id: 'prom-result',
						from: 'open-prom' as NodeId,
						to: 'result' as NodeId,
						variable: 'Scenario comparison',
						basis: 'Conceptual relationship' as const
					}
				]
			: [])
	]);

	const nodes = $derived([
		...models.map((m) => ({
			id: m.id,
			name: m.name,
			sub: `${m.perspective} · ${m.role}`,
			db: m.kind === 'Database'
		})),
		...(result ? [{ id: 'result' as NodeId, name: 'Result', sub: result, db: false }] : [])
	]);

	const edgeGeometry = (r: Edge) => {
		const [a, b] = inset(positions[r.from], positions[r.to]);
		const isPair = reciprocal.has(r.id);
		const { d, mid, normal } = curve(a, b, isPair ? 9 : 0);
		// Labels sit along the edge normal, so the two directions of a pair never collide.
		const push = isPair ? 34 : 24;
		return {
			d,
			lx: mid.x + normal.x * push,
			ly: mid.y + normal.y * push + 5,
			anchor: Math.abs(normal.x) < 0.35 ? 'middle' : normal.x * push > 0 ? 'start' : 'end'
		};
	};

	/**
	 * Hit area for a node: wide enough for its longer label line, tall enough for the
	 * mark and both lines. Sized from the text so neighbouring nodes never overlap.
	 */
	function hitBox(name: string, sub: string, x: number, y: number, above: boolean) {
		// Calibrated on the rendered labels: ~10.5 units/char (name), ~6.8 (subtitle).
		const text = Math.max(name.length * 10.5, sub.length * 6.8);
		const w = Math.max(120, text + 24);
		const box = above ? { y: y - 70, h: 98 } : { y: y - 28, h: 100 };
		return { ...box, x: x - w / 2, w, cx: x, text };
	}

	/** All hit areas, with overlaps split at the midpoint between the two nodes. */
	const hits = $derived.by(() => {
		const boxes = new Map(
			nodes.map((n) => {
				const p = positions[n.id];
				return [n.id, hitBox(n.name, n.sub, p.x, p.y, p.label === 'above')] as const;
			})
		);
		const list = [...boxes.entries()];
		for (const [a, A] of list) {
			for (const [b, B] of list) {
				if (a === b || positions[a].x >= positions[b].x) continue;
				const overlapY = A.y < B.y + B.h && B.y < A.y + A.h;
				if (!overlapY || A.x + A.w <= B.x) continue;
				// Split between the two labels' text edges, so each label stays in its own area.
				const mid = (A.cx + A.text / 2 + (B.cx - B.text / 2)) / 2;
				A.w = Math.max(0, mid - A.x);
				const right = B.x + B.w;
				B.x = mid;
				B.w = right - mid;
			}
		}
		return boxes;
	});

	const nameOf = (id: NodeId) =>
		id === 'result' ? 'Result' : (models.find((m) => m.id === id)?.name ?? id);

	const guidesX = [250, 500, 750];
	const guidesY = [135, 270, 405];
</script>

<figure
	class="atlas-map tone-{tone} {labels ? '' : 'no-labels'} {focus ? 'has-focus' : ''} {className}"
>
	<svg viewBox="0 0 {W} {H}" role={linked ? 'group' : 'img'} aria-labelledby="{uid}-title">
		<title id="{uid}-title">{label}</title>
		<defs>
			<marker
				id="{uid}-arrow"
				viewBox="0 0 10 10"
				refX="8"
				refY="5"
				markerWidth="7"
				markerHeight="7"
				orient="auto-start-reverse"
			>
				<path d="M0,1 L9,5 L0,9" class="map-arrow" />
			</marker>
			<marker
				id="{uid}-arrow-active"
				viewBox="0 0 10 10"
				refX="8"
				refY="5"
				markerWidth="7"
				markerHeight="7"
				orient="auto-start-reverse"
			>
				<path d="M0,1 L9,5 L0,9" class="map-arrow active" />
			</marker>
		</defs>

		<g class="map-guides" aria-hidden="true">
			{#each guidesX as x (x)}<line x1={x} y1={24} x2={x} y2={H - 24} />{/each}
			{#each guidesY as y (y)}<line x1={24} y1={y} x2={W - 24} y2={y} />{/each}
			{#each guidesX as x (x)}
				{#each guidesY as y (y)}
					<path class="map-tick" d="M{x - 5},{y}H{x + 5}M{x},{y - 5}V{y + 5}" />
				{/each}
			{/each}
		</g>

		{#if pathways}
			<g class="map-pathways" aria-hidden="true">
				{#each { length: 14 }, i (i)}
					<path
						d="M-20 {330 + i * 5} C200 {350 + i * 3} 210 {120 + i * 7} 430 {150 + i * 5} S700 {430 -
							i * 4} 1020 {200 + i * 7}"
					/>
				{/each}
			</g>
		{/if}

		<g class="map-edges">
			{#each edges as r (r.id)}
				{@const g = edgeGeometry(r)}
				{@const active = activeEdges.includes(r.id)}
				{@const dim = focus && !(focused(r.from) && focused(r.to))}
				<g
					class="map-edge {active ? 'active' : ''} {dim ? 'dim' : ''} {r.basis ===
					'Conceptual relationship'
						? 'conceptual'
						: 'described'}"
				>
					<path d={g.d} marker-end="url(#{uid}-arrow{active ? '-active' : ''})" />
					{#if variables && active && r.to !== 'result'}
						<text x={g.lx} y={g.ly} text-anchor={g.anchor} class="map-variable">{r.variable}</text>
					{/if}
				</g>
			{/each}
		</g>

		<g class="map-nodes">
			{#each nodes as n (n.id)}
				{@const p = positions[n.id]}
				{@const state = states[n.id]}
				{@const above = p.label === 'above'}
				{@const cls = `map-node ${focused(n.id) ? '' : 'dim'} ${n.db ? 'database' : ''} ${state ? `is-${state}` : ''}`}
				{@const hit = hits.get(n.id)!}
				{#snippet body()}
					<!-- One stable target per node: mark + both label lines, no gaps to fall through. -->
					<rect class="map-hit" x={hit.x} y={hit.y} width={hit.w} height={hit.h} rx="10" />
					<circle class="map-halo" cx={p.x} cy={p.y} r={22} />
					{#if n.db}
						<rect class="map-mark" x={p.x - 10} y={p.y - 10} width={20} height={20} rx={3} />
					{:else if n.id === 'result'}
						<path
							class="map-mark"
							d="M{p.x - 11},{p.y + 9}L{p.x - 3},{p.y - 1}L{p.x + 3},{p.y + 4}L{p.x + 11},{p.y - 9}"
						/>
					{:else}
						<circle class="map-mark" cx={p.x} cy={p.y} r={10} />
					{/if}
					{#if state}<circle
							class="map-state state-{state}"
							cx={p.x + 15}
							cy={p.y - 15}
							r={5}
						/>{/if}
					<g class="map-label">
						<text x={p.x} y={above ? p.y - 48 : p.y + 44} text-anchor="middle" class="map-name">
							{n.name}
						</text>
						<text
							x={p.x}
							y={above ? p.y - 34 : p.y + 52}
							text-anchor="middle"
							class="map-name-short"
							aria-hidden="true"
						>
							{shortNames[n.id]}
						</text>
						<text x={p.x} y={above ? p.y - 30 : p.y + 62} text-anchor="middle" class="map-sub">
							{n.sub}
						</text>
					</g>
				{/snippet}
				{#if onselect && n.id !== 'result'}
					<g
						class="{cls} selectable {selected === n.id ? 'is-selected' : ''}"
						role="button"
						tabindex="0"
						aria-pressed={selected === n.id}
						aria-label="{n.name}, {n.sub}"
						onclick={() => choose(n.id)}
						onkeydown={(e) => {
							if (e.key === 'Enter' || e.key === ' ') {
								e.preventDefault();
								choose(n.id);
							} else if (e.key === 'Escape') onselect(null);
						}}
						onmouseenter={() => onpreview?.(n.id)}
						onmouseleave={() => onpreview?.(null)}
						onfocus={() => onpreview?.(n.id)}
						onblur={() => onpreview?.(null)}
					>
						{@render body()}
					</g>
				{:else if linked && n.id !== 'result'}
					<a href="/models/{n.id}" class={cls} aria-label="{n.name}, {n.sub}">{@render body()}</a>
				{:else}
					<g class={cls}>{@render body()}</g>
				{/if}
			{/each}
		</g>
	</svg>

	<ul class="sr-only">
		{#each edges.filter((r) => !focus || (focused(r.from) && focused(r.to))) as r (r.id)}
			<li>
				{nameOf(r.from)} to {nameOf(r.to)}: {r.variable} ({r.basis[0].toLowerCase() +
					r.basis.slice(1)})
			</li>
		{/each}
	</ul>

	{#if caption}
		<figcaption>
			<span class="map-key"><i class="key-model"></i> Model</span>
			<span class="map-key"><i class="key-db"></i> Database</span>
			<span class="map-key"><i class="key-conceptual"></i> Conceptual</span>
			<span class="map-caption-text">{caption}</span>
		</figcaption>
	{/if}
</figure>
