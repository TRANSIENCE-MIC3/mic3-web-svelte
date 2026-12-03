/**
 * Content for the Transition Atlas experience.
 *
 * Model roles follow the MIC3 brief (D7.3, pp. 8–10). Scenario series are hand-authored,
 * illustrative fixtures: they are labelled as such wherever they are shown or exported,
 * and must never be presented as model output.
 */

export type ModelId = 'open-gem' | 'open-prom' | 'product-service' | 'mfa' | 'industrial' | 'lca';
export type ComponentKind = 'Model' | 'Database';
export type Availability = 'Replay available' | 'Documentation only';

export type AtlasModel = {
	id: ModelId;
	number: string;
	name: string;
	components: readonly string[];
	perspective: string;
	kind: ComponentKind;
	availability: Availability;
	role: string;
	description: string;
	detail: string;
	question: string;
	inputs: readonly string[];
	outputs: readonly string[];
};

export const models: readonly AtlasModel[] = [
	{
		id: 'open-gem',
		number: '01',
		name: 'OPEN-GEM',
		components: ['OPEN-GEM'],
		perspective: 'Socioeconomic',
		kind: 'Model',
		availability: 'Replay available',
		role: 'Economic drivers',
		description: 'The economic context behind industrial change.',
		detail:
			'Explore production, consumption, trade and employment. OPEN-GEM provides socioeconomic drivers for the wider modelling framework.',
		question: 'How do production, consumption and trade respond to a transition?',
		inputs: ['Economic assumptions', 'Sectoral activity', 'Energy prices'],
		outputs: ['Production by sector', 'Household consumption', 'GDP']
	},
	{
		id: 'open-prom',
		number: '02',
		name: 'OPEN-PROM',
		components: ['OPEN-PROM'],
		perspective: 'Energy system',
		kind: 'Model',
		availability: 'Replay available',
		role: 'Energy pathways',
		description: 'How energy systems evolve through a transition.',
		detail:
			'Represent energy demand, supply, technology deployment, prices and emissions across sectors of the economy.',
		question: 'How do energy demand, supply and prices evolve?',
		inputs: ['Socioeconomic drivers', 'Technology assumptions'],
		outputs: ['Energy mix', 'Energy prices', 'Demand and emissions']
	},
	{
		id: 'product-service',
		number: '03',
		name: 'Product & Service DB',
		components: ['Product and Service Database'],
		perspective: 'Product / end-use',
		kind: 'Database',
		availability: 'Documentation only',
		role: 'Service → product data',
		description: 'From service demand to physical products.',
		detail:
			'A database linking service demand to product requirements and material compositions. It is a data component, not an executable model.',
		question: 'Which products and materials does a given service demand imply?',
		inputs: ['Service demand', 'Consumption assumptions'],
		outputs: ['Product requirements', 'Material composition']
	},
	{
		id: 'mfa',
		number: '04',
		name: 'EU-MFA / REMIND-MFA',
		components: ['EU-MFA', 'REMIND-MFA'],
		perspective: 'Material',
		kind: 'Model',
		availability: 'Documentation only',
		role: 'Material stocks & flows',
		description: 'Follow materials through the economy.',
		detail:
			'Examine material stocks, flows, recycling streams and resource requirements across European and global scales.',
		question: 'How do material stocks, flows and recycling change over time?',
		inputs: ['Product demand', 'Material assumptions'],
		outputs: ['Stocks and flows', 'Resource requirements']
	},
	{
		id: 'industrial',
		number: '05',
		name: 'FORECAST-Sites / ITOM',
		components: ['FORECAST-Sites', 'ITOM'],
		perspective: 'Industrial',
		kind: 'Model',
		availability: 'Documentation only',
		role: 'Industrial technology',
		description: 'A closer look at industrial transformation.',
		detail:
			'Represent industrial production processes, technology pathways, investment, energy use and emissions at a detailed sectoral level.',
		question: 'Which industrial technologies are deployed, where, and at what cost?',
		inputs: ['Production pathways', 'Energy prices', 'Material demand'],
		outputs: ['Technology pathways', 'Energy use', 'Investment']
	},
	{
		id: 'lca',
		number: '06',
		name: 'LCA-TRANSIENCE',
		components: ['LCA-TRANSIENCE'],
		perspective: 'Environmental',
		kind: 'Model',
		availability: 'Documentation only',
		role: 'Lifecycle impacts',
		description: 'Understand impacts across the lifecycle.',
		detail:
			'Assess environmental implications of production, material use, energy transformation and infrastructure across multiple impact categories.',
		question: 'What are the lifecycle environmental impacts of a pathway?',
		inputs: ['Production pathways', 'Material flows', 'Energy pathways'],
		outputs: ['Lifecycle environmental impacts']
	}
];

