import { createFrame, fullKey, keyOf, seriesOf } from '../frame/frame.js';
import { DIMS, type Check, type Dim, type IamcFrame, type IamcPoint } from '../frame/types.js';

/**
 * Transforms (blueprint §7.5): pure, ordered, declared in the spec, each per series.
 * One implementation of the % change / share maths for charts, tables and stories
 * (IAM PARIS findings B1–B6 came from four diverging copies of it).
 */
export type Transform =
	| { type: 'yearRange'; from?: number; to?: number }
	| { type: 'interpolate'; step?: 'auto' | number }
	| { type: 'dropEmptyYears' }
	| { type: 'aggregate'; over: Dim; stat: Stat; band?: 'minmax' | 'iqr' | null }
	| { type: 'indexTo'; year: number; as: 'percent' | 'ratio' | 'diff' | 'index' }
	| { type: 'shareOf'; total: string }
	| { type: 'changeInShare'; total: string; baseYear: number; as: 'points' | 'percent' }
	| { type: 'diffVs'; dim: Dim; reference: string; as: 'diff' | 'percent'; keepReference?: boolean }
	| { type: 'cumulative'; from?: number; to?: number }
	| { type: 'convertUnit'; to: string }
	| { type: 'threshold'; rules: ThresholdRule[]; logic: 'all' | 'any' };

export type TransformType = Transform['type'];
export type Stat = 'median' | 'mean' | 'sum' | 'min' | 'max';

export interface ThresholdRule {
	op: '>' | '>=' | '<' | '<=' | 'between' | 'outside';
	value: number;
	max?: number;
	/** When set, the rule applies only to this variable's points (finding B5). */
	variable?: string;
}

export interface TransformResult {
	points: IamcPoint[];
	checks?: Check[];
}

type Step<T extends Transform> = (points: IamcPoint[], t: T, frame: IamcFrame) => TransformResult;

// ── helpers ──────────────────────────────────────────────────────────────────

const quantile = (sorted: number[], q: number) => {
	if (!sorted.length) return null;
	const pos = (sorted.length - 1) * q;
	const lo = Math.floor(pos);
	const hi = Math.ceil(pos);
	return sorted[lo] + (sorted[hi] - sorted[lo]) * (pos - lo);
};

function stat(values: number[], s: Stat): number | null {
	if (!values.length) return null;
	const sorted = [...values].sort((a, b) => a - b);
	switch (s) {
		case 'median':
			return quantile(sorted, 0.5);
		case 'mean':
			return values.reduce((a, b) => a + b, 0) / values.length;
		case 'sum':
			return values.reduce((a, b) => a + b, 0);
		case 'min':
			return sorted[0];
		case 'max':
			return sorted[sorted.length - 1];
	}
}

/** Key over every dim except the listed ones, plus the year. */
const cellKey = (p: IamcPoint, except: Dim[]) =>
	`${keyOf(
		p,
		DIMS.filter((d) => !except.includes(d))
	)}|${p.year}`;

const plural = (dim: Dim, n: number) => `${n} ${dim}${n === 1 ? '' : 's'}`;

// ── steps ────────────────────────────────────────────────────────────────────

const yearRange: Step<Extract<Transform, { type: 'yearRange' }>> = (points, t) => ({
	points: points.filter((p) => p.year >= (t.from ?? -Infinity) && p.year <= (t.to ?? Infinity))
});

/**
 * Linear fill of interior gaps, per series, on every year present in the frame
 * (plus a fixed grid when `step` is a number). Never extrapolates (finding A8).
 */
