/**
 * Figure export: every <svg> inside the chart body, composed into one standalone SVG at
 * the positions they occupy on screen, with computed styles written back as attributes
 * (so the file opens correctly in Illustrator / Inkscape / Figma).
 */
const STYLE_PROPS = [
	'fill',
	'fill-opacity',
	'stroke',
	'stroke-width',
	'stroke-dasharray',
	'stroke-opacity',
	'opacity',
	'font-family',
	'font-size',
	'font-weight',
	'text-anchor',
	'dominant-baseline'
];

function inline(source: Element, target: Element) {
	const cs = getComputedStyle(source);
	for (const prop of STYLE_PROPS) {
		const v = cs.getPropertyValue(prop);
		if (v && v !== 'normal' && v !== 'auto') target.setAttribute(prop, v);
	}
	target.removeAttribute('class');
	const s = source.children;
	const t = target.children;
	for (let i = 0; i < s.length; i++) inline(s[i], t[i]);
}

export function composeSvg(container: HTMLElement, title?: string): string {
	const box = container.getBoundingClientRect();
	const top = title ? 28 : 0;
	const ns = 'http://www.w3.org/2000/svg';
	const out = document.createElementNS(ns, 'svg');
	out.setAttribute('xmlns', ns);
	out.setAttribute('width', String(Math.ceil(box.width)));
	out.setAttribute('height', String(Math.ceil(box.height + top)));
	out.setAttribute('viewBox', `0 0 ${Math.ceil(box.width)} ${Math.ceil(box.height + top)}`);
	const bg = document.createElementNS(ns, 'rect');
	bg.setAttribute('width', '100%');
	bg.setAttribute('height', '100%');
	bg.setAttribute('fill', '#ffffff');
	out.append(bg);
	if (title) {
		const t = document.createElementNS(ns, 'text');
		t.setAttribute('x', '0');
		t.setAttribute('y', '18');
		t.setAttribute('font-family', 'Manrope, system-ui, sans-serif');
		t.setAttribute('font-size', '15');
		t.setAttribute('font-weight', '700');
		t.setAttribute('fill', '#172b2a');
		t.textContent = title;
		out.append(t);
	}
	for (const svg of container.querySelectorAll('svg')) {
		if (svg.parentElement?.closest('svg')) continue; // nested: drawn with its parent
		const r = svg.getBoundingClientRect();
		if (!r.width || !r.height) continue;
		const clone = svg.cloneNode(true) as SVGSVGElement;
		inline(svg, clone);
		clone.setAttribute('x', String(r.left - box.left));
		clone.setAttribute('y', String(r.top - box.top + top));
		clone.setAttribute('width', String(r.width));
		clone.setAttribute('height', String(r.height));
		out.append(clone);
	}
	return new XMLSerializer().serializeToString(out);
}

export function download(content: string, type: string, filename: string) {
	const url = URL.createObjectURL(new Blob([content], { type }));
	const a = document.createElement('a');
	a.href = url;
	a.download = filename;
	document.body.append(a);
	a.click();
	a.remove();
	setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export const slug = (s: string) =>
	s
		.toLowerCase()
		.replace(/[^a-z0-9]+/g, '-')
		.replace(/^-|-$/g, '') || 'chart';
