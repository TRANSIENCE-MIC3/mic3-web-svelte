import { createLoader, type Loader } from './query/loader.js';
import { resolveEncoding, type ResolvedEncoding } from './encoding/encoding.js';
import type { Check, FrameResult, IamcFrame } from './frame/types.js';
import { buildChartModel, type ChartModel } from './model/model.js';
import { CHART_TYPES } from './registry/types.js';
import { resolveDisplay, type ChartSpec, type DisplayOptions } from './spec/types.js';
import { applyTransforms, type Transform } from './transforms/transforms.js';
import { syntheticDataset } from './demo/synthetic.js';
import { getContext, setContext } from 'svelte';

/**
 * spec + loaded frame → everything a view needs. Pure, so it re-derives cheaply when
 * only the encoding or display changes; the frame is only re-fetched when the
 * request (source + query) changes.
 */
export interface Prepared {
	frame: IamcFrame;
	checks: Check[];
	encoding: ResolvedEncoding;
	model: ChartModel;
	display: ReturnType<typeof resolveDisplay>;
	/** Set when the chart type can't draw this frame; the view falls back to a message. */
	rejected?: string;
}

export function prepare(
	spec: ChartSpec,
	loaded: FrameResult,
	host: { display?: DisplayOptions; colorMap?: Record<string, string> } = {}
): Prepared {
	const transforms: Transform[] = [
		...(spec.query.years
			? [{ type: 'yearRange' as const, from: spec.query.years[0], to: spec.query.years[1] }]
			: []),
		...spec.transforms
	];
	const { frame, checks } = applyTransforms(loaded.frame, transforms);
	const display = resolveDisplay(spec.display, host.display);
	const type = CHART_TYPES[spec.chart.type] ?? CHART_TYPES.line;
	const encoding = resolveEncoding(frame, spec.chart.encoding, type.id);
	const accepted = type.accepts(frame, encoding, spec.chart.options ?? {});
	const model = buildChartModel(frame, encoding, {
		palette: display.palette,
		colorMap: host.colorMap,
		yIncludeZero: display.yIncludeZero,
		options: spec.chart.options
	});
	return {
		frame,
		checks: [...loaded.checks, ...checks],
		encoding,
		model,
		display,
		...(accepted === true ? {} : { rejected: accepted })
	};
}

// ── loader in context ────────────────────────────────────────────────────────

const LOADER = Symbol('chart-loader');

let demoLoader: Loader | undefined;

/** The default loader knows the in-app datasets; hosts provide one with an API client. */
export function defaultLoader(): Loader {
	demoLoader ??= createLoader({ datasets: { synthetic: syntheticDataset } });
	return demoLoader;
}

export const setChartLoader = (loader: Loader) => setContext(LOADER, loader);
export const getChartLoader = (): Loader =>
	getContext<Loader | undefined>(LOADER) ?? defaultLoader();
