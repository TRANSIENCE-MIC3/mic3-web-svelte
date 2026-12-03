import ChartArea from '@lucide/svelte/icons/chart-area';
import ChartBar from '@lucide/svelte/icons/chart-bar';
import ChartColumn from '@lucide/svelte/icons/chart-column';
import ChartLine from '@lucide/svelte/icons/chart-line';
import ChartScatter from '@lucide/svelte/icons/chart-scatter';
import ChartSpline from '@lucide/svelte/icons/chart-spline';
import Grid3x3 from '@lucide/svelte/icons/grid-3x3';
import Table2 from '@lucide/svelte/icons/table-2';
import type { Component } from 'svelte';

import type { ChartTypeId } from '../spec/types.js';

export const TYPE_ICONS: Record<ChartTypeId, Component<{ size?: number }>> = {
	line: ChartLine,
	area: ChartArea,
	column: ChartColumn,
	bar: ChartBar,
	band: ChartSpline,
	scatter: ChartScatter,
	heatmap: Grid3x3,
	table: Table2
};
