import type { ChartConfig } from '#lib/components/ui/chart/index.js';
import type { PanelModel } from '../../model/model.js';
import type { Prepared } from '../../pipeline.js';
import type { ChartSpec } from '../../spec/types.js';

/** What every renderer receives: the prepared model, never raw rows. */
export interface RendererProps {
	prepared: Prepared;
	spec: ChartSpec;
	height: number;
}

/** shadcn `Chart.Container` config for a panel (labels + colours for the tooltip). */
export const configFor = (panel: PanelModel): ChartConfig =>
	Object.fromEntries(panel.series.map((s) => [s.key, { label: s.label, color: s.color }]));

/** Plot padding shared by the cartesian renderers. */
export const PADDING = { left: 52, right: 16, top: 10, bottom: 26 };
