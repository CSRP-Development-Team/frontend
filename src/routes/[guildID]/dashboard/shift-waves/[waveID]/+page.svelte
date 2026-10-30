<script lang="ts">
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import Trophy from '@lucide/svelte/icons/trophy';
	import Card from '$lib/components/settings/Card.svelte';
	import Pager from '$lib/components/Pager.svelte';
	import Select from '$lib/components/settings/Select.svelte';
	import { defaultAvatar, duration, exactTime, pageSlice } from '$lib/staff';
	import type { ResolvedPathname } from '$app/types';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const wave = $derived(data.wave);
	const open = $derived(wave.status === 'open');

	const back = $derived(`/${data.guild.id}/dashboard/shift-waves` as ResolvedPathname);

	const perPage = 15;
	let page = $state(1);

	let kind = $state('');

	const types = $derived(Object.keys(wave.byType));
	const typeOptions = $derived([
		{ value: '', label: 'Every shift type' },
		...types.map((name) => ({ value: name, label: name }))
	]);

	const filtered = $derived(!!kind && kind in wave.byType);
	const rankings = $derived(filtered ? wave.byType[kind] : wave.rankings);

	const shown = $derived(pageSlice(rankings, page, perPage));

	const met = $derived(wave.rankings.filter((entry) => entry.metQuota).length);

	$effect(() => {
		void kind;
		page = 1;
	});

	function medal(rank: number): string {
		return rank === 1 ? 'text-yellow-400' : rank === 2 ? 'text-zinc-300' : 'text-amber-700';
	}
</script>

<svelte:head><title>Wave #{wave.number} - CSRP Moderation</title></svelte:head>

<a
	href={back}
	class="flex w-fit items-center gap-2 text-sm text-muted transition-colors hover:text-white"
>
	<ArrowLeft class="h-4 w-4" />
	Shift Waves
</a>

<div class="mt-6 flex flex-wrap items-start justify-between gap-4">
	<div>
		<h1 class="text-3xl font-bold tracking-[-0.03em]">Wave #{wave.number}</h1>
		<p class="mt-2 text-muted">{exactTime(wave.startAt)} to {exactTime(wave.endAt)}</p>
	</div>

	{#if open}
		<span
			class="rounded-full border border-line bg-white/5 px-3 py-1 text-sm font-medium text-muted"
		>
			Still running
		</span>
	{/if}
</div>

<div class="mt-8 flex flex-col gap-6">
	<div
		class="grid grid-cols-2 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-4"
	>
		<div class="bg-surface px-6 py-4">
			<p class="text-sm text-muted">Staff</p>
			<p class="mt-1 text-2xl font-semibold">{wave.staffCount}</p>
		</div>
		<div class="bg-surface px-6 py-4">
			<p class="text-sm text-muted">Shifts</p>
			<p class="mt-1 text-2xl font-semibold">{wave.totalShifts}</p>
		</div>
		<div class="bg-surface px-6 py-4">
			<p class="text-sm text-muted">Time logged</p>
			<p class="mt-1 text-2xl font-semibold">{duration(wave.totalSeconds)}</p>
		</div>
		<div class="bg-surface px-6 py-4">
			<p class="text-sm text-muted">Met quota</p>
			<p class="mt-1 text-2xl font-semibold">{met} of {wave.rankings.length}</p>
		</div>
	</div>

	<Card
		title="Rankings"
		description={filtered
			? `Time logged on ${kind} shifts only. Quotas count every shift type, so they are left out here.`
			: open
				? 'Live totals for the wave that is running. These are final once it closes.'
				: 'Final totals for this wave, best first.'}
	>
		{#snippet action()}
			{#if types.length > 1}
				<div class="w-full sm:w-56">
					<Select options={typeOptions} bind:value={kind} placeholder="Every shift type" />
				</div>
			{/if}
		{/snippet}

		{#if rankings.length}
			<div class="overflow-x-auto border-t border-line">
				<table class="w-full min-w-3xl text-left text-sm">
					<thead class="text-muted">
						<tr class="border-b border-line">
							<th class="py-3 pr-4 pl-6 font-medium">#</th>
							<th class="py-3 pr-4 font-medium">Member</th>
							<th class="py-3 pr-4 font-medium">Time</th>
							<th class="py-3 pr-4 font-medium">Shifts</th>
							<th class="py-3 pr-4 font-medium">Average</th>
							<th class="py-3 pr-4 font-medium">Moderations</th>
							{#if !filtered}
								<th class="py-3 pr-6 font-medium">Quota</th>
							{/if}
						</tr>
					</thead>

					<tbody class="divide-y divide-line">
						{#each shown as entry (entry.userId)}
							<tr>
								<td class="py-3 pr-4 pl-6">
									{#if entry.rank <= 3}
										<Trophy class="h-4 w-4 {medal(entry.rank)}" />
									{:else}
										<span class="text-muted">{entry.rank}</span>
									{/if}
								</td>

								<td class="py-3 pr-4">
									<div class="flex items-center gap-2.5">
										<img
											src={entry.avatarUrl || defaultAvatar(entry.userId)}
											alt=""
											class="h-7 w-7 rounded-full"
											loading="lazy"
										/>
										<div class="min-w-0">
											<p class="truncate font-medium">{entry.nickname || entry.username}</p>
											{#if entry.nickname}
												<p class="truncate text-xs text-muted">{entry.username}</p>
											{/if}
										</div>
									</div>
								</td>

								<td class="py-3 pr-4 font-medium">{duration(entry.seconds)}</td>
								<td class="py-3 pr-4 text-muted">{entry.shifts}</td>
								<td class="py-3 pr-4 text-muted">{duration(entry.average)}</td>
								<td class="py-3 pr-4 text-muted">{entry.moderations}</td>

								{#if !filtered}
									<td class="py-3 pr-6">
										{#if !entry.quota}
											<span class="text-muted">None set</span>
										{:else if entry.metQuota}
											<span class="text-green-400">Met {duration(entry.quota)}</span>
										{:else}
											<span class="text-yellow-400">
												{duration(entry.quota - entry.seconds)} short
											</span>
										{/if}
									</td>
								{/if}
							</tr>
						{/each}
					</tbody>
				</table>
			</div>

			<Pager bind:page total={rankings.length} {perPage} />
		{:else}
			<p class="border-t border-line px-6 py-8 text-center text-sm text-muted">
				{filtered
					? `Nobody logged a ${kind} shift in this wave.`
					: 'Nobody logged a shift in this wave.'}
			</p>
		{/if}
	</Card>
</div>
