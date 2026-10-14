<script lang="ts">
	import X from '@lucide/svelte/icons/x';
	import { onMount } from 'svelte';
	import { invalidateAll } from '$app/navigation';
	import MapPane from '$lib/components/panel/Map.svelte';
	import { stopwatch } from '$lib/departments';
	import { teamColours } from '$lib/maps';
	import type { DepartmentOnDuty, MapPlayer, PlayerTag, Positions } from '$lib/server/panel';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const department = $derived(data.department);
	const live = $derived(data.live);

	let clock = $state(Math.floor(Date.now() / 1000));
	let selected = $state<string | null>(null);

	onMount(() => {
		const tick = setInterval(() => (clock = Math.floor(Date.now() / 1000)), 1000);
		const refresh = setInterval(() => invalidateAll(), 15_000);
		return () => {
			clearInterval(tick);
			clearInterval(refresh);
		};
	});

	const members = $derived(live.players.filter((row) => row.member));
	const others = $derived(live.players.filter((row) => !row.member));
	const away = $derived(live.onDuty.filter((member) => !member.player));

	const positions = $derived<Positions>({
		players: live.players
			.filter((row) => row.placed)
			.map((row) => ({
				id: row.id,
				name: row.name,
				team: row.team,
				permission: row.permission,
				callsign: row.callsign,
				wantedStars: row.wantedStars,
				x: row.x,
				z: row.z,
				postal: row.postal,
				street: row.street,
				flagged: false,
				flagReason: ''
			})),
		total: live.players.length,
		fetchedAt: 0,
		scanning: true,
		status: live.status,
		message: live.message || 'The server is unavailable right now.'
	});

	const tags = $derived<Record<string, PlayerTag>>(
		Object.fromEntries(
			members.map((row) => [
				row.id,
				{
					departmentId: department.id,
					shortName: department.shortName || department.name,
					colour: department.colour,
					callsign: row.member?.callsign ?? '',
					rankName: row.member?.rankName ?? '',
					onDuty: !!row.member?.startedAt,
					userId: row.member?.userId ?? ''
				}
			])
		)
	);

	const focus = $derived(live.players.find((row) => row.id === selected) ?? null);

	function choose(player: MapPlayer) {
		selected = player.id;
	}

	function shiftTime(member: DepartmentOnDuty): string {
		if (member.onBreak) return 'Break';
		return stopwatch(clock - member.startedAt - member.breakSeconds);
	}
</script>

