import { relationships, type ModelId } from '#lib/atlas-data.js';

/**
 * The one geometry that follows the user's work: hero pathways → model map → workflow →
 * result lineage. Positions are fixed so the same node sits in the same place everywhere.
 */
export const W = 1000;
export const H = 540;

export type NodeId = ModelId | 'result';
export type Point = { x: number; y: number; label: 'above' | 'below' };
export type NodeState = 'waiting' | 'running' | 'done' | 'blocked';

export const positions: Record<NodeId, Point> = {
	'open-gem': { x: 130, y: 290, label: 'below' },
	'open-prom': { x: 370, y: 150, label: 'above' },
	'product-service': { x: 360, y: 420, label: 'below' },
	mfa: { x: 620, y: 410, label: 'below' },
	industrial: { x: 640, y: 190, label: 'above' },
	lca: { x: 875, y: 300, label: 'below' },
	result: { x: 880, y: 64, label: 'below' }
};

export function curve(a: Point, b: Point, offset = 0) {
	const dx = b.x - a.x;
	const dy = b.y - a.y;
	const len = Math.hypot(dx, dy) || 1;
	// Perpendicular offset separates the two directions of a reciprocal exchange.
	const ox = (-dy / len) * offset;
	const oy = (dx / len) * offset;
	const x1 = a.x + ox;
	const y1 = a.y + oy;
	const x2 = b.x + ox;
	const y2 = b.y + oy;
	const pull = Math.abs(dx) * 0.45;
	const dir = Math.sign(dx) || 1;
	return {
		controls: [
			[x1, y1],
			[x1 + pull * dir, y1],
			[x2 - pull * dir, y2],
			[x2, y2]
		] as const,
		d: `M${x1},${y1} C${x1 + pull * dir},${y1} ${x2 - pull * dir},${y2} ${x2},${y2}`,
		mid: { x: (x1 + x2) / 2, y: (y1 + y2) / 2 },
		normal: { x: -dy / len, y: dx / len }
	};
}

/** Shorten an edge so it starts and ends outside the node marks. */
export function inset(a: Point, b: Point, by = 22): [Point, Point] {
	const dx = b.x - a.x;
	const dy = b.y - a.y;
	const len = Math.hypot(dx, dy) || 1;
	return [
		{ ...a, x: a.x + (dx / len) * by, y: a.y + (dy / len) * by },
		{ ...b, x: b.x - (dx / len) * by, y: b.y - (dy / len) * by }
	];
}

/** Narrow-screen labels; full names return above the phone breakpoint. */
export const shortNames: Record<NodeId, string> = {
	'open-gem': 'OPEN-GEM',
	'open-prom': 'OPEN-PROM',
	'product-service': 'P&S DB',
	mfa: 'MFA',
	industrial: 'FORECAST / ITOM',
	lca: 'LCA',
	result: 'Result'
};

export const reciprocal = new Set(
	relationships
		.filter((r) => relationships.some((o) => o.from === r.to && o.to === r.from))
		.map((r) => r.id)
);
