import { browserFetch, RequestError } from '#lib/api/browser.js';
import { addSubmitted, mergeRuns, type Run } from '#lib/runs.js';

/** `polling` means the stream was refused and history is being re-read instead. */
export type Connection = 'connecting' | 'live' | 'polling' | 'signed-out' | 'denied';

const RETRY_MS = 10_000;

/**
 * The signed-in user's runs, kept current by `GET /runs/events`.
 *
 * EventSource reconnects by itself when an open stream ends, which the API does on every
 * access-token expiry; each reconnect gets a fresh token (the hook rotates it) and a full
 * snapshot. It gives up on an HTTP error without exposing the status, so in that case
 * `GET /runs` is read once to learn why and to stay current until the retry.
 *
 * Call `connect()` from an `$effect` and return its cleanup.
 */
export class RunsFeed {
	runs = $state<Run[]>([]);
	connection = $state<Connection>('connecting');

	connect(): () => void {
		let source: EventSource | undefined;
		let timer: ReturnType<typeof setTimeout> | undefined;
		let stopped = false;

		const open = () => {
			const stream = new EventSource('/api/mic3/runs/events');
			source = stream;
			stream.addEventListener('runs.snapshot', (event) => {
				const { items } = JSON.parse(event.data as string) as { items: Run[] };
				this.runs = mergeRuns(this.runs, items);
				this.connection = 'live';
			});
			stream.addEventListener('run.updated', (event) => {
				this.runs = mergeRuns(this.runs, [JSON.parse(event.data as string) as Run]);
			});
			stream.addEventListener('stream.error', (event) => {
				const { code } = JSON.parse(event.data as string) as { code: string };
				// Every other code is temporary: the stream ends and EventSource reconnects.
				if (code === 'access_denied') {
					stream.close();
					this.connection = 'denied';
				}
			});
			stream.onerror = () => {
				if (stream.readyState === EventSource.CLOSED) void recover();
				else this.connection = 'connecting';
			};
		};

		const recover = async () => {
			try {
				const { items } = await browserFetch<{ items: Run[] }>('/runs');
				if (stopped) return;
				this.runs = mergeRuns(this.runs, items);
				this.connection = 'polling';
			} catch (error) {
				if (stopped) return;
				const status = error instanceof RequestError ? error.status : 0;
				if (status === 401) return void (this.connection = 'signed-out');
				if (status === 403) return void (this.connection = 'denied');
				this.connection = 'connecting';
			}
			timer = setTimeout(open, RETRY_MS);
		};

		open();
		return () => {
			stopped = true;
			clearTimeout(timer);
			source?.close();
		};
	}

	async submit(releaseId: string, parameters: Record<string, unknown>) {
		const run = await browserFetch<Run>('/runs', {
			method: 'POST',
			headers: { 'Content-Type': 'application/json' },
			body: JSON.stringify({ model_release_id: releaseId, parameters })
		});
		this.runs = addSubmitted(this.runs, run);
	}
}
