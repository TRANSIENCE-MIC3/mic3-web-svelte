import { createFrame } from '../frame/frame.js';
import type { FrameResult, IamcPoint } from '../frame/types.js';

/**
 * Synthetic IAMC dataset for demos and tests. Deterministic, internally consistent
 * (totals are the sum of their parts) and **not model output**: fictional model names,
 * hand-tuned trajectories. Labelled as such wherever it is shown.
 *
 * It deliberately contains the shapes real ensembles have:
 *  - IAM-D stops in 2050 (a shorter model horizon)
 *  - IAM-C reports every 10 years after 2050 (gaps for `interpolate`)
 *  - four models per scenario (identity beyond one dimension, finding A3)
 */
export const DEMO_MODELS = ['IAM-A', 'IAM-B', 'IAM-C', 'IAM-D'] as const;
export const DEMO_SCENARIOS = [
	'Current Policies',
	'NDC',
	'Net Zero 2050',
	'Delayed Action'
] as const;
export const DEMO_REGIONS = ['World', 'EU27', 'China', 'USA', 'India'] as const;

const FUELS = ['Coal', 'Gas', 'Oil', 'Nuclear', 'Hydro', 'Biomass', 'Wind', 'Solar'] as const;
type Fuel = (typeof FUELS)[number];
const FOSSIL: Fuel[] = ['Coal', 'Gas', 'Oil'];

type Region = (typeof DEMO_REGIONS)[number];
type Scenario = (typeof DEMO_SCENARIOS)[number];

const BASE: Record<
	Region,
	{
		co2: number;
		pe: number;
		gdp: number;
		gdpGrowth: [number, number];
		peGrowth: number;
		mix: Record<Fuel, number>;
		price: number;
	}
> = {
	World: {
		co2: 37000,
		pe: 590,
		gdp: 120000,
		gdpGrowth: [0.028, 0.014],
		peGrowth: 0.009,
		price: 1,
		mix: {
			Coal: 0.27,
			Gas: 0.23,
			Oil: 0.31,
			Nuclear: 0.04,
			Hydro: 0.06,
			Biomass: 0.06,
			Wind: 0.02,
			Solar: 0.01
		}
	},
	EU27: {
		co2: 2800,
		pe: 60,
		gdp: 19000,
		gdpGrowth: [0.014, 0.011],
		peGrowth: -0.004,
		price: 1.4,
		mix: {
			Coal: 0.11,
			Gas: 0.24,
			Oil: 0.34,
			Nuclear: 0.11,
			Hydro: 0.05,
			Biomass: 0.09,
			Wind: 0.04,
			Solar: 0.02
		}
	},
	China: {
		co2: 11500,
		pe: 150,
		gdp: 23000,
		gdpGrowth: [0.05, 0.015],
		peGrowth: 0.012,
		price: 0.8,
		mix: {
			Coal: 0.56,
			Gas: 0.08,
			Oil: 0.19,
			Nuclear: 0.02,
			Hydro: 0.08,
			Biomass: 0.02,
			Wind: 0.03,
			Solar: 0.02
		}
	},
	USA: {
		co2: 4900,
		pe: 92,
		gdp: 19500,
		gdpGrowth: [0.019, 0.015],
		peGrowth: 0.001,
		price: 1.1,
		mix: {
			Coal: 0.11,
			Gas: 0.33,
			Oil: 0.37,
			Nuclear: 0.08,
			Hydro: 0.03,
			Biomass: 0.04,
			Wind: 0.03,
			Solar: 0.01
		}
	},
	India: {
		co2: 2700,
		pe: 38,
		gdp: 8500,
		gdpGrowth: [0.06, 0.025],
		peGrowth: 0.028,
		price: 0.6,
		mix: {
			Coal: 0.55,
			Gas: 0.06,
			Oil: 0.25,
			Nuclear: 0.01,
			Hydro: 0.03,
			Biomass: 0.07,
			Wind: 0.02,
			Solar: 0.01
		}
	}
};

/** Deterministic noise in [-1, 1] from a string seed. */
function noise(seed: string): number {
	let h = 2166136261;
	for (let i = 0; i < seed.length; i++) h = Math.imul(h ^ seed.charCodeAt(i), 16777619);
	return ((h >>> 0) / 0xffffffff) * 2 - 1;
}

const smooth = (t: number) => t * t * (3 - 2 * t);
const clamp01 = (t: number) => Math.max(0, Math.min(1, t));

