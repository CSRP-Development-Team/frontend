<script lang="ts">
	import Star from '@lucide/svelte/icons/star';
	import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
	import X from '@lucide/svelte/icons/x';
	import { fade } from 'svelte/transition';
	import { teamColours } from '$lib/maps';
	import type { Panel } from '$lib/panelClient.svelte';
	import type { MapPlayer, RobloxProfile } from '$lib/server/panel';

	let {
		panel,
		player,
		x,
		y,
		close
	}: {
		panel: Panel;
		player: MapPlayer;
		x: number;
		y: number;
		close: () => void;
	} = $props();

	const tag = $derived(panel.snapshot.departments.players[player.id]);

	let profile = $state<RobloxProfile | null>(null);
	let loading = $state(true);

	const width = 300;

	let height = $state(430);

	const style = $derived(
		[
			`left: ${Math.max(8, Math.min(x, window.innerWidth - width - 8))}px`,
			`top: ${Math.max(8, Math.min(y, window.innerHeight - height - 8))}px`,
			`width: ${width}px`
		].join('; ')
	);

	$effect(() => {
		const id = player.id;
		let running = true;

		loading = true;
		profile = null;

		fetch(`${panel.base}?feed=profile&id=${encodeURIComponent(id)}`)
			.then((response) => (response.ok ? response.json() : null))
			.then((value: RobloxProfile | null) => running && (profile = value))
			.catch(() => running && (profile = null))
			.finally(() => running && (loading = false));

		return () => {
			running = false;
		};
	});

	const groups = $derived([
		{ label: 'Movement', commands: ['teleport', 'bring'] },
		{ label: 'State', commands: ['heal', 'respawn', 'refresh', 'kill'] },
		{ label: 'Enforcement', commands: ['wanted', 'unwanted', 'jail', 'unjail'] },
		{ label: 'Removal', commands: panel.canBan ? ['kick', 'ban'] : ['kick'] }
	]);

	const labels: Record<string, string> = {
		teleport: 'Go to',
		bring: 'Bring',
		heal: 'Heal',
		respawn: 'Respawn',
		refresh: 'Refresh',
		kill: 'Kill',
		wanted: 'Wanted',
		unwanted: 'Unwanted',
		jail: 'Jail',
		unjail: 'Unjail',
		kick: 'Kick',
		ban: 'Ban'
	};

	const danger = new Set(['kill', 'kick', 'ban']);

	const staff = $derived(player.permission !== 'Normal');

	function run(command: string) {
		panel.act(`${command}:${player.id}`, {
			action: 'player',
			command,
			username: player.name,
			playerId: player.id
		});
	}
</script>

<svelte:window onkeydown={(event) => event.key === 'Escape' && close()} onresize={close} />

<button
	type="button"
	tabindex="-1"
	aria-label="Close player details"
	onclick={close}
	oncontextmenu={(event) => {
		event.preventDefault();
		close();
	}}
	class="fixed inset-0 z-50 cursor-default"
></button>

<div
	{style}
	transition:fade={{ duration: 90 }}
	bind:clientHeight={height}
	class="fixed z-50 flex max-h-[calc(100dvh-1rem)] flex-col overflow-hidden rounded-xl border border-line bg-surface shadow-2xl shadow-black/50"
