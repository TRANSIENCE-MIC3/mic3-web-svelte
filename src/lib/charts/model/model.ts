import { createFrame, filterPoints, keyOf } from '../frame/frame.js';
import type { Dim, IamcFrame, IamcPoint } from '../frame/types.js';
import { createLabelFormatter, type ResolvedEncoding } from '../encoding/encoding.js';
import { colorsFor, DASHES, type PaletteId } from '../palette.js';
import type { ChartOptions } from '../spec/types.js';

/**
 * The render model: everything a renderer draws, computed once, in plain TypeScript.
 * Renderers receive this and never touch raw rows (blueprint §7.1, rule 7).
 */
export interface SeriesModel {
	/** Identifier-safe key (`s0`, `s1`…): row column, LayerChart series key, CSS var name. */
	key: string;
	/** The series identity: its varying dimension values joined. */
	id: string;
	label: string;
	color: string;
	/** SVG stroke-dasharray ('' = solid). */
	dash: string;
	dims: Partial<Record<Dim, string>>;
	unit: string;
}

/** One x position. Series values live under their key; bands under `key__lo` / `key__hi`. */
export type ModelRow = { x: number | string } & Record<string, number | string | boolean | null>;

export interface PanelModel {
	key: string;
	label: string;
	rows: ModelRow[];
	series: SeriesModel[];
}

export interface LegendEntry {
	value: string;
	label: string;
	color?: string;
	dash?: string;
}

export interface ChartModel {
	panels: PanelModel[];
	xIsYear: boolean;
	xValues: (number | string)[];
	/** Shared across panels so small multiples compare. */
	yDomain: [number, number];
	unitLabel: string;
	units: string[];
	legend: { color: LegendEntry[]; dash: LegendEntry[]; colorTitle: string; dashTitle: string };
	/** Common variable prefix stripped from labels (shown as a heading). */
	variablePrefix: string;
	hasFlags: boolean;
	empty: boolean;
}

const DIM_LABELS: Record<Dim, string> = {
	model: 'Model',
	scenario: 'Scenario',
	region: 'Region',
	variable: 'Variable',
	unit: 'Unit'
};
export const dimLabel = (d: Dim | 'year') => (d === 'year' ? 'Year' : DIM_LABELS[d]);

export interface ModelOptions {
	palette?: PaletteId;
	colorMap?: Record<string, string>;
	yIncludeZero?: boolean;
	options?: ChartOptions;
}

export function buildChartModel(
	frame: IamcFrame,
	enc: ResolvedEncoding,
	opts: ModelOptions = {}
): ChartModel {
	const fmt = createLabelFormatter(frame.dims.variable);
	const show = (d: Dim, v: string) => (d === 'variable' ? fmt.format(v) : v);

	const colorValues = enc.color ? frame.dims[enc.color] : [];
	const colorOf = colorsFor(colorValues, opts.palette, opts.colorMap);
	const dashValues = enc.dash ? frame.dims[enc.dash] : [];
	const dashOf = new Map(dashValues.map((v, i) => [v, DASHES[i % DASHES.length]]));

	const xIsYear = enc.x === 'year';
	const points = xIsYear ? frame.points : frame.points.filter((p) => p.year === enc.year);

	let xValues: (number | string)[] = xIsYear ? frame.years : frame.dims[enc.x as Dim];
	const facetValues = enc.facet ? frame.dims[enc.facet] : [null];

	// One key per series identity, shared by every panel, so a series keeps its key.
	const keyOfId = new Map<string, string>();
	const safeKey = (id: string) => {
		let k = keyOfId.get(id);
		if (!k) keyOfId.set(id, (k = `s${keyOfId.size}`));
		return k;
	};
	const fallbackColor = colorsFor(['_'], opts.palette).get('_')!;

	const panels: PanelModel[] = facetValues.map((fv) => {
		const inPanel = fv === null ? points : points.filter((p) => p[enc.facet!] === fv);
		const seriesMap = new Map<string, SeriesModel>();
		const rowsByX = new Map<number | string, ModelRow>();
		for (const p of inPanel) {
			const id = keyOf(p, enc.series) || p.variable;
			const key = safeKey(id);
			if (!seriesMap.has(key)) {
				const colorKey = enc.color ? p[enc.color] : null;
				seriesMap.set(key, {
					key,
					id,
					label: enc.series.length
						? enc.series.map((d) => show(d, p[d])).join(' · ')
						: show('variable', p.variable),
					color: colorKey ? colorOf.get(colorKey)! : fallbackColor,
					dash: enc.dash ? (dashOf.get(p[enc.dash]) ?? '') : '',
					dims: Object.fromEntries(enc.series.map((d) => [d, p[d]])),
					unit: p.unit
				});
			}
			const x = xIsYear ? p.year : p[enc.x as Dim];
			let row = rowsByX.get(x);
			if (!row) rowsByX.set(x, (row = { x }));
			row[key] = p.value;
			if (p.lo !== undefined) row[`${key}__lo`] = p.lo ?? null;
			if (p.hi !== undefined) row[`${key}__hi`] = p.hi ?? null;
			if (p.flagged !== undefined) row[`${key}__flag`] = p.flagged;
		}
		const series = [...seriesMap.values()];
		// Every x in every row, explicit nulls for gaps, so lines break instead of bridging.
		const rows = xValues.map((x) => {
			const row = rowsByX.get(x) ?? { x };
			for (const s of series) if (!(s.key in row)) row[s.key] = null;
			return row;
		});
		return {
			key: fv ?? 'all',
			label: fv === null ? '' : show(enc.facet!, fv),
			rows,
			series
		};
	});

	// Category order for bars.
	if (!xIsYear && opts.options?.sort && opts.options.sort !== 'none') {
		const totals = new Map<number | string, number>();
		for (const panel of panels) {
			for (const row of panel.rows) {
				const sum = panel.series.reduce((a, s) => a + (Number(row[s.key]) || 0), 0);
				totals.set(row.x, (totals.get(row.x) ?? 0) + sum);
			}
		}
		const dir = opts.options.sort === 'asc' ? 1 : -1;
		xValues = [...xValues].sort((a, b) => dir * ((totals.get(a) ?? 0) - (totals.get(b) ?? 0)));
		for (const panel of panels) {
			const order = new Map(xValues.map((x, i) => [x, i]));
			panel.rows.sort((a, b) => order.get(a.x)! - order.get(b.x)!);
		}
	}

	const yDomain = valueDomain(
		panels,
		enc.stack,
		opts.yIncludeZero ?? true,
		opts.options?.normalize
	);
	const units = [...new Set(points.map((p) => p.unit))];

	return {
		panels,
		xIsYear,
		xValues,
		yDomain,
		units,
		unitLabel: opts.options?.normalize ? '% of total' : units.join(' / '),
		legend: {
			color: colorValues.map((v) => ({
				value: v,
				label: show(enc.color!, v),
				color: colorOf.get(v)
			})),
			dash: dashValues.map((v) => ({ value: v, label: show(enc.dash!, v), dash: dashOf.get(v) })),
			colorTitle: enc.color
				? enc.color === 'variable' && fmt.prefix
					? fmt.prefix
					: dimLabel(enc.color)
				: '',
			dashTitle: enc.dash ? dimLabel(enc.dash) : ''
		},
		variablePrefix: fmt.prefix,
		hasFlags: points.some((p) => p.flagged),
		empty: !points.some((p) => p.value !== null)
	};
}