/** Energy-CO2 relative to 2020 for a scenario at year y (before regional/model spread). */
function emissionFactor(s: Scenario, y: number, region: Region): number {
	const t = y - 2020;
	const growing = region === 'India' ? 1 : region === 'China' ? 0.4 : 0;
	switch (s) {
		case 'Current Policies':
			return y <= 2050
				? 1 + t * (0.003 + growing * 0.012) - (region === 'EU27' ? t * 0.012 : 0)
				: currentPoliciesTail(region, y);
		case 'NDC':
			return Math.max(
				0.12,
				1 +
					growing * 0.15 * Math.sin((Math.min(t, 20) / 20) * Math.PI) -
					(y <= 2050 ? t * 0.017 : 0.51 + (y - 2050) * 0.009)
			);
		case 'Net Zero 2050':
			return (
				1 -
				1.06 * smooth(clamp01(t / 30)) -
				(y > 2050 ? 0.03 * smooth(clamp01((y - 2050) / 50)) : 0)
			);
		case 'Delayed Action':
			return y <= 2030
				? 1 + t * (0.004 + growing * 0.01)
				: (1.04 + growing * 0.1) * (1 - 1.05 * smooth(clamp01((y - 2030) / 40)));
	}
}

function currentPoliciesTail(region: Region, y: number) {
	const at2050 = emissionFactor('Current Policies', 2050, region);
	return at2050 * (1 - 0.004 * (y - 2050));
}

function carbonPrice(s: Scenario, y: number): number {
	const t = y - 2020;
	switch (s) {
		case 'Current Policies':
			return 8 + t * 0.35;
		case 'NDC':
			return 15 + t * 2.2 + Math.max(0, y - 2050) * 1.5;
		case 'Net Zero 2050':
			return 40 + 230 * smooth(clamp01(t / 30)) + Math.max(0, y - 2050) * 5;
		case 'Delayed Action':
			return y <= 2030
				? 8 + t * 0.4
				: 12 + 480 * smooth(clamp01((y - 2030) / 30)) + Math.max(0, y - 2060) * 3;
	}
}

const round = (v: number, d = 1) => Math.round(v * 10 ** d) / 10 ** d;

function yearsFor(model: string): number[] {
	const years: number[] = [];
	const end = model === 'IAM-D' ? 2050 : 2100;
	for (let y = 2020; y <= end; y += 5) {
		if (model === 'IAM-C' && y > 2050 && y % 10 !== 0) continue;
		years.push(y);
	}
	return years;
}