>
	<div class="flex shrink-0 items-start gap-3 border-b border-line p-4">
		{#if profile?.avatarUrl}
			<img
				src={profile.avatarUrl}
				alt=""
				class="h-12 w-12 shrink-0 rounded-lg bg-white/5 ring-1 ring-white/10"
			/>
		{:else}
			<div class="h-12 w-12 shrink-0 rounded-lg bg-white/5 ring-1 ring-white/10"></div>
		{/if}

		<div class="min-w-0 flex-1">
			<p class="truncate text-sm font-semibold">{profile?.displayName || player.name}</p>
			<p class="truncate text-xs text-muted">@{profile?.username || player.name}</p>

			<div class="mt-1.5 flex flex-wrap items-center gap-1.5">
				<span
					style="background-color: {teamColours[player.team] ?? '#94a3b8'}20; color: {teamColours[
						player.team
					] ?? '#94a3b8'}"
					class="rounded-md px-1.5 py-0.5 text-[11px] font-semibold"
				>
					{player.team}
				</span>

				{#if player.callsign}
					<span class="rounded-md bg-white/5 px-1.5 py-0.5 text-[11px] text-muted">
						{player.callsign}
					</span>
				{/if}

				{#if tag}
					<span
						style="background-color: {tag.colour}20; color: {tag.colour}"
						class="rounded-md px-1.5 py-0.5 text-[11px] font-semibold"
						title={[tag.rankName, tag.onDuty ? 'On a department shift' : 'Off duty']
							.filter(Boolean)
							.join(' · ')}
					>
						{tag.shortName}{tag.callsign ? ` ${tag.callsign}` : ''}
					</span>
				{/if}

				{#if staff}
					<span
						class="rounded-md bg-sky-400/10 px-1.5 py-0.5 text-[11px] font-semibold text-sky-300"
					>
						{player.permission.replace('Server ', '')}
					</span>
				{/if}
			</div>
		</div>

		<button
			type="button"
			onclick={close}
			aria-label="Close"
			class="-mt-1 -mr-1 shrink-0 rounded-lg p-1.5 text-muted transition-colors hover:bg-white/8 hover:text-white"
		>
			<X class="h-4 w-4" />
		</button>
	</div>

	{#if player.flagged}
		<p
			class="flex shrink-0 items-start gap-2 border-b border-line bg-yellow-400/5 px-4 py-2.5 text-xs"
		>
			<TriangleAlert class="mt-0.5 h-3.5 w-3.5 shrink-0 text-yellow-300" />
			<span class="text-yellow-200/90">{player.flagReason}</span>
		</p>
	{/if}

	<dl class="grid shrink-0 grid-cols-2 gap-px border-b border-line bg-line">
		<div class="bg-surface px-4 py-2.5">
			<dt class="text-[11px] text-muted">Wanted</dt>
			<dd class="mt-0.5 flex items-center gap-0.5">
				{#if player.wantedStars > 0}
					{#each { length: Math.min(5, player.wantedStars) }, index (index)}
						<Star class="h-3.5 w-3.5 fill-red-400 text-red-400" />
					{/each}
				{:else}
					<span class="text-sm text-muted">Clean</span>
				{/if}
			</dd>
		</div>

		<div class="bg-surface px-4 py-2.5">
			<dt class="text-[11px] text-muted">Postal</dt>
			<dd class="mt-0.5 truncate text-sm font-semibold">{player.postal || 'Unknown'}</dd>
		</div>

		<div class="col-span-2 bg-surface px-4 py-2.5">
			<dt class="text-[11px] text-muted">Street</dt>
			<dd class="mt-0.5 truncate text-sm">{player.street || 'Unknown'}</dd>
		</div>
	</dl>

	<div class="grid shrink-0 grid-cols-3 gap-px border-b border-line bg-line">
		{#each [{ label: 'Friends', value: profile?.friends }, { label: 'Followers', value: profile?.followers }, { label: 'Roblox ID', value: player.id }] as tile (tile.label)}
			<div class="bg-surface px-3 py-2.5 text-center">
				<p class="text-[11px] text-muted">{tile.label}</p>
				<p class="mt-0.5 truncate text-xs font-semibold tabular-nums">
					{#if loading && tile.value === undefined}
						-
					{:else}
						{tile.value ?? '-'}
					{/if}
				</p>
			</div>
		{/each}
	</div>

	<div class="min-h-0 flex-1 overflow-y-auto p-3">
		{#each groups as group (group.label)}
			<p class="mt-3 text-[11px] text-muted first:mt-0">{group.label}</p>
			<div class="mt-1.5 flex flex-wrap gap-1.5">
				{#each group.commands as command (command)}
					<button
						type="button"
						disabled={!!panel.pending}
						onclick={() => run(command)}
						class="rounded-lg border px-2.5 py-1.5 text-xs font-semibold transition-colors disabled:opacity-50 {danger.has(
							command
						)
							? 'border-red-400/30 bg-red-400/10 text-red-300 hover:bg-red-400/20'
							: 'border-line bg-white/5 hover:bg-white/10'}"
					>
						{labels[command]}
					</button>
				{/each}
			</div>
		{/each}
	</div>
</div>
