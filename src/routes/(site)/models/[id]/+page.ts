import { error } from '@sveltejs/kit';

import { findModel } from '#lib/atlas-data.js';
import type { PageLoad } from './$types';

export const load: PageLoad = ({ params }) => {
	const model = findModel(params.id);
	if (!model) error(404, 'No such model.');
	return { model };
};
