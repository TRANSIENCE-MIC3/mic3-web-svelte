import { toPublic } from '#lib/server/session.js';
import type { LayoutServerLoad } from './$types';

/** Token-free view only: `locals.session` carries tokens and must stay on the server. */
export const load: LayoutServerLoad = ({ locals }) => ({ session: toPublic(locals.session) });
