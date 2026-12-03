import { DIMS, type Dim, type IamcFrame, type IamcPoint } from './types.js';

/** Build a frame (dimension index, years, varying dims) over a list of points. */
export function createFrame(points: IamcPoint[]): IamcFrame {
	const dims = Object.fromEntries(DIMS.map((d) => [d, [] as string[]])) as Record<Dim, string[]>;
	const seen = Object.fromEntries(DIMS.map((d) => [d, new Set<string>()])) as Record<
		Dim,
		Set<string>
	>;
	const years = new Set<number>();
	let hasBand = false;
	for (const p of points) {
		for (const d of DIMS) {
			if (!seen[d].has(p[d])) {
				seen[d].add(p[d]);
				dims[d].push(p[d]);
			}
		}
		years.add(p.year);
		if (p.lo != null || p.hi != null) hasBand = true;
	}
	return {
		points,
		dims,
		years: [...years].sort((a, b) => a - b),
		varying: DIMS.filter((d) => dims[d].length > 1),
		hasBand
	};
}

export const emptyFrame = (): IamcFrame => createFrame([]);

/** Join of the given dimensions' values — the identity of a series. */
export const keyOf = (p: Pick<IamcPoint, Dim>, dims: readonly Dim[]) =>
	dims.map((d) => p[d]).join(' · ');

/** The full IAMC identity, independent of which dims vary. */
export const fullKey = (p: Pick<IamcPoint, Dim>) => keyOf(p, DIMS);

/** Group points by series (all five dims), each series sorted by year. */
export function seriesOf(points: readonly IamcPoint[]): Map<string, IamcPoint[]> {
	const groups = new Map<string, IamcPoint[]>();
	for (const p of points) {
		const k = fullKey(p);
		const list = groups.get(k);
		if (list) list.push(p);
		else groups.set(k, [p]);
	}
	for (const list of groups.values()) list.sort((a, b) => a.year - b.year);
	return groups;
}

/** Filter by dimension values and an inclusive year window. Empty list = no constraint. */
export function filterPoints(
	points: readonly IamcPoint[],
	query: Partial<Record<Dim, readonly string[]>> & { years?: readonly [number, number] }
): IamcPoint[] {
	const sets = DIMS.flatMap((d) => {
		const values = query[d];
		return values && values.length ? [[d, new Set(values)] as const] : [];
	});
	const [from, to] = query.years ?? [-Infinity, Infinity];
	return points.filter(
		(p) => p.year >= from && p.year <= to && sets.every(([d, set]) => set.has(p[d]))
	);
}

export type WideRow = Record<Dim, string> & Record<string, string | number | null>;

/**
 * Wide view for tables and CSV: one row per series, one column per year.
 * Derived from the frame, so the table always matches the chart (finding A9).
 */
export function toWide(frame: IamcFrame): { columns: string[]; rows: WideRow[] } {
	const rows: WideRow[] = [];
	for (const series of seriesOf(frame.points).values()) {
		const first = series[0];
		const row = {
			model: first.model,
			scenario: first.scenario,
			region: first.region,
			variable: first.variable,
			unit: first.unit
		} as WideRow;
		for (const y of frame.years) row[String(y)] = null;
		for (const p of series) row[String(p.year)] = p.value;
		rows.push(row);
	}
	return { columns: [...DIMS, ...frame.years.map(String)], rows };
}

const csvCell = (v: unknown) => {
	if (v === null || v === undefined) return '';
	const s =
		typeof v === 'string'
			? v
			: typeof v === 'number' || typeof v === 'boolean'
				? String(v)
				: JSON.stringify(v);
	return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

/** IAMC wide CSV (Model, Scenario, Region, Variable, Unit, <years>…). */
export function toCsv(frame: IamcFrame, preamble: string[] = []): string {
	const { columns, rows } = toWide(frame);
	const header = columns.map((c) =>
		DIMS.includes(c as Dim) ? c[0].toUpperCase() + c.slice(1) : c
	);
	return [
		...preamble.map((line) => `# ${line}`),
		header.map(csvCell).join(','),
		...rows.map((r) => columns.map((c) => csvCell(r[c])).join(','))
	].join('\r\n');
}
