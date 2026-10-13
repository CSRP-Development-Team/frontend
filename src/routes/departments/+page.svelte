<script lang="ts">
	import Building2 from '@lucide/svelte/icons/building-2';
	import { page } from '$app/state';
	import { departmentHref, initials } from '$lib/departments';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head><title>Departments - CSRP Moderation</title></svelte:head>

<h1 class="text-3xl font-bold tracking-[-0.03em]">Your departments</h1>
<p class="mt-2 text-muted">Departments you are a part of, through your roles in their servers.</p>

{#if !data.mine.length}
	<div class="mt-8 rounded-xl border border-line bg-surface px-6 py-12 text-center">
		<div
			class="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-white/5"
		>
			<Building2 class="h-5 w-5 text-muted" />
		</div>
		<p class="mt-4 font-medium">No departments</p>
		<p class="mx-auto mt-1 max-w-96 text-sm text-muted">
			You do not have access to any department yet. Ask your department's management to give one of
			your roles access.
		</p>
	</div>
{:else}
	<ul class="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
		{#each data.mine as entry (entry.id)}
			<li>
				<a
					href={departmentHref(page.url, entry.id)}
					class="flex items-center gap-4 rounded-xl border border-line bg-surface p-4 transition-colors hover:bg-white/5"
				>
					<span
						class="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white"
						style="background: {entry.colour}"
					>
						{entry.shortName.slice(0, 4) || initials(entry.name)}
					</span>
					<span class="min-w-0">
						<span class="block truncate font-medium">{entry.name}</span>
						<span class="block truncate text-sm text-muted">
							{entry.server?.name || 'No server linked'}
						</span>
					</span>
				</a>
			</li>
		{/each}
	</ul>
{/if}