function valueDomain(
	panels: PanelModel[],
	stack: boolean,
	includeZero: boolean,
	normalize?: boolean
): [number, number] {
	if (normalize) return [0, 100];
	let min = Infinity;
	let max = -Infinity;
	const see = (v: unknown) => {
		if (typeof v === 'number' && Number.isFinite(v)) {
			min = Math.min(min, v);
			max = Math.max(max, v);
		}
	};
	for (const panel of panels) {
		for (const row of panel.rows) {
			if (stack) {
				let pos = 0;
				let neg = 0;
				for (const s of panel.series) {
					const v = row[s.key];
					if (typeof v === 'number') {
						if (v >= 0) pos += v;
						else neg += v;
					}
				}
				see(pos);
				see(neg);
			} else {
				for (const s of panel.series) {
					see(row[s.key]);
					see(row[`${s.key}__lo`]);
					see(row[`${s.key}__hi`]);
				}
			}
		}
	}
	if (min === Infinity) return [0, 1];
	if (includeZero) {
		min = Math.min(0, min);
		max = Math.max(0, max);
	}
	if (min === max) max = min + 1;
	return [min, max];
}

// ── scatter: one variable against another ────────────────────────────────────

export interface ScatterPoint {
	x: number;
	y: number;
	year: number;
	group: string;
	label: string;
	color: string;
}

/** Pair two variables per (model, scenario, region, year) — e.g. GDP vs emissions. */
export function buildScatter(
	frame: IamcFrame,
	enc: ResolvedEncoding,
	xVariable: string,
	yVariable: string,
	opts: ModelOptions = {}
): {
	points: ScatterPoint[];
	xUnit: string;
	yUnit: string;
	legend: LegendEntry[];
	groupTitle: string;
} {
	const xs = filterPoints(frame.points, { variable: [xVariable] });
	const ys = new Map(
		filterPoints(frame.points, { variable: [yVariable] }).map((p) => [cell(p), p] as const)
	);
	const pairs: [IamcPoint, IamcPoint][] = [];
	for (const p of xs) {
		const q = ys.get(cell(p));
		if (q && p.value !== null && q.value !== null) pairs.push([p, q]);
	}
	const rest = createFrame(pairs.map(([p]) => p));
	const group =
		enc.color && enc.color !== 'variable' && enc.color !== 'unit'
			? enc.color
			: (rest.varying.find((d) => d !== 'variable' && d !== 'unit') ?? null);
	const groups = group ? rest.dims[group] : ['all'];
	const colorOf = colorsFor(groups, opts.palette, opts.colorMap);
	return {
		points: pairs.map(([p, q]) => {
			const g = group ? p[group] : 'all';
			return {
				x: p.value!,
				y: q.value!,
				year: p.year,
				group: g,
				label: `${g} · ${p.year}`,
				color: colorOf.get(g)!
			};
		}),
		xUnit: xs[0]?.unit ?? '',
		yUnit: ys.values().next().value?.unit ?? '',
		legend: group ? groups.map((g) => ({ value: g, label: g, color: colorOf.get(g) })) : [],
		groupTitle: group ? dimLabel(group) : ''
	};
}

const cell = (p: IamcPoint) => `${p.model}|${p.scenario}|${p.region}|${p.year}`;