export function syntheticPoints(): IamcPoint[] {
	const points: IamcPoint[] = [];
	const push = (
		model: string,
		scenario: string,
		region: string,
		variable: string,
		unit: string,
		year: number,
		value: number
	) => points.push({ model, scenario, region, variable, unit, year, value: round(value) });

	for (const model of DEMO_MODELS) {
		for (const scenario of DEMO_SCENARIOS) {
			for (const region of DEMO_REGIONS) {
				const b = BASE[region];
				const spread = (key: string, t: number, amp = 0.08) =>
					1 + noise(`${model}|${scenario}|${region}|${key}`) * amp * (0.25 + t / 80);
				for (const year of yearsFor(model)) {
					const t = year - 2020;
					const ef = emissionFactor(scenario, year, region);

					// Energy: demand grows with efficiency pressure; fossil share follows emissions.
					const efficiency =
						scenario === 'Net Zero 2050'
							? 0.006
							: scenario === 'Delayed Action' && year > 2030
								? 0.004
								: scenario === 'NDC'
									? 0.003
									: 0;
					const total = b.pe * Math.pow(1 + b.peGrowth - efficiency, t) * spread('pe', t, 0.05);
					const fossilBase = FOSSIL.reduce((a, f) => a + b.mix[f], 0);
					const fossilShare =
						fossilBase * Math.max(0.04, Math.min(1.1, (ef + 0.05) * spread('fossil', t, 0.06)));
					const otherBase = 1 - fossilBase;
					const renewableTilt = smooth(clamp01((1 - ef) * 1.1));
					const otherWeights = Object.fromEntries(
						FUELS.filter((f) => !FOSSIL.includes(f)).map((f) => {
							const growth =
								f === 'Solar'
									? 1 + 9 * renewableTilt * spread('solar', t, 0.3)
									: f === 'Wind'
										? 1 + 6 * renewableTilt * spread('wind', t, 0.3)
										: f === 'Biomass'
											? 1 + 1.2 * renewableTilt
											: 1;
							return [f, b.mix[f] * growth];
						})
					) as Record<Fuel, number>;
					const otherSum = Object.values(otherWeights).reduce((a, v) => a + v, 0);
					const nonFossilShare = 1 - fossilShare;
					// Coal goes first in decarbonising scenarios.
					const coalCut = clamp01(1 - ef) * 0.6;
					const fossilWeights = {
						Coal: b.mix.Coal * (1 - coalCut),
						Gas: b.mix.Gas * (1 + coalCut * 0.3),
						Oil: b.mix.Oil
					};
					const fossilSum = fossilWeights.Coal + fossilWeights.Gas + fossilWeights.Oil;
					let sum = 0;
					for (const f of FUELS) {
						const share = FOSSIL.includes(f)
							? (fossilShare * fossilWeights[f as 'Coal' | 'Gas' | 'Oil']) / fossilSum
							: (nonFossilShare * otherWeights[f]) / Math.max(otherSum, otherBase);
						const v = Math.max(0, total * share);
						sum += round(v);
						push(model, scenario, region, `Primary Energy|${f}`, 'EJ/yr', year, v);
					}
					push(model, scenario, region, 'Primary Energy', 'EJ/yr', year, sum);

					// CO2: energy + industry + land use; AFOLU can go negative.
					const energy = b.co2 * 0.86 * ef * spread('co2e', t);
					const industry = b.co2 * 0.08 * Math.max(0.05, 1 - (1 - ef) * 0.8) * spread('co2i', t);
					const afolu =
						b.co2 *
						0.06 *
						(scenario === 'Current Policies' ? 1 - t / 200 : 1 - 1.6 * smooth(clamp01(t / 40))) *
						spread('co2a', t, 0.15);
					push(model, scenario, region, 'Emissions|CO2|Energy', 'Mt CO2/yr', year, energy);
					push(
						model,
						scenario,
						region,
						'Emissions|CO2|Industrial Processes',
						'Mt CO2/yr',
						year,
						industry
					);
					push(model, scenario, region, 'Emissions|CO2|AFOLU', 'Mt CO2/yr', year, afolu);
					push(
						model,
						scenario,
						region,
						'Emissions|CO2',
						'Mt CO2/yr',
						year,
						round(energy) + round(industry) + round(afolu)
					);

					// GDP: growth slows over the century; mitigation costs a little.
					const rate = b.gdpGrowth[0] + (b.gdpGrowth[1] - b.gdpGrowth[0]) * clamp01(t / 80);
					const cost = scenario === 'Current Policies' ? 0 : 0.0006 * t * (1 - ef);
					push(
						model,
						scenario,
						region,
						'GDP|PPP',
						'billion US$2010/yr',
						year,
						b.gdp * Math.pow(1 + rate, t) * (1 - cost) * spread('gdp', t, 0.03)
					);

					push(
						model,
						scenario,
						region,
						'Price|Carbon',
						'US$2010/t CO2',
						year,
						carbonPrice(scenario, year) * b.price * spread('price', t, 0.12)
					);
				}
			}
		}
	}
	return points;
}

let cached: FrameResult | undefined;

export function syntheticDataset(): FrameResult {
	cached ??= {
		frame: createFrame(syntheticPoints()),
		checks: [],
		provenance: {
			label: 'Synthetic demo data',
			detail: 'Generated in the browser for demonstration. Not model output.'
		}
	};
	return cached;
}

/**
 * The same data as the IAM PARIS results API would send it (wide over years, `modelName`,
 * zero padding past a model's horizon) — for showing the adapter's repairs.
 */
export function resultsApiSample(): Record<string, unknown>[] {
	const rows = new Map<string, Record<string, unknown>>();
	for (const p of syntheticPoints()) {
		if (p.region !== 'World' || p.scenario !== 'NDC' || !p.variable.startsWith('Emissions|CO2'))
			continue;
		const k = `${p.model}|${p.variable}`;
		let row = rows.get(k);
		if (!row) {
			row = {
				modelName: p.model,
				scenario: p.scenario,
				region: p.region,
				variable: p.variable,
				unit: p.unit,
				years: {}
			};
			rows.set(k, row);
		}
		(row.years as Record<string, number | null>)[String(p.year)] = p.value;
	}
	// IAM-D's horizon ends in 2050: the API pads the rest with zeros.
	for (const row of rows.values()) {
		if (row.modelName !== 'IAM-D') continue;
		const years = row.years as Record<string, number | null>;
		for (let y = 2055; y <= 2100; y += 5) if (!(String(y) in years)) years[String(y)] = 0;
	}
	return [...rows.values()];
}
