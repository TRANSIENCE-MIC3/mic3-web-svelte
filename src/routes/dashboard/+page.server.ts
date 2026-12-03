import { error } from '@sveltejs/kit';

import { ApiError, mic3Fetch, type Mic3User } from '#lib/server/api.js';
import type { PageServerLoad } from './$types';

/**
 * Placeholder dashboard. Its job is to prove the chain end to end:
 * Keycloak session → bearer token → mic3-api `/users/me`.
 * (`hooks.server.ts` already redirected anyone without a session.)
 */
export const load: PageServerLoad = async ({ locals }) => {
	try {
		return { profile: await mic3Fetch<Mic3User>(locals.session, '/users/me') };
	} catch (e) {
		const status = e instanceof ApiError && e.status >= 400 ? e.status : 502;
		error(status, e instanceof Error ? e.message : String(e));
	}
};
