/** Readable numbers for ticks, tooltips, labels and tables. */
export function formatValue(v: unknown, digits?: number): string {
	if (typeof v !== 'number' || !Number.isFinite(v)) return '–';
	const a = Math.abs(v);
	const d = digits ?? (a >= 1000 ? 0 : a >= 100 ? 1 : a >= 1 ? 2 : a === 0 ? 0 : 3);
	return v
		.toLocaleString('en-GB', { maximumFractionDigits: d, minimumFractionDigits: 0 })
		.replace('-', '−');
}

/** Compact axis ticks: 12k, 1.5M. */
export function formatTick(v: unknown): string {
	if (typeof v !== 'number' || !Number.isFinite(v)) return '';
	const a = Math.abs(v);
	const s =
		a >= 1e6
			? `${+(v / 1e6).toFixed(1)}M`
			: a >= 1e4
				? `${+(v / 1e3).toFixed(0)}k`
				: a >= 1e3
					? `${+(v / 1e3).toFixed(1)}k`
					: `${+v.toFixed(a < 1 ? 2 : a < 10 ? 1 : 0)}`;
	return s.replace('-', '−');
}

export const formatYear = (v: unknown) => String(v);
