<script lang="ts">
	import { relationships } from '#lib/atlas-data.js';
	import { curve, H, inset, positions, reciprocal, W } from './map-geometry.js';

	/**
	 * WebGL layer under the model map: particles travel along each exchange, from the model
	 * that sends to the one that receives — the map's arrows, made literal.
	 *
	 * - It sits exactly on the SVG (same viewBox, same `meet` scaling), so particles ride the
	 *   drawn curves; the SVG stays on top for crisp text and accessible, clickable nodes.
	 * - Described exchanges flow brighter and denser than conceptual ones; when a model is
	 *   active its exchanges light up and the rest fade (eased, never abrupt).
	 * - No motion for `prefers-reduced-motion`, no WebGL → nothing (the SVG map is complete
	 *   on its own). Pauses off-screen and in background tabs.
	 */
	let { activeEdges = [] }: { activeEdges?: readonly string[] } = $props();

	let host = $state<HTMLDivElement>();
	// Read inside the render loop without re-running the setup effect.
	let active: readonly string[] = [];
	$effect(() => {
		active = activeEdges;
	});

	$effect(() => {
		const el = host;
		if (!el || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
		let disposed = false;
		let cleanup = () => {};

		void import('three').then((THREE) => {
			if (disposed) return;
			let renderer: InstanceType<typeof THREE.WebGLRenderer>;
			try {
				renderer = new THREE.WebGLRenderer({
					alpha: true,
					antialias: true,
					powerPreference: 'low-power'
				});
			} catch {
				return;
			}
			const dpr = Math.min(devicePixelRatio, 2);
			renderer.setPixelRatio(dpr);
			renderer.setClearColor(0x000000, 0);
			renderer.domElement.setAttribute('aria-hidden', 'true');
			el.append(renderer.domElement);

			// Bezier control points per edge, in SVG coordinates (same geometry as the map).
			const edges = relationships.map((r) => {
				const [a, b] = inset(positions[r.from], positions[r.to]);
				const c = curve(a, b, reciprocal.has(r.id) ? 9 : 0).controls;
				const described = r.basis === 'Described in the MIC3 brief';
				return {
					id: r.id,
					c,
					described,
					alpha: 0,
					count: described ? 9 : 5,
					speed: described ? 0.16 : 0.11
				};
			});
			const TRAIL = 5;
			const perEdge = edges.map((e) => e.count * TRAIL);
			const total = perEdge.reduce((a, b) => a + b, 0);

			const positionsAttr = new Float32Array(total * 3);
			const alphaAttr = new Float32Array(total);
			const sizeAttr = new Float32Array(total);
			const geometry = new THREE.BufferGeometry();
			geometry.setAttribute('position', new THREE.BufferAttribute(positionsAttr, 3));
			geometry.setAttribute('aAlpha', new THREE.BufferAttribute(alphaAttr, 1));
			geometry.setAttribute('aSize', new THREE.BufferAttribute(sizeAttr, 1));

			const material = new THREE.ShaderMaterial({
				transparent: true,
				depthWrite: false,
				uniforms: { uColor: { value: new THREE.Color('#00665c') }, uScale: { value: dpr } },
				vertexShader: /* glsl */ `
					attribute float aAlpha;
					attribute float aSize;
					varying float vAlpha;
					uniform float uScale;
					void main() {
						vAlpha = aAlpha;
						gl_PointSize = aSize * uScale;
						gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
					}`,
				fragmentShader: /* glsl */ `
					varying float vAlpha;
					uniform vec3 uColor;
					void main() {
						// Bright core plus a soft halo: reads as light travelling along the line.
						float d = length(gl_PointCoord - 0.5) * 2.0;
						float core = smoothstep(0.32, 0.0, d);
						float halo = exp(-d * d * 5.0) * 0.45;
						vec3 color = mix(uColor, vec3(0.55, 0.85, 0.78), core * 0.55);
						gl_FragColor = vec4(color, vAlpha * clamp(core + halo, 0.0, 1.0));
					}`
			});
			const scene = new THREE.Scene();
			scene.add(new THREE.Points(geometry, material));
			const camera = new THREE.OrthographicCamera(0, W, 0, -H, -1, 1);

			// Match the SVG's viewBox with preserveAspectRatio="xMidYMid meet".
			function resize() {
				const w = el!.clientWidth;
				const h = el!.clientHeight;
				if (!w || !h) return;
				renderer.setSize(w, h);
				const s = Math.min(w / W, h / H);
				const ox = (w - W * s) / 2;
				const oy = (h - H * s) / 2;
				camera.left = -ox / s;
				camera.right = (w - ox) / s;
				camera.top = oy / s;
				camera.bottom = -(h - oy) / s;
				camera.updateProjectionMatrix();
			}
			const ro = new ResizeObserver(resize);
			ro.observe(el);
			resize();

			const bezier = (c: (typeof edges)[number]['c'], t: number, i: 0 | 1) => {
				const u = 1 - t;
				return (
					u * u * u * c[0][i] +
					3 * u * u * t * c[1][i] +
					3 * u * t * t * c[2][i] +
					t * t * t * c[3][i]
				);
			};

			let frame = 0;
			let last = 0;
			let clock = 0;
			let onScreen = true;
			function draw(now: number) {
				frame = requestAnimationFrame(draw);
				if (!onScreen || document.hidden) {
					last = now;
					return;
				}
				const dt = last ? Math.min(0.05, (now - last) / 1000) : 0.016;
				last = now;
				clock += dt;
				const focus = active.length > 0;
				let k = 0;
				for (const e of edges) {
					const on = active.includes(e.id);
					// Selected: its exchanges glow; idle: described strong, conceptual quiet.
					const target = focus ? (on ? 1 : 0.08) : e.described ? 0.85 : 0.4;
					e.alpha += (target - e.alpha) * (1 - Math.exp(-dt * 6));
					const speed = e.speed * (focus && on ? 1.35 : 1);
					for (let p = 0; p < e.count; p++) {
						const head = (clock * speed + p / e.count) % 1;
						for (let tr = 0; tr < TRAIL; tr++) {
							const t = head - tr * 0.014;
							const vis = t < 0 ? 0 : Math.sin(Math.PI * t);
							positionsAttr[k * 3] = bezier(e.c, Math.max(0, t), 0);
							positionsAttr[k * 3 + 1] = -bezier(e.c, Math.max(0, t), 1);
							alphaAttr[k] = e.alpha * vis * (1 - tr / TRAIL);
							sizeAttr[k] = (e.described ? 18 : 13) * (1 - tr * 0.14) * (focus && on ? 1.2 : 1);
							k++;
						}
					}
				}
				geometry.attributes.position.needsUpdate = true;
				geometry.attributes.aAlpha.needsUpdate = true;
				geometry.attributes.aSize.needsUpdate = true;
				renderer.render(scene, camera);
			}
			frame = requestAnimationFrame(draw);

			const io = new IntersectionObserver(([entry]) => (onScreen = entry.isIntersecting));
			io.observe(el);

			cleanup = () => {
				cancelAnimationFrame(frame);
				io.disconnect();
				ro.disconnect();
				geometry.dispose();
				material.dispose();
				renderer.dispose();
				renderer.domElement.remove();
			};
		});

		return () => {
			disposed = true;
			cleanup();
		};
	});
</script>

<div class="flow" bind:this={host} aria-hidden="true"></div>

<style>
	.flow {
		position: absolute;
		inset: 0;
		pointer-events: none;
	}
	.flow :global(canvas) {
		display: block;
		width: 100%;
		height: 100%;
	}
</style>