const interpolate: Step<Extract<Transform, { type: 'interpolate' }>> = (points, t, frame) => {
	const out: IamcPoint[] = [];
	let filled = 0;
	for (const series of seriesOf(points).values()) {
		const known = series.filter((p) => p.value !== null);
		if (known.length < 2) {
			out.push(...series);
			continue;
		}
		const first = known[0].year;
		const last = known[known.length - 1].year;
		const grid = new Set(frame.years.filter((y) => y >= first && y <= last));
		if (typeof t.step === 'number' && t.step > 0) {
			for (let y = first; y <= last; y += t.step) grid.add(y);
		}
		const byYear = new Map(series.map((p) => [p.year, p]));
		for (const year of [...grid].sort((a, b) => a - b)) {
			const existing = byYear.get(year);
			if (existing && existing.value !== null) {
				out.push(existing);
				continue;
			}
			const before = known.filter((p) => p.year < year).at(-1)!;
			const after = known.find((p) => p.year > year)!;
			const value =
				before.value! +
				((after.value! - before.value!) * (year - before.year)) / (after.year - before.year);
			out.push({ ...(existing ?? before), year, value, lo: undefined, hi: undefined });
			filled++;
		}
		out.push(...series.filter((p) => p.year < first || p.year > last));
	}
	return {
		points: out,
		checks: filled
			? [{ level: 'fixed', title: `Interpolated ${filled} missing values linearly` }]
			: []
	};
};

const dropEmptyYears: Step<Extract<Transform, { type: 'dropEmptyYears' }>> = (points) => {
	const withData = new Set(points.filter((p) => p.value !== null).map((p) => p.year));
	return { points: points.filter((p) => withData.has(p.year)) };
};

/**
 * Collapse one dimension (typically `model`) to a statistic, optionally with a band —
 * the insight engine's multi-model median + range, made general.
 */
const aggregate: Step<Extract<Transform, { type: 'aggregate' }>> = (points, t, frame) => {
	const cells = new Map<string, IamcPoint[]>();
	for (const p of points) {
		const k = cellKey(p, [t.over]);
		const list = cells.get(k);
		if (list) list.push(p);
		else cells.set(k, [p]);
	}
	const label = `${t.stat[0].toUpperCase()}${t.stat.slice(1)} of ${plural(t.over, frame.dims[t.over].length)}`;
	const out: IamcPoint[] = [];
	for (const cell of cells.values()) {
		const values = cell.map((p) => p.value).filter((v): v is number => v !== null);
		const sorted = [...values].sort((a, b) => a - b);
		const band =
			t.band === 'minmax'
				? [sorted[0] ?? null, sorted.at(-1) ?? null]
				: t.band === 'iqr'
					? [quantile(sorted, 0.25), quantile(sorted, 0.75)]
					: [undefined, undefined];
		out.push({
			...cell[0],
			[t.over]: label,
			value: stat(values, t.stat),
			lo: band[0],
			hi: band[1],
			n: values.length,
			meta: undefined
		});
	}
	return { points: out };
};

const indexUnit = (
	as: Extract<Transform, { type: 'indexTo' }>['as'],
	year: number,
	unit: string
) =>
	as === 'percent'
		? `% vs ${year}`
		: as === 'ratio'
			? `ratio to ${year}`
			: as === 'index'
				? `Index (${year} = 100)`
				: unit;

/** Change relative to a base year, with the base taken from **each series** (B2, B3). */
const indexTo: Step<Extract<Transform, { type: 'indexTo' }>> = (points, t) => {
	const out: IamcPoint[] = [];
	let noBase = 0;
	for (const series of seriesOf(points).values()) {
		const base = series.find((p) => p.year === t.year)?.value ?? null;
		if (base === null || (base === 0 && t.as !== 'diff')) noBase++;
		for (const p of series) {
			let value: number | null = null;
			if (p.value !== null && base !== null) {
				if (t.as === 'diff') value = p.value - base;
				else if (base !== 0) {
					const ratio = p.value / base;
					value = t.as === 'percent' ? (ratio - 1) * 100 : t.as === 'index' ? ratio * 100 : ratio;
				}
			}
			out.push({
				...p,
				value,
				lo: undefined,
				hi: undefined,
				unit: indexUnit(t.as, t.year, p.unit)
			});
		}
	}
	return {
		points: out,
		checks: noBase
			? [
					{
						level: 'caveat',
						title: `${noBase} series have no usable value in ${t.year}`,
						detail: 'They are shown as missing.'
					}
				]
			: []
	};
};

/** Total per (model, scenario, region, year) — matched per series, not "the first total row" (B4). */
function totals(points: IamcPoint[], total: string) {
	const map = new Map<string, number | null>();
	for (const p of points) {
		if (p.variable === total) map.set(cellKey(p, ['variable', 'unit']), p.value);
	}
	return map;
}

