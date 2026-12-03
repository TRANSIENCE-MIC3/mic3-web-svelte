import { json } from '@sveltejs/kit';

/** Public, and independent of authentication and API availability. */
export const GET = () => json({ status: 'healthy' });