export function findModel(id: string | null | undefined) {
	return models.find((m) => m.id === id);
}

/**
 * Relationships between perspectives. Only the OPEN-GEM / OPEN-PROM exchange is described
 * in detail in the brief; every other edge is conceptual and must be labelled that way.
 */
export type Relationship = {
	id: string;
	from: ModelId;
	to: ModelId;
	variable: string;
	basis: 'Described in the MIC3 brief' | 'Conceptual relationship';
};

export const relationships: readonly Relationship[] = [
	{
		id: 'gem-prom',
		from: 'open-gem',
		to: 'open-prom',
		variable: 'Socioeconomic drivers',
		basis: 'Described in the MIC3 brief'
	},
	{
		id: 'prom-gem',
		from: 'open-prom',
		to: 'open-gem',
		variable: 'Energy prices',
		basis: 'Described in the MIC3 brief'
	},
	{
		id: 'gem-psd',
		from: 'open-gem',
		to: 'product-service',
		variable: 'Service demand',
		basis: 'Conceptual relationship'
	},
	{
		id: 'psd-mfa',
		from: 'product-service',
		to: 'mfa',
		variable: 'Product requirements',
		basis: 'Conceptual relationship'
	},
	{
		id: 'prom-ind',
		from: 'open-prom',
		to: 'industrial',
		variable: 'Energy prices',
		basis: 'Conceptual relationship'
	},
	{
		id: 'mfa-ind',
		from: 'mfa',
		to: 'industrial',
		variable: 'Material demand',
		basis: 'Conceptual relationship'
	},
	{
		id: 'ind-lca',
		from: 'industrial',
		to: 'lca',
		variable: 'Production pathways',
		basis: 'Conceptual relationship'
	},
	{
		id: 'mfa-lca',
		from: 'mfa',
		to: 'lca',
		variable: 'Material flows',
		basis: 'Conceptual relationship'
	}
];

export function relationshipsFor(id: ModelId) {
	return relationships.filter((r) => r.from === id || r.to === id);
}

/** Variable mappings a workflow checks before it can be replayed. */
export type Mapping = {
	id: string;
	from: string;
	to: string;
	variable: string;
	unit: string;
	prepared: boolean;
};

const sharedMappings: Mapping[] = [
	{
		id: 'activity',
		from: 'OPEN-GEM',
		to: 'OPEN-PROM',
		variable: 'Production by sector',
		unit: 'Index 2020=100',
		prepared: true
	},
	{
		id: 'gdp',
		from: 'OPEN-GEM',
		to: 'OPEN-PROM',
		variable: 'GDP',
		unit: 'Index 2020=100',
		prepared: true
	},
	{
		id: 'price-electricity',
		from: 'OPEN-PROM',
		to: 'OPEN-GEM',
		variable: 'Energy price · Electricity',
		unit: 'Index 2020=100',
		prepared: true
	},
	{
		id: 'price-gas',
		from: 'OPEN-PROM',
		to: 'OPEN-GEM',
		variable: 'Energy price · Natural gas',
		unit: 'Index 2020=100',
		prepared: true
	}
];