{#snippet memberLine(member: DepartmentOnDuty, gameName: string, team: string)}
	<img src={member.avatarUrl} alt="" class="h-8 w-8 shrink-0 rounded-full" />
	<div class="min-w-0 flex-1">
		<p class="flex items-center gap-2 truncate text-sm font-medium">
			{#if member.callsign}
				<span class="font-mono text-xs text-muted">{member.callsign}</span>
			{/if}
			<span class="truncate">{member.name}</span>
		</p>
		<p class="truncate text-xs text-muted">
			{[gameName, team, member.rankName].filter(Boolean).join(' · ')}
		</p>
	</div>
	{#if member.startedAt}
		<span
			class="shrink-0 font-mono text-xs tabular-nums {member.onBreak
				? 'text-yellow-400'
				: 'text-green-400'}"
		>
			{shiftTime(member)}
		</span>
	{:else}
		<span class="shrink-0 text-xs text-muted">Off duty</span>
	{/if}
{/snippet}

<svelte:head><title>Live - {department.name} - CSRP Moderation</title></svelte:head>

{#if !department.server}
	<div class="rounded-xl border border-yellow-400/25 bg-yellow-400/10 p-5 text-sm text-yellow-200">
		This department has no Discord server linked yet.
	</div>
{:else}
	<div class="grid gap-4 lg:grid-cols-[1.3fr_1fr]">
		<section class="flex flex-col overflow-hidden rounded-xl border border-line bg-surface">
			<MapPane {positions} {tags} onselect={choose} />

			{#if focus}
				<div class="flex items-center gap-3 border-t border-line px-5 py-3">
					<span
						class="h-2.5 w-2.5 shrink-0 rounded-full"
						style="background: {teamColours[focus.team] ?? '#94a3b8'}"
					></span>
					<div class="min-w-0 flex-1">
						<p class="truncate text-sm font-medium">
							{focus.member?.callsign ? `${focus.member.callsign} ` : ''}{focus.member?.name ??
								focus.name}
						</p>
						<p class="truncate text-xs text-muted">
							{[
								focus.name,
								focus.team,
								focus.postal ? `postal ${focus.postal}` : '',
								focus.street,
								focus.member ? '' : 'not a department member'
							]
								.filter(Boolean)
								.join(' · ')}
						</p>
					</div>
					<button
						type="button"
						onclick={() => (selected = null)}
						aria-label="Close"
						class="rounded-lg p-1.5 text-muted transition-colors hover:bg-white/8 hover:text-white"
					>
						<X class="h-4 w-4" />
					</button>
				</div>
			{/if}
		</section>

		<div class="flex flex-col gap-4">
			<section class="overflow-hidden rounded-xl border border-line bg-surface">
				<div class="flex items-center justify-between border-b border-line px-5 py-4">
					<h2 class="font-semibold">Members in game</h2>
					<span class="rounded-full bg-white/8 px-2.5 py-0.5 text-xs font-semibold">
						{members.length}
					</span>
				</div>
				{#if live.status !== 'ok'}
					<p class="px-5 py-8 text-center text-sm text-muted">
						{live.message || 'The server is unavailable right now.'}
					</p>
				{:else if !members.length}
					<p class="px-5 py-8 text-center text-sm text-muted">
						No department members are in game right now.
					</p>
				{:else}
					<ul class="max-h-120 divide-y divide-line overflow-y-auto">
						{#each members as row (row.id)}
							{#if row.member}
								<li>
									<button
										type="button"
										onclick={() => (selected = row.id)}
										class="flex w-full items-center gap-3 px-5 py-3 text-left transition-colors hover:bg-white/5"
									>
										{@render memberLine(row.member, row.name, row.team)}
									</button>
								</li>
							{/if}
						{/each}
					</ul>
				{/if}
			</section>

			{#if away.length}
				<section class="overflow-hidden rounded-xl border border-line bg-surface">
					<p class="border-b border-line px-5 py-3 text-sm font-semibold">
						On duty, not found in game ({away.length})
					</p>
					<ul class="divide-y divide-line">
						{#each away as member (member.userId)}
							<li class="flex items-center gap-3 px-5 py-3">
								{@render memberLine(member, '', '')}
							</li>
						{/each}
					</ul>
					<p class="border-t border-line px-5 py-2.5 text-xs text-muted">
						Members are found by their linked Roblox account, or their Discord nickname.
					</p>
				</section>
			{/if}

			{#if live.team && others.length}
				<section class="overflow-hidden rounded-xl border border-line bg-surface">
					<p class="border-b border-line px-5 py-3 text-sm font-semibold">
						On the {live.team} team, not matched to a member ({others.length})
					</p>
					<ul class="max-h-80 divide-y divide-line overflow-y-auto">
						{#each others as row (row.id)}
							<li>
								<button
									type="button"
									onclick={() => (selected = row.id)}
									class="flex w-full items-center gap-3 px-5 py-2.5 text-left text-sm transition-colors hover:bg-white/5"
								>
									<span class="min-w-0 flex-1 truncate">{row.name}</span>
									{#if row.callsign}
										<span class="shrink-0 font-mono text-xs text-muted">{row.callsign}</span>
									{/if}
								</button>
							</li>
						{/each}
					</ul>
				</section>
			{/if}
		</div>
	</div>
{/if}
