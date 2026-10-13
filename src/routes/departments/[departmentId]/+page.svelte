<script lang="ts">
	import Coffee from '@lucide/svelte/icons/coffee';
	import Play from '@lucide/svelte/icons/play';
	import Square from '@lucide/svelte/icons/square';
	import { onMount } from 'svelte';
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import Select from '$lib/components/settings/Select.svelte';
	import { departmentHref, stopwatch } from '$lib/departments';
	import { duration } from '$lib/staff';
	import { toast } from '$lib/toast.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const department = $derived(data.department);
	const me = $derived(data.me);
	const canManage = $derived(department.permissions.includes('settings.manage'));

	let clock = $state(Math.floor(Date.now() / 1000));
	let running = $state('');
	let typeId = $state('');

	onMount(() => {
		const tick = setInterval(() => (clock = Math.floor(Date.now() / 1000)), 1000);
		const refresh = setInterval(() => invalidateAll(), 30_000);
		return () => {
			clearInterval(tick);
			clearInterval(refresh);
		};
	});

	function live(shift: { started_at: number; break_seconds: number; on_break: boolean }): number {
		if (shift.on_break) return Math.max(0, data.me.active?.seconds ?? 0);
		return Math.max(0, clock - shift.started_at - shift.break_seconds);
	}

	const weekSeconds = $derived(
		me.active && !me.active.on_break
			? me.week_seconds + Math.max(0, live(me.active) - me.active.seconds)
			: me.week_seconds
	);

	const typeOptions = $derived(me.types.map((entry) => ({ value: entry.id, label: entry.name })));

	function control(action: string, done: string) {
		running = action;

		return async ({ result }: { result: { type: string; data?: Record<string, unknown> } }) => {
			running = '';

			if (result.type === 'failure') {
				toast(String(result.data?.message ?? 'That did not work.'), 'error');
				return;
			}

			await invalidateAll();
			toast(done, 'success');
		};
	}
</script>

<svelte:head><title>{department.name} - CSRP Moderation</title></svelte:head>