const shareOf: Step<Extract<Transform, { type: 'shareOf' }>> = (points, t) => {
	const totalOf = totals(points, t.total);
	let missing = 0;
	const out = points
		.filter((p) => p.variable !== t.total)
		.map((p) => {
			const total = totalOf.get(cellKey(p, ['variable', 'unit'])) ?? null;
			if (total === null) missing++;
			const value = p.value !== null && total ? (p.value / total) * 100 : null;
			return { ...p, value, lo: undefined, hi: undefined, unit: `% of ${t.total}` };
		});
	const checks: Check[] = [];
	if (!totalOf.size)
		checks.push({
			level: 'error',
			title: `No rows for the total variable "${t.total}"`,
			detail: 'Add it to the query.'
		});
	else if (missing)
		checks.push({ level: 'caveat', title: `${missing} values have no matching total` });
	return { points: out, checks };
};

const changeInShare: Step<Extract<Transform, { type: 'changeInShare' }>> = (points, t, frame) => {
	const shares = shareOf(points, { type: 'shareOf', total: t.total }, frame);
	const out: IamcPoint[] = [];
	for (const series of seriesOf(shares.points).values()) {
		const base = series.find((p) => p.year === t.baseYear)?.value ?? null;
		for (const p of series) {
			const value =
				p.value === null || base === null
					? null
					: t.as === 'points'
						? p.value - base
						: base === 0
							? null
							: ((p.value - base) / base) * 100;
			out.push({
				...p,
				value,
				unit: t.as === 'points' ? `pp vs ${t.baseYear}` : `% change in share vs ${t.baseYear}`
			});
		}
	}
	return { points: out, checks: shares.checks };
};

/** Difference to a reference value of one dimension — e.g. every scenario vs "Current Policies". */
const diffVs: Step<Extract<Transform, { type: 'diffVs' }>> = (points, t) => {
	const ref = new Map<string, number | null>();
	for (const p of points) if (p[t.dim] === t.reference) ref.set(cellKey(p, [t.dim]), p.value);
	const checks: Check[] = [];
	if (!ref.size) {
		checks.push({ level: 'error', title: `No data for the reference ${t.dim} "${t.reference}"` });
	}
	const out = points
		.filter((p) => t.keepReference || p[t.dim] !== t.reference)
		.map((p) => {
			const r = ref.get(cellKey(p, [t.dim])) ?? null;
			const value =
				p.value === null || r === null
					? null
					: t.as === 'diff'
						? p.value - r
						: r === 0
							? null
							: (p.value / r - 1) * 100;
			return {
				...p,
				value,
				lo: undefined,
				hi: undefined,
				unit: t.as === 'diff' ? p.unit : `% vs ${t.reference}`
			};
		});
	return { points: out, checks };
};

/** Running total over time (trapezoid rule on the years present) — e.g. carbon budgets. */
const cumulative: Step<Extract<Transform, { type: 'cumulative' }>> = (points, t) => {
	const out: IamcPoint[] = [];
	for (const series of seriesOf(points).values()) {
		const window = series.filter(
			(p) => p.year >= (t.from ?? -Infinity) && p.year <= (t.to ?? Infinity) && p.value !== null
		);
		const unit = (u: string) => (/\/\s*yr$/i.test(u) ? u.replace(/\s*\/\s*yr$/i, '') : `${u}·yr`);
		let sum = 0;
		window.forEach((p, i) => {
			if (i > 0) {
				const prev = window[i - 1];
				sum += ((prev.value! + p.value!) / 2) * (p.year - prev.year);
			}
			out.push({ ...p, value: sum, lo: undefined, hi: undefined, unit: unit(p.unit) });
		});
	}
	return { points: out };
};

/** Multiplicative unit factors. Extend as needed; unknown pairs are reported, not guessed. */
export const UNIT_FACTORS: Record<string, Record<string, number>> = {
	'Mt CO2/yr': { 'Gt CO2/yr': 1e-3, 'kt CO2/yr': 1e3 },
	'Gt CO2/yr': { 'Mt CO2/yr': 1e3 },
	'Mt CO2': { 'Gt CO2': 1e-3 },
	'Gt CO2': { 'Mt CO2': 1e3 },
	'EJ/yr': { 'PJ/yr': 1e3, 'TWh/yr': 277.7778, 'Mtoe/yr': 23.8846 },
	'PJ/yr': { 'EJ/yr': 1e-3, 'TWh/yr': 0.2777778 },
	'TWh/yr': { 'EJ/yr': 0.0036, 'PJ/yr': 3.6 },
	'billion US$2010/yr': { 'trillion US$2010/yr': 1e-3 }
};

