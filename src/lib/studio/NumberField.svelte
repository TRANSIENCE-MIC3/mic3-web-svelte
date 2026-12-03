<script lang="ts">
	/** Numeric value in an amber pill (the reference tool's value chips), typed or stepped. */
	let {
		value = $bindable(),
		label,
		step = 1,
		min,
		max,
		placeholder = '–',
		onchange
	}: {
		value?: number;
		label: string;
		step?: number;
		min?: number;
		max?: number;
		placeholder?: string;
		onchange?: (v: number | undefined) => void;
	} = $props();
</script>

<input
	class="st-number"
	type="number"
	aria-label={label}
	{step}
	{min}
	{max}
	{placeholder}
	value={value ?? ''}
	oninput={(e) => {
		const v = e.currentTarget.value;
		value = v === '' ? undefined : Number(v);
		onchange?.(value);
	}}
/>

<style>
	.st-number {
		width: 64px;
		height: 20px;
		padding: 0 8px;
		border: 0;
		border-radius: 999px;
		background: var(--st-accent);
		font-family: var(--st-mono);
		font-size: var(--st-text-sm);
		font-weight: 600;
		color: var(--st-accent-ink);
		text-align: center;
		appearance: textfield;
	}
	.st-number::-webkit-inner-spin-button,
	.st-number::-webkit-outer-spin-button {
		appearance: none;
		margin: 0;
	}
	.st-number::placeholder {
		color: rgb(26 26 26 / 55%);
	}
	.st-number:focus {
		outline: 2px solid var(--st-accent-line);
		outline-offset: 1px;
	}
</style>
