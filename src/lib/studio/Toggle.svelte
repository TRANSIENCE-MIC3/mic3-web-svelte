<script lang="ts">
	/** Switch: amber track when on, grey when off. 26×14, the reference tool's proportions. */
	let {
		checked = $bindable(false),
		label,
		disabled = false,
		onchange
	}: {
		checked?: boolean;
		label: string;
		disabled?: boolean;
		onchange?: (v: boolean) => void;
	} = $props();
</script>

<button
	type="button"
	role="switch"
	class="st-toggle"
	aria-checked={checked}
	aria-label={label}
	{disabled}
	onclick={() => {
		checked = !checked;
		onchange?.(checked);
	}}
>
	<span class="knob"></span>
</button>

<style>
	.st-toggle {
		position: relative;
		flex: none;
		width: 26px;
		height: 14px;
		padding: 0;
		border: 0;
		border-radius: 999px;
		background: #4a4a4a;
		cursor: pointer;
		transition: background var(--st-fast);
	}
	.knob {
		position: absolute;
		top: 2px;
		left: 2px;
		width: 10px;
		height: 10px;
		border-radius: 50%;
		background: #bdb8b0;
		transition:
			transform var(--st-fast),
			background var(--st-fast);
	}
	.st-toggle[aria-checked='true'] {
		background: var(--st-accent);
	}
	.st-toggle[aria-checked='true'] .knob {
		transform: translateX(12px);
		background: #fff;
	}
	.st-toggle:disabled {
		opacity: 0.4;
		cursor: default;
	}
</style>