export const unitTargets = (unit: string) => Object.keys(UNIT_FACTORS[unit] ?? {});

const convertUnit: Step<Extract<Transform, { type: 'convertUnit' }>> = (points, t) => {
	const skipped = new Set<string>();
	const out = points.map((p) => {
		if (p.unit === t.to) return p;
		const f = UNIT_FACTORS[p.unit]?.[t.to];
		if (f === undefined) {
			skipped.add(p.unit);
			return p;
		}
		const scale = (v: number | null | undefined) => (v == null ? v : v * f);
		return {
			...p,
			unit: t.to,
			value: scale(p.value) as number | null,
			lo: scale(p.lo),
			hi: scale(p.hi)
		};
	});
	return {
		points: out,
		checks: skipped.size
			? [
					{
						level: 'caveat',
						title: `No conversion to ${t.to} from ${[...skipped].join(', ')}`,
						detail: 'Those values are unchanged.'
					}
				]
			: []
	};
};

function matchesRule(v: number, r: ThresholdRule) {
	switch (r.op) {
		case '>':
			return v > r.value;
		case '>=':
			return v >= r.value;
		case '<':
			return v < r.value;
		case '<=':
			return v <= r.value;
		case 'between':
			return v >= r.value && v <= (r.max ?? Infinity);
		case 'outside':
			return v < r.value || v > (r.max ?? Infinity);
	}
}

/** Flags points that meet the rules; never changes a value (finding B5). */
const threshold: Step<Extract<Transform, { type: 'threshold' }>> = (points, t) => {
	let flagged = 0;
	const out = points.map((p) => {
		const rules = t.rules.filter((r) => !r.variable || r.variable === p.variable);
		const hit =
			p.value !== null &&
			rules.length > 0 &&
			(t.logic === 'all'
				? rules.every((r) => matchesRule(p.value!, r))
				: rules.some((r) => matchesRule(p.value!, r)));
		if (hit) flagged++;
		return { ...p, flagged: hit };
	});
	return {
		points: out,
		checks: [{ level: 'info', title: `${flagged} of ${points.length} values meet the threshold` }]
	};
};

// ── registry ─────────────────────────────────────────────────────────────────

// eslint-disable-next-line @typescript-eslint/no-explicit-any
const STEPS: Record<TransformType, Step<any>> = {
	yearRange,
	interpolate,
	dropEmptyYears,
	aggregate,
	indexTo,
	shareOf,
	changeInShare,
	diffVs,
	cumulative,
	convertUnit,
	threshold
};

export const TRANSFORM_LABELS: Record<TransformType, string> = {
	yearRange: 'Year range',
	interpolate: 'Interpolate gaps',
	dropEmptyYears: 'Drop empty years',
	aggregate: 'Aggregate',
	indexTo: 'Change vs base year',
	shareOf: 'Share of total',
	changeInShare: 'Change in share',
	diffVs: 'Difference vs reference',
	cumulative: 'Cumulative',
	convertUnit: 'Convert unit',
	threshold: 'Threshold'
};

/** Run the transforms in order. A failing step is reported and skipped, never fatal. */
export function applyTransforms(
	frame: IamcFrame,
	transforms: readonly Transform[]
): { frame: IamcFrame; checks: Check[] } {
	const checks: Check[] = [];
	let current = frame;
	for (const t of transforms) {
		try {
			const result = STEPS[t.type](current.points, t, current);
			current = createFrame(result.points);
			checks.push(...(result.checks ?? []));
		} catch (e) {
			checks.push({
				level: 'error',
				title: `${TRANSFORM_LABELS[t.type]} failed`,
				detail: (e as Error).message
			});
		}
	}
	return { frame: current, checks };
}

/** Exposed for tests and the table view: the stable identity of a series. */
export { fullKey };
