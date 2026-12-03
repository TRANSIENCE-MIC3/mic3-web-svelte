<script lang="ts">
	import RunConsole from '#lib/components/atlas/RunConsole.svelte';
	import WorkflowWorkspace from '#lib/components/atlas/WorkflowWorkspace.svelte';
	import type { PageProps } from './$types';

	let { data }: PageProps = $props();
</script>

<svelte:head><title>Workspace · MIC3</title></svelte:head>

<!-- Signed-in users run models on mic3-api; visitors keep the illustrative replay. -->
{#if data.session}
	<RunConsole />
{:else}
	<WorkflowWorkspace />
{/if}
