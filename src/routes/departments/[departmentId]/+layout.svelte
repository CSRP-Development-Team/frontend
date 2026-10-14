<script lang="ts">
	import type { Snippet } from 'svelte';
	import { page } from '$app/state';
	import DepartmentBadge from '$lib/components/departments/DepartmentBadge.svelte';
	import { departmentHref, recordManagers } from '$lib/departments';
	import type { LayoutData } from './$types';

	let { data, children }: { data: LayoutData; children: Snippet } = $props();

	const department = $derived(data.department);

	const tabs = $derived(
		[
			{ path: '', label: 'Overview', show: true },
			{ path: 'shifts', label: 'Shifts', show: true },
			{ path: 'deployments', label: 'Deployments', show: true },
			{ path: 'live', label: 'Live', show: department.permissions.includes('live.view') },
			{ path: 'members', label: 'Members', show: true },
			{
				path: 'records',
				label: 'Records',
				show: recordManagers.some((key) => department.permissions.includes(key))
			},
			{
				path: 'settings',
				label: 'Settings',
				show: department.permissions.includes('settings.manage')
			}
		].filter((tab) => tab.show)
	);

	const current = $derived(page.route.id?.split('/')[3] ?? '');
</script>

<div class="flex flex-wrap items-center gap-4">
	<DepartmentBadge {department} size="h-14 w-14 rounded-xl text-sm" />

	<div class="min-w-0 flex-1">
		<h1 class="truncate text-3xl font-bold tracking-[-0.03em]">{department.name}</h1>
		<p class="mt-1 text-muted">
			{department.server?.name || 'No Discord server linked'}
			{#if department.team}· {department.team}{/if}
		</p>
	</div>
</div>

<nav class="mt-6 flex gap-1 overflow-x-auto border-b border-line">
	{#each tabs as tab (tab.path)}
		<a
			href={departmentHref(page.url, tab.path ? `${department.id}/${tab.path}` : department.id)}
			class="-mb-px shrink-0 border-b-2 px-4 py-2.5 text-sm font-medium transition-colors {current ===
			tab.path
				? 'border-white text-white'
				: 'border-transparent text-muted hover:text-white'}"
		>
			{tab.label}
		</a>
	{/each}
</nav>

<div class="mt-8">
	{@render children()}
</div>
