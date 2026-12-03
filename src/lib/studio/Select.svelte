<script lang="ts" generics="T extends string | number">
	/**
	 * Studio select. Marks the chosen option with `selected` itself, so the value shows
	 * correctly even when the options render after the select (dynamic option lists).
	 */
	let {
		value = $bindable(),
		options,
		label,
		onchange
	}: {
		value: T;
		options: readonly (T | { value: T; label: string })[];
		label: string;
		onchange?: (v: T) => void;
	} = $props();

	const norm = $derived(
		options.map((o) => (typeof o === 'object' ? o : { value: o, label: String(o) }))
	);
</script>

<select
	class="st-input"
	aria-label={label}
	onchange={(e) => {
		const picked = norm[e.currentTarget.selectedIndex];
		if (!picked) return;
		value = picked.value;
		onchange?.(picked.value);
	}}
>
	{#each norm as o (o.value)}
		<option value={String(o.value)} selected={o.value === value}>{o.label}</option>
	{/each}
</select>
