import { createFrame } from '../frame/frame.js';
import type { Dim, FrameResult } from '../frame/types.js';
import type { Prepared } from '../pipeline.js';
import { CHART_TYPES } from '../registry/types.js';
import { migrateSpec } from '../spec/migrate.js';
import type { ChartSpec, ChartTypeId, Encoding } from '../spec/types.js';

export type PanelId = 'data' | 'query' | 'chart' | 'transforms' | 'display';

/** A blank chart over the demo dataset. */
export const newChart = (): ChartSpec => ({
	version: 2,
	title: 'Untitled chart',
	source: { kind: 'dataset', id: 'synthetic' },
	query: { model: ['IAM-A'], region: ['World'], variable: ['Emissions|CO2'] },
	transforms: [],
	chart: { type: 'line', encoding: { ...CHART_TYPES.line.defaults.encoding } },
	display: {}
});

/** Spec ⇄ URL-safe base64 of its UTF-8 JSON (for "Copy link"). */
function encode(spec: ChartSpec) {
	let binary = '';
	for (const byte of new TextEncoder().encode(JSON.stringify(spec)))
		binary += String.fromCharCode(byte);
	return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function decode(text: string): ChartSpec {
	const binary = atob(text.replace(/-/g, '+').replace(/_/g, '/'));
	const bytes = Uint8Array.from(binary, (c) => c.charCodeAt(0));
	return migrateSpec(new TextDecoder().decode(bytes));
}

/**
 * Everything the maker edits: one `$state` spec (every panel edits a slice of it) plus
 * undo history and UI selection. Editor state never goes into the spec (blueprint §7.4).
 */
export class MakerState {
	spec = $state<ChartSpec>(newChart());
	panel = $state<PanelId>('chart');
	/** Which transform step the inspector shows expanded. */
	openStep = $state<number | null>(null);
	/** The unfiltered source, for chips and option lists. */
	source = $state.raw<FrameResult>({ frame: createFrame([]), checks: [] });
	prepared = $state<Prepared | null>(null);
	drawerOpen = $state(true);

	#history: string[] = [];
	#index = $state(0);
	#size = $state(1);
	#timer: ReturnType<typeof setTimeout> | undefined;
	#restoring = false;

	constructor(initial: ChartSpec) {
		this.spec = structuredClone(initial);
		this.#history = [JSON.stringify(initial)];
	}

	get canUndo() {
		return this.#index > 0;
	}
	get canRedo() {
		return this.#index < this.#size - 1;
	}

	/** Call from an effect that reads the whole spec; coalesces edits into history steps. */
	record(snapshot: string) {
		if (this.#restoring) {
			this.#restoring = false;
			return;
		}
		clearTimeout(this.#timer);
		this.#timer = setTimeout(() => {
			if (snapshot === this.#history[this.#index]) return;
			this.#history = [...this.#history.slice(0, this.#index + 1), snapshot].slice(-100);
			this.#index = this.#history.length - 1;
			this.#size = this.#history.length;
		}, 350);
	}

	#restore(i: number) {
		clearTimeout(this.#timer);
		this.#index = i;
		this.#restoring = true;
		this.spec = JSON.parse(this.#history[i]) as ChartSpec;
	}

	undo = () => this.canUndo && this.#restore(this.#index - 1);
	redo = () => this.canRedo && this.#restore(this.#index + 1);

	/** Replace the whole spec (example, new chart, pasted spec) as one history step. */
	load(next: ChartSpec) {
		this.spec = structuredClone(next);
		this.openStep = null;
	}

	toggleValue(dim: Dim, value: string) {
		const current = this.spec.query[dim] ?? [];
		const next = current.includes(value) ? current.filter((v) => v !== value) : [...current, value];
		if (next.length) this.spec.query[dim] = next;
		else delete this.spec.query[dim];
	}

	/** Switch chart type, keeping a manual colour choice; axis choices reset to the type's defaults. */
	setType(id: ChartTypeId) {
		const { defaults } = CHART_TYPES[id];
		const keep: Partial<Encoding> =
			this.spec.chart.encoding.color !== 'auto' ? { color: this.spec.chart.encoding.color } : {};
		this.spec.chart = {
			type: id,
			encoding: { ...defaults.encoding, ...keep },
			options: { ...defaults.options, ...this.spec.chart.options }
		};
		if (id === 'scatter') {
			const vars = this.spec.query.variable?.length
				? this.spec.query.variable
				: this.source.frame.dims.variable;
			const o = this.spec.chart.options ?? {};
			this.spec.chart.options = {
				...o,
				xVariable: o.xVariable ?? vars[0],
				yVariable: o.yVariable ?? vars[1] ?? vars[0]
			};
		}
	}

	shareUrl() {
		return `${location.origin}/maker#spec=${encode($state.snapshot(this.spec))}`;
	}

	static fromHash(hash: string): ChartSpec | null {
		const m = /spec=([\w-]+)/.exec(hash);
		if (!m) return null;
		try {
			return decode(m[1]);
		} catch {
			return null;
		}
	}
}
