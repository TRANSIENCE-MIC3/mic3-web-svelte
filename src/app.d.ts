// See https://svelte.dev/docs/kit/types#app.d.ts
import type { PublicSession, StoredSession } from '#lib/server/session.js';

declare global {
	namespace App {
		interface Locals {
			/**
			 * Includes tokens. Server-only: never return it from a load function — use
			 * `toPublic()` (see `src/routes/+layout.server.ts`).
			 */
			session: StoredSession | null;
		}
		interface PageData {
			session: PublicSession | null;
		}
	}
}

export {};
