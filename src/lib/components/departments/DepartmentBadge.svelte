<script lang="ts">
	import { initials, type Department } from '$lib/departments';

	let {
		department,
		size = 'h-10 w-10 rounded-lg text-xs'
	}: {
		department: Pick<Department, 'name' | 'shortName' | 'colour' | 'server'>;
		size?: string;
	} = $props();
</script>

{#if department.server?.iconUrl}
	<img
		src={department.server.iconUrl}
		alt=""
		loading="lazy"
		decoding="async"
		class="{size} shrink-0 bg-white/5 object-cover"
	/>
{:else}
	<span
		class="{size} flex shrink-0 items-center justify-center font-bold text-white"
		style="background: {department.colour}"
	>
		{department.shortName.slice(0, 4) || initials(department.name)}
	</span>
{/if}
