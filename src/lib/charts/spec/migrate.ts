import type { Dim } from '../frame/types.js';
import type { ThresholdRule, Transform } from '../transforms/transforms.js';
import { PALETTE_IDS, type PaletteId } from '../palette.js';
import type {
	Annotation,
	ChartSpec,
	ChartTypeId,
	DisplayOptions,
	Encoding,
	Query,
	Source
} from './types.js';

/**
 * `migrateSpec` (blueprint §7.9): pure, total and idempotent. Accepts a v1 IAM PARIS
 * `ChartConfig` (object or JSON string, as `block_graph.config` stores either) or a v2
 * spec, and always returns a v2 spec. Run it on read, everywhere.
 */
export function migrateSpec(input: unknown): ChartSpec {
	let value = input;
	if (typeof value === 'string') {
		try {
			value = JSON.parse(value);
		} catch {
			value = {};
		}
	}
	const config = (value && typeof value === 'object' ? value : {}) as Record<string, unknown>;
	if (config.version === 2) return config as unknown as ChartSpec;
	return fromV1(config);
}

/** The flat, unversioned v1 config (IAM PARIS `types/index.ts` → `ChartConfig`). */
export interface V1Config {
	title?: string;
	description?: string;
	dataSource?: 'api' | 'upload' | 'raw';
	selectedStudy?: string;
	selectedWorkspace?: string;
	uploadBatchInfo?: { id?: string } | string | null;
	rawData?: string;
	queryFilters?: Record<string, unknown> & { years?: [number, number] };
	visualizationType?: string;
	groupByField?: string;
	xKey?: string;
	selectedYear?: number | null;
	transitionChartMode?: boolean;
	interpolateYears?: boolean;
	removeNullYears?: boolean;
	metadata?: {
		calculationMode?: 'percentageChange' | 'share';
		selectedBaseYear?: number;
		showLabels?: boolean;
		enableHighlighting?: boolean;
		filters?: {
			operator?: string;
			value?: number;
			valueMax?: number | null;
			logic?: string;
			active?: boolean;
			indicator?: string;
		}[];
		shareConfig?: { totalVariable?: string } | null;
	};
	display?: {
		height?: string | number;
		interactive?: boolean;
		yIncludeZero?: boolean;
		palette?: string;
	};
	// dropped: stackField, swapAxes, hideSources (dead or editor state — findings A7, C2)
}

const DIM_ALIASES: Record<string, Dim> = {
	modelName: 'model',
	model: 'model',
	scenario: 'scenario',
	region: 'region',
	variable: 'variable',
	unit: 'unit'
};

const strings = (v: unknown) => (Array.isArray(v) ? v.map(String).filter(Boolean) : []);

/** v1 auto-detection, used only to decide whether a saved grouping was really a choice. */
function v1Detected(query: Query): Dim {
	const order: Dim[] = ['scenario', 'region', 'variable', 'model'];
	const multi = order.filter((d) => (query[d]?.length ?? 0) > 1);
	return multi[0] ?? 'region';
}

function fromV1(c: V1Config): ChartSpec {
	const qf = c.queryFilters ?? {};
	const query: Query = {};
	for (const [key, dim] of Object.entries(DIM_ALIASES)) {
		const values = strings(qf[key]);
		if (values.length) query[dim] = [...new Set([...(query[dim] ?? []), ...values])];
	}
	if (Array.isArray(qf.years) && qf.years.length === 2)
		query.years = [Number(qf.years[0]), Number(qf.years[1])];

	const batch = typeof c.uploadBatchInfo === 'string' ? c.uploadBatchInfo : c.uploadBatchInfo?.id;
	const source: Source =
		c.dataSource === 'upload'
			? { kind: 'upload', batchId: String(batch ?? '') }
			: c.dataSource === 'raw'
				? { kind: 'inline', format: 'auto', data: c.rawData ?? '' }
				: { kind: 'results', study: c.selectedStudy ?? '', workspace: c.selectedWorkspace ?? '' };

	const group = c.groupByField ? DIM_ALIASES[c.groupByField] : undefined;
	const xDim = c.xKey && c.xKey !== 'years' ? DIM_ALIASES[c.xKey] : undefined;
	const isBar = c.visualizationType === 'bar';
	const type: ChartTypeId = isBar ? 'column' : 'line';

	const encoding: Encoding = {
		x: xDim ?? (isBar && c.xKey && c.xKey !== 'years' ? 'auto' : 'year'),
		// Store 'auto' when the saved grouping is what v1 would have detected anyway.
		color: !group || group === v1Detected(query) ? 'auto' : group,
		dash: 'auto',
		facet: 'none',
		stack: Boolean(c.transitionChartMode),
		...(xDim ? { year: c.selectedYear ?? 'latest' } : {})
	};

	const transforms: Transform[] = [];
	if (c.interpolateYears) transforms.push({ type: 'interpolate', step: 'auto' });
	else if (c.removeNullYears) transforms.push({ type: 'dropEmptyYears' });

	const annotations: Annotation[] = [];
	const md = c.metadata;
	if (md?.calculationMode && md.selectedBaseYear) {
		if (md.calculationMode === 'percentageChange') {
			transforms.push({ type: 'indexTo', year: md.selectedBaseYear, as: 'percent' });
		} else if (md.calculationMode === 'share' && md.shareConfig?.totalVariable) {
			transforms.push({ type: 'shareOf', total: md.shareConfig.totalVariable });
		}
		annotations.push({ type: 'yearLine', year: md.selectedBaseYear, label: 'Base year' });
	}
	const active = (md?.filters ?? []).filter(
		(f) => f.active !== false && typeof f.value === 'number'
	);
	if (md?.enableHighlighting && active.length) {
		const ops = ['>', '>=', '<', '<=', 'between', 'outside'];
		const rules: ThresholdRule[] = active.map((f) => ({
			op: (ops.includes(f.operator ?? '') ? f.operator : '>') as ThresholdRule['op'],
			value: f.value!,
			...(f.valueMax != null ? { max: f.valueMax } : {}),
			...(f.indicator ? { variable: f.indicator } : {})
		}));
		transforms.push({
			type: 'threshold',
			rules,
			logic: active.some((f) => f.logic === 'OR') ? 'any' : 'all'
		});
	}

	const d = c.display ?? {};
	const display: DisplayOptions = {
		...(d.height !== undefined
			? {
					height:
						typeof d.height === 'number'
							? d.height
							: d.height === 'tall' || d.height === 'full'
								? 'tall'
								: d.height === 'compact'
									? 'compact'
									: 'medium'
				}
			: {}),
		...(d.interactive !== undefined ? { interactive: d.interactive } : {}),
		...(d.yIncludeZero !== undefined ? { yIncludeZero: d.yIncludeZero } : {}),
		...(d.palette
			? {
					palette: (PALETTE_IDS.includes(d.palette as PaletteId) ? d.palette : 'atlas') as PaletteId
				}
			: {}),
		...(md?.showLabels ? { labels: true } : {})
	};

	return {
		version: 2,
		title: c.title || 'Untitled chart',
		...(c.description ? { description: c.description } : {}),
		source,
		query,
		transforms,
		chart: { type, encoding },
		display,
		...(annotations.length ? { annotations } : {})
	};
}
