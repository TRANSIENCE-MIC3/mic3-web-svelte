<script lang="ts">
	import type { Snippet } from 'svelte';

	/** A label + control row (label column 76px), or stacked with `stack`. */
	let {
		label,
		stack = false,
		children
	}: { label: string; stack?: boolean; children: Snippet } = $props();
</script>

<label class="st-field" class:stack>
	<span class="label">{label}</span>
	<span class="control">{@render children()}</span>
</label>

<style>
	.st-field {
		display: grid;
		grid-template-columns: 76px minmax(0, 1fr);
		align-items: center;
		gap: 8px;
		min-height: var(--st-row);
	}
	.st-field.stack {
		grid-template-columns: 1fr;
		gap: 4px;
	}
	.label {
		font-size: var(--st-text-sm);
		color: var(--st-muted);
		white-space: nowrap;
		overflow: hidden;
		text-overflow: ellipsis;
	}
	.control {
		display: flex;
		align-items: center;
		gap: 6px;
		min-width: 0;
	}
</style>
