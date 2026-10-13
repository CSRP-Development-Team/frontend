<script lang="ts">
	import Settings2 from '@lucide/svelte/icons/settings-2';
	import { page } from '$app/state';
	import { departmentHref, initials } from '$lib/departments';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const department = $derived(data.department);
	const canManage = $derived(department.permissions.includes('settings.manage'));
</script>

<svelte:head><title>{department.name} - CSRP Moderation</title></svelte:head>

<div class="flex flex-wrap items-start gap-4">
	<span
		class="flex h-14 w-14 shrink-0 items-center justify-center rounded-xl text-sm font-bold text-white"
		style="background: {department.colour}"
	>
		{department.shortName.slice(0, 4) || initials(department.name)}
	</span>

	<div class="min-w-0 flex-1">
		<h1 class="text-3xl font-bold tracking-[-0.03em]">{department.name}</h1>
		<p class="mt-1 text-muted">
			{department.server?.name || 'No Discord server linked'}
			{#if department.team}· {department.team}{/if}
		</p>
	</div>

	{#if canManage}
		<a
			href={departmentHref(page.url, `${department.id}/settings`)}
			class="flex items-center gap-2 rounded-lg border border-line px-4 py-2 text-sm font-semibold transition-colors hover:bg-white/5"
		>
			<Settings2 class="h-4 w-4" />
			Settings
		</a>
	{/if}
</div>

<div class="mt-8 grid gap-3 sm:grid-cols-3">
	<div class="rounded-xl border border-line bg-surface p-5">
		<p class="text-sm text-muted">Members</p>
		<p class="mt-1 text-2xl font-semibold">{department.server?.members.toLocaleString() ?? '0'}</p>
	</div>
	<div class="rounded-xl border border-line bg-surface p-5">
		<p class="text-sm text-muted">Ranks</p>
		<p class="mt-1 text-2xl font-semibold">{department.ranks.length}</p>
	</div>
	<div class="rounded-xl border border-line bg-surface p-5">
		<p class="text-sm text-muted">Access roles</p>
		<p class="mt-1 text-2xl font-semibold">{department.accessRoles.length}</p>
	</div>
</div>

{#if !department.server}
	<div
		class="mt-6 rounded-xl border border-yellow-400/25 bg-yellow-400/10 p-5 text-sm text-yellow-200"
	>
		This department has no Discord server linked. Management of the main server can link one from
		the Departments page of their dashboard.
	</div>
{:else if canManage && !department.ranks.length}
	<div class="mt-6 rounded-xl border border-line bg-surface p-5 text-sm text-muted">
		Set up the department's ranks and who can manage it in
		<a
			href={departmentHref(page.url, `${department.id}/settings`)}
			class="text-white underline underline-offset-2">Settings</a
		>.
	</div>
{/if}

{#if department.ranks.length}
	<div class="mt-6 overflow-hidden rounded-xl border border-line bg-surface">
		<p class="border-b border-line px-5 py-3 text-sm font-semibold">Ranks</p>
		<ol class="divide-y divide-line">
			{#each department.ranks as rank, index (rank.id)}
				<li class="flex items-center gap-3 px-5 py-3 text-sm">
					<span class="w-6 text-muted">{index + 1}</span>
					<span class="font-medium">{rank.name}</span>
				</li>
			{/each}
		</ol>
	</div>
{/if}