{#if !department.server}
	<div class="rounded-xl border border-yellow-400/25 bg-yellow-400/10 p-5 text-sm text-yellow-200">
		This department has no Discord server linked. Management of the main server can link one from
		the Departments page of their dashboard.
	</div>
{:else}
	<div class="grid gap-4 lg:grid-cols-[1fr_1.4fr]">
		<section class="rounded-xl border border-line bg-surface p-6">
			<div class="flex items-center justify-between gap-3">
				<h2 class="font-semibold">Your duty</h2>
				{#if me.callsign}
					<span class="rounded-md border border-line bg-white/5 px-2 py-0.5 font-mono text-xs">
						{me.callsign}
					</span>
				{/if}
			</div>

			{#if me.active}
				<p class="mt-4 text-sm {me.active.on_break ? 'text-yellow-400' : 'text-green-400'}">
					{me.active.on_break ? 'On break' : 'On duty'}
					{#if me.active.type_name}· {me.active.type_name}{/if}
				</p>
				<p class="mt-1 font-mono text-4xl font-semibold tabular-nums">
					{stopwatch(live(me.active))}
				</p>
			{:else}
				<p class="mt-4 text-sm text-muted">Off duty</p>
				<p class="mt-1 font-mono text-4xl font-semibold text-muted tabular-nums">0s</p>
			{/if}

			<div class="mt-5">
				<div class="flex items-baseline justify-between text-sm">
					<span class="text-muted">This week</span>
					<span class="font-medium">
						{duration(weekSeconds)}
						{#if me.quota}<span class="text-muted">/ {duration(me.quota)}</span>{/if}
					</span>
				</div>
				{#if me.quota}
					<div class="mt-2 h-1.5 overflow-hidden rounded-full bg-white/8">
						<div
							class="h-full rounded-full {weekSeconds >= me.quota ? 'bg-green-400' : 'bg-white'}"
							style="width: {Math.min(100, (weekSeconds / me.quota) * 100)}%"
						></div>
					</div>
				{/if}
			</div>

			{#if !me.can_use}
				<p class="mt-5 text-sm text-muted">You do not have permission to go on duty here.</p>
			{:else if me.active}
				<div class="mt-6 flex gap-2">
					<form
						method="POST"
						action="?/break"
						class="flex-1"
						use:enhance={() =>
							control('break', me.active?.on_break ? 'Back on duty.' : 'Shift paused.')}
					>
						<button
							type="submit"
							disabled={running !== ''}
							class="flex w-full items-center justify-center gap-2 rounded-lg border border-line bg-white/5 px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-white/10 disabled:opacity-60"
						>
							{#if me.active.on_break}
								<Play class="h-4 w-4" />
								Resume
							{:else}
								<Coffee class="h-4 w-4" />
								Break
							{/if}
						</button>
					</form>
					<form
						method="POST"
						action="?/end"
						class="flex-1"
						use:enhance={() => control('end', 'You are off duty.')}
					>
						<button
							type="submit"
							disabled={running !== ''}
							class="flex w-full items-center justify-center gap-2 rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-2.5 text-sm font-semibold text-red-300 transition-colors hover:bg-red-400/20 disabled:opacity-60"
						>
							<Square class="h-4 w-4" />
							Go off duty
						</button>
					</form>
				</div>
			{:else if me.needs_type && !me.types.length}
				<p class="mt-5 text-sm text-muted">None of the shift types are open to your roles.</p>
			{:else}
				<form
					method="POST"
					action="?/start"
					class="mt-6 flex flex-col gap-2 sm:flex-row"
					use:enhance={() => control('start', 'You are on duty.')}
				>
					{#if me.needs_type}
						<div class="flex-1">
							<Select
								options={typeOptions}
								bind:value={typeId}
								placeholder="Shift type"
								label="Shift type"
							/>
						</div>
						<input type="hidden" name="typeId" value={typeId} />
					{/if}
					<button
						type="submit"
						disabled={running !== '' || (me.needs_type && !typeId)}
						class="flex items-center justify-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-bg transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-60"
					>
						<Play class="h-4 w-4" />
						Go on duty
					</button>
				</form>
			{/if}
		</section>

		<section class="overflow-hidden rounded-xl border border-line bg-surface">
			<div class="flex items-center justify-between border-b border-line px-5 py-4">
				<h2 class="font-semibold">On duty now</h2>
				<span class="rounded-full bg-white/8 px-2.5 py-0.5 text-xs font-semibold">
					{data.active.length}
				</span>
			</div>

			{#if !data.active.length}
				<p class="px-5 py-10 text-center text-sm text-muted">Nobody is on duty right now.</p>
			{:else}
				<ul class="max-h-120 divide-y divide-line overflow-y-auto">
					{#each data.active as shift (shift.id)}
						<li class="flex items-center gap-3 px-5 py-3">
							<img src={shift.avatar_url} alt="" class="h-8 w-8 shrink-0 rounded-full" />
							<div class="min-w-0 flex-1">
								<p class="flex items-center gap-2 truncate text-sm font-medium">
									{#if shift.callsign}
										<span class="font-mono text-xs text-muted">{shift.callsign}</span>
									{/if}
									<span class="truncate">{shift.name}</span>
								</p>
								<p class="truncate text-xs text-muted">
									{[shift.rank_name, shift.type_name].filter(Boolean).join(' · ') || 'On duty'}
								</p>
							</div>
							<span
								class="shrink-0 font-mono text-xs tabular-nums {shift.on_break
									? 'text-yellow-400'
									: 'text-muted'}"
							>
								{shift.on_break
									? 'Break'
									: stopwatch(clock - shift.started_at - shift.break_seconds)}
							</span>
						</li>
					{/each}
				</ul>
			{/if}
		</section>
	</div>

	{#if canManage && !department.ranks.length}
		<div class="mt-6 rounded-xl border border-line bg-surface p-5 text-sm text-muted">
			Set up the department's ranks, shift types and who can do what in
			<a
				href={departmentHref(page.url, `${department.id}/settings`)}
				class="text-white underline underline-offset-2">Settings</a
			>.
		</div>
	{/if}
{/if}
