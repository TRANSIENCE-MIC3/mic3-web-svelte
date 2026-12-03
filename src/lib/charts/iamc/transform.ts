import type { ChartSpec, Transform } from '../spec.js';
import type { IamcDimension, IamcQuery, IamcRow, SeriesSelector } from './types.js';

/**
 * Pure IAMC → chart-ready transforms. No Svelte, no DOM: unit-tested, usable on the
 * server (exports, posters) and in a worker for large result sets.
 */

export function filterRows(rows: readonly IamcRow[], query: IamcQuery): IamcRow[] {
	const [from, to] = query.years ?? [-Infinity, Infinity];
	return rows.filter(
		(row) =>
			row.year >= from &&
			row.year <= to &&
			(['model', 'scenario', 'region', 'variable', 'unit'] as const).every((dim) => {
				const allowed = query[dim];
				return !allowed || allowed.includes(row[dim]);
			})
	);
}

export const seriesKey = (row: IamcRow, by: readonly IamcDimension[]) =>
	by.map((dim) => row[dim]).join(' · ');

export const matches = (row: IamcRow, selector: SeriesSelector) =>
	Object.entries(selector).every(([dim, value]) => row[dim as IamcDimension] === value);

export type ChartSeries = {
	key: string;
	label: string;
	/** The dimension values that identify the series. */
	dims: Partial<Record<IamcDimension, string>>;
	unit: string;
	isReference: boolean;
};

/** One row per x value; one numeric (or null) column per series key. */
export type WideRow = { year: number } & Record<string, number | null>;

export type ChartFrame = {
	series: ChartSeries[];
	rows: WideRow[];
	years: number[];
	/** Units across all series; more than one means the axis needs splitting or a warning. */
	units: string[];
	reference?: ChartSeries;
};

/** Long → wide, keyed by `spec.seriesBy`, then the spec's transform applied. */
export function buildFrame(source: readonly IamcRow[], spec: ChartSpec): ChartFrame {
	const rows = filterRows(source, spec.query);
	const labelBy = spec.labelBy ?? spec.seriesBy;

	const seriesMap = new Map<string, ChartSeries>();
	const byYear = new Map<number, WideRow>();
	for (const row of rows) {
		const key = seriesKey(row, spec.seriesBy);
		if (!seriesMap.has(key)) {
			seriesMap.set(key, {
				key,
				label: seriesKey(row, labelBy),
				dims: Object.fromEntries(spec.seriesBy.map((dim) => [dim, row[dim]])),
				unit: row.unit,
				isReference: spec.reference ? matches(row, spec.reference) : false
			});
		}
		let wide = byYear.get(row.year);
		if (!wide) byYear.set(row.year, (wide = { year: row.year } as WideRow));
		wide[key] = row.value;
	}

	const series = [...seriesMap.values()];
	const years = [...byYear.keys()].sort((a, b) => a - b);
	const wide = years.map((year) => {
		const row = byYear.get(year)!;
		for (const s of series) if (!(s.key in row)) row[s.key] = null;
		return row;
	});

	const frame: ChartFrame = {
		series,
		rows: wide,
		years,
		units: [...new Set(series.map((s) => s.unit))],
		reference: series.find((s) => s.isReference)
	};
	return applyTransform(frame, spec.transform ?? { kind: 'none' });
}

export function applyTransform(frame: ChartFrame, transform: Transform): ChartFrame {
	const keys = frame.series.map((s) => s.key);
	const ref = frame.reference?.key;
	const map = (fn: (row: WideRow, key: string) => number | null, unit: string) => ({
		...frame,
		rows: frame.rows.map((row) => {
			const out = { year: row.year } as WideRow;
			for (const key of keys) out[key] = fn(row, key);
			return out;
		}),
		series: frame.series.map((s) => ({ ...s, unit })),
		units: [unit]
	});

	switch (transform.kind) {
		case 'none':
			return frame;
		case 'index': {
			const base = frame.rows.find((r) => r.year === transform.baseYear);
			return map((row, key) => {
				const b = base?.[key];
				return b && row[key] !== null ? (row[key] / b) * 100 : null;
			}, `Index ${transform.baseYear}=100`);
		}
		case 'difference-percent':
			if (!ref) throw new Error('difference-percent needs spec.reference');
			return map(
				(row, key) => (row[key] !== null && row[ref] ? (row[key] / row[ref] - 1) * 100 : null),
				'%'
			);
		case 'difference':
			if (!ref) throw new Error('difference needs spec.reference');
			return map(
				(row, key) => (row[key] !== null && row[ref] !== null ? row[key] - row[ref] : null),
				frame.units[0] ?? ''
			);
		case 'share':
			return map((row, key) => {
				const total = keys.reduce((sum, k) => sum + (row[k] ?? 0), 0);
				return total && row[key] !== null ? (row[key] / total) * 100 : null;
			}, '%');
	}
}

/** Value-axis domain: zero-based by default, topped at a round step. */
export function valueDomain(frame: ChartFrame, spec: ChartSpec): [number, number] {
	const values = frame.rows.flatMap((row) =>
		frame.series.map((s) => row[s.key]).filter((v): v is number => v !== null)
	);
	if (!values.length) return [0, 1];
	const step = spec.y?.nice ?? 1;
	const max = Math.ceil(Math.max(...values) / step) * step;
	const min =
		spec.y?.zero === false
			? Math.floor(Math.min(...values) / step) * step
			: Math.min(0, Math.floor(Math.min(...values) / step) * step);
	return [min, max === min ? min + step : max];
}
