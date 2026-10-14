<script lang="ts">
	import Coffee from '@lucide/svelte/icons/coffee';
	import Tooltip from '$lib/components/Tooltip.svelte';
	import Filters from '$lib/components/panel/Filters.svelte';
	import { elapsed, type Panel } from '$lib/panelClient.svelte';

	let { panel, now }: { panel: Panel; now: number } = $props();

	let query = $state('');
	let choice = $state('');

	const departments = $derived(panel.snapshot.departments.departments);

	const options = $derived([
		{ value: '', label: 'All departments' },
		...departments.map((department) => ({
			value: department.id,
			label: `${department.shortName} (${department.onDuty.length})`
		}))
	]);

	const shown = $derived.by(() => {
		const term = query.trim().toLowerCase();

		return departments
			.filter((department) => !choice || department.id === choice)
			.map((department) => ({
				...department,
				onDuty: department.onDuty.filter(
					(member) =>
						!term ||
						member.name.toLowerCase().includes(term) ||
						member.callsign.toLowerCase().includes(term) ||
						(member.player?.name ?? '').toLowerCase().includes(term)
				)
			}));
	});
</script>

<Filters
	bind:query
	bind:choice
	placeholder="Search department members"
	label="Search department members on duty"
	{options}
	choiceLabel="All departments"
/>

{#if !departments.length}
	<p class="px-5 py-12 text-center text-sm text-muted">This server has no departments set up.</p>
{:else}
	{#each shown as department (department.id)}
		<div
			class="flex items-center gap-2 border-b border-line bg-white/2 px-5 py-2 text-xs font-semibold"
		>
			<span class="h-2.5 w-2.5 shrink-0 rounded-full" style="background: {department.colour}"
			></span>
			<span class="truncate">{department.name}</span>
			<span class="ml-auto shrink-0 text-muted">
				{department.onDuty.length} on duty · {department.inGame} in game
			</span>
		</div>

		<ul class="divide-y divide-line">
			{#each department.onDuty as member (member.userId)}
				<li class="flex items-center gap-3 px-5 py-3">
					<Tooltip text={member.onBreak ? 'On break' : 'On duty'}>
						<span
							class="h-2 w-2 shrink-0 rounded-full {member.onBreak
								? 'bg-yellow-400'
								: 'animate-pulse bg-green-400'}"
						></span>
					</Tooltip>

					<div class="min-w-0 flex-1">
						<p class="flex items-center gap-2 truncate text-sm font-medium">
							{#if member.callsign}
								<span class="font-mono text-xs text-muted">{member.callsign}</span>
							{/if}
							<span class="truncate">{member.name}</span>
						</p>
						<p
							class="mt-0.5 truncate text-xs {member.player ? 'text-muted' : 'text-yellow-300/80'}"
						>
							{member.player ? `${member.player.name} · ${member.player.team}` : 'Not in game'}
						</p>
					</div>

					<div class="shrink-0 text-right">
						<p class="text-sm text-muted tabular-nums">
							{elapsed(now / 1000 - member.startedAt - member.breakSeconds)}
						</p>
						{#if member.typeName}
							<p class="mt-0.5 truncate text-xs text-muted">{member.typeName}</p>
						{/if}
					</div>

					{#if member.onBreak}
						<Coffee class="h-4 w-4 shrink-0 text-yellow-400" />
					{/if}
				</li>
			{:else}
				<li class="px-5 py-4 text-center text-xs text-muted">
					{query ? 'Nobody matches.' : 'Nobody is on duty.'}
				</li>
			{/each}
		</ul>
	{/each}
{/if}
