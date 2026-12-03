import type { Dim, IamcFrame } from '../frame/types.js';
import { DASHES } from '../palette.js';
import type { ChartTypeId, Encoding } from '../spec/types.js';

/**
 * Encoding resolver (blueprint §7.4): turns the saved encoding — which may say `'auto'` —
 * into concrete channels for this frame.
 *
 * Series identity is the tuple of **every** dimension that varies (finding A3). Colour,
 * dash and facet are encodings of parts of it; whatever is left goes into the series
 * label, so two series are never silently merged.
 */
export interface ResolvedEncoding {
	x: 'year' | Dim;
	color: Dim | null;
	dash: Dim | null;
	facet: Dim | null;
	/** Varying dims that identify a series within one panel. */
	series: Dim[];
	stack: boolean;
	/** The year shown when x is a dimension. */
	year: number | null;
	/** Which channels were chosen automatically (the editor shows "auto: …"). */
	auto: { x: boolean; color: boolean; dash: boolean; facet: boolean };
}

/** Preferred order for colour: scenario comparisons are the typical IAM question. */
const PRIORITY: Dim[] = ['scenario', 'region', 'variable', 'model', 'unit'];

const byPriority = (dims: Dim[]) =>
	[...dims].sort((a, b) => PRIORITY.indexOf(a) - PRIORITY.indexOf(b));

const YEAR_AXIS: ChartTypeId[] = ['line', 'area', 'band', 'heatmap'];

export function resolveEncoding(
	frame: IamcFrame,
	enc: Encoding,
	type: ChartTypeId
): ResolvedEncoding {
	const varying = byPriority(frame.varying);
	const explicit = (v: string | undefined): Dim | null =>
		v && v !== 'auto' && v !== 'none' ? (v as Dim) : null;
	const chosenColor = explicit(enc.color);

	// x
	let x: 'year' | Dim;
	if (enc.x !== 'auto') x = enc.x;
	else if (YEAR_AXIS.includes(type) || type === 'scatter' || type === 'table') x = 'year';
	else if (type === 'bar') x = varying.find((d) => d !== chosenColor) ?? 'year';
	else if (frame.years.length > 1 && varying.length < 2) x = 'year';
	else x = varying.find((d) => d !== chosenColor) ?? 'year';
	if (YEAR_AXIS.includes(type)) x = 'year';

	const free = (used: (Dim | null)[]) => varying.filter((d) => d !== x && !used.includes(d));

	// facet: explicit, or auto when three or more dims would otherwise share one panel
	let facet: Dim | null = null;
	if (enc.facet && enc.facet !== 'auto') facet = explicit(enc.facet);
	else if (enc.facet === 'auto') {
		const rest = free([chosenColor]);
		if (
			rest.length >= 2 ||
			(rest.length === 1 && chosenColor && type !== 'line' && type !== 'band')
		) {
			const candidates = rest.filter((d) => frame.dims[d].length <= 9);
			facet = candidates.sort((a, b) => frame.dims[a].length - frame.dims[b].length)[0] ?? null;
		}
	}

	// color
	let color: Dim | null;
	if (enc.color === 'none') color = null;
	else if (chosenColor) color = chosenColor;
	else color = free([facet])[0] ?? null;

	// dash: lines and bands only
	let dash: Dim | null = null;
	if (type === 'line' || type === 'band') {
		if (enc.dash && enc.dash !== 'auto') dash = explicit(enc.dash);
		else {
			const next = free([facet, color])[0];
			dash = next && frame.dims[next].length <= DASHES.length ? next : null;
		}
	}

	const series = varying.filter((d) => d !== x && d !== facet);
	const year = x === 'year' ? null : resolveYear(frame, enc.year ?? 'latest');

	return {
		x,
		color,
		dash,
		facet,
		series,
		stack: Boolean(enc.stack) && (type === 'column' || type === 'bar' || type === 'area'),
		year,
		auto: {
			x: enc.x === 'auto',
			color: enc.color === 'auto',
			dash: (enc.dash ?? 'auto') === 'auto',
			facet: enc.facet === 'auto'
		}
	};
}

/**
 * The year to show on a category axis: the requested one if it has data, else the
 * latest (or first) year that most series cover — never an empty default (finding A5).
 */
export function resolveYear(
	frame: IamcFrame,
	requested: number | 'latest' | 'first'
): number | null {
	if (!frame.years.length) return null;
	const coverage = new Map<number, number>();
	for (const p of frame.points)
		if (p.value !== null) coverage.set(p.year, (coverage.get(p.year) ?? 0) + 1);
	if (typeof requested === 'number' && coverage.has(requested)) return requested;
	const best = Math.max(0, ...coverage.values());
	const years = frame.years.filter((y) => coverage.get(y) === best);
	if (!years.length) return frame.years.at(-1)!;
	return requested === 'first' ? years[0] : years.at(-1)!;
}

/**
 * Strip the common `|`-delimited prefix of hierarchical variable names, so
 * `Primary Energy|Coal`, `Primary Energy|Gas` read as `Coal`, `Gas` under a
 * `Primary Energy` heading. One formatter per chart (finding C8).
 */
export function createLabelFormatter(names: readonly string[], delimiter = '|') {
	const split = names.map((n) => n.split(delimiter));
	let common = 0;
	if (split.length > 1) {
		const min = Math.min(...split.map((s) => s.length));
		while (common < min - 1 && split.every((s) => s[common] === split[0][common])) common++;
	}
	const prefix = common ? split[0].slice(0, common).join(delimiter) : '';
	return {
		prefix,
		format: (name: string) =>
			prefix && name.startsWith(prefix + delimiter) ? name.slice(prefix.length + 1) : name
	};
}