export const cases = {
	circularity: {
		name: 'Circularity transition',
		short: 'Circularity',
		question: 'What changes when material demand becomes more circular?',
		description: 'Explore an illustrative shift in material demand and industrial emissions.',
		mappings: sharedMappings,
		emissions: [100, 94, 85, 77, 68, 61, 54],
		energy: [100, 98, 93, 88, 83, 78, 74]
	},
	efficiency: {
		name: 'Energy efficiency',
		short: 'Efficiency',
		question: 'How far can efficiency move industrial energy demand?',
		description: 'Compare an illustrative efficiency pathway against a shared baseline.',
		// Deliberately incomplete: rehearses the validation failure and its recovery.
		mappings: [
			...sharedMappings,
			{
				id: 'price-hydrogen',
				from: 'OPEN-PROM',
				to: 'OPEN-GEM',
				variable: 'Energy price · Hydrogen',
				unit: 'Index 2020=100',
				prepared: false
			}
		],
		emissions: [100, 96, 90, 84, 77, 71, 65],
		energy: [100, 94, 87, 80, 74, 69, 64]
	}
} as const;

export type CaseId = keyof typeof cases;
export type Metric = 'emissions' | 'energy';

export const caseIds = Object.keys(cases) as CaseId[];
export const metricLabels: Record<Metric, string> = {
	emissions: 'Industrial emissions',
	energy: 'Energy demand'
};
export const years = [2020, 2025, 2030, 2035, 2040, 2045, 2050];
export const baseline = {
	emissions: [100, 99, 96, 93, 90, 86, 82],
	energy: [100, 102, 104, 105, 106, 107, 108]
};

export const FIXTURE_VERSION = '0.1';
export const DATA_STATUS = 'Illustrative - not model output';
export const REGION = 'EU illustration';
export const UNIT = 'Index 2020=100';

export function validCase(value: string | null | undefined): CaseId {
	return value === 'efficiency' ? 'efficiency' : 'circularity';
}

export function validMetric(value: string | null | undefined): Metric {
	return value === 'energy' ? 'energy' : 'emissions';
}

export function resultRows(caseId: CaseId, metric: Metric) {
	return years.map((year, i) => ({
		year,
		baseline: baseline[metric][i],
		selected: cases[caseId][metric][i],
		difference: (cases[caseId][metric][i] / baseline[metric][i] - 1) * 100
	}));
}

export function resultCsv(caseId: CaseId, metric: Metric) {
	return [
		'data_status,fixture_version,region,unit,metric,scenario,year,baseline,selected,difference_percent',
		...resultRows(caseId, metric).map((r) =>
			[
				DATA_STATUS,
				FIXTURE_VERSION,
				REGION,
				UNIT,
				metric,
				cases[caseId].short,
				r.year,
				r.baseline,
				r.selected,
				r.difference.toFixed(2)
			].join(',')
		)
	].join('\r\n');
}

/** Provenance manifest that travels with every export. */
export function resultManifest(caseId: CaseId, metric: Metric, createdAt: string) {
	return {
		data_status: DATA_STATUS,
		fixture_version: FIXTURE_VERSION,
		scientific_model_run: null,
		models_represented: ['OPEN-GEM', 'OPEN-PROM'],
		model_versions: 'Not supplied',
		scenario: { id: caseId, name: cases[caseId].name, reference: 'Shared baseline' },
		metric: { id: metric, label: metricLabels[metric], unit: UNIT },
		region: REGION,
		horizon: { start: years[0], end: years[years.length - 1], step_years: 5 },
		transformations: ['difference_percent = (selected / baseline - 1) * 100'],
		mappings: cases[caseId].mappings.map(({ from, to, variable }) => ({ from, to, variable })),
		uncertainty: 'Not supplied',
		created_at: createdAt
	};
}
