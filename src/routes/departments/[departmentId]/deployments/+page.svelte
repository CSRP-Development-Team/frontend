<script lang="ts">
	import Megaphone from '@lucide/svelte/icons/megaphone';
	import Play from '@lucide/svelte/icons/play';
	import Square from '@lucide/svelte/icons/square';
	import X from '@lucide/svelte/icons/x';
	import { onMount } from 'svelte';
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import { departmentHref, stopwatch, type DepartmentDeployment } from '$lib/departments';
	import { duration, exactTime, relativeTime } from '$lib/staff';
	import { toast } from '$lib/toast.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const department = $derived(data.department);
	const me = $derived(data.me);
	const active = $derived(data.active);
	const can = (key: string) => department.permissions.includes(key);
	const manager = $derived(can('deployments.manage'));
	const hosting = $derived(active?.host_id === me.user_id);
	const attending = $derived(!!active?.attendees.some((entry) => entry.user_id === me.user_id));
	const oldest = $derived(data.history.at(-1)?.started_at ?? 0);

	let clock = $state(Math.floor(Date.now() / 1000));
	let running = $state('');
	let open = $state<string | null>(null);

	onMount(() => {
		const tick = setInterval(() => (clock = Math.floor(Date.now() / 1000)), 1000);
		const refresh = setInterval(() => invalidateAll(), 30_000);
		return () => {
			clearInterval(tick);
			clearInterval(refresh);
		};
	});

	const pageHref = (before: number) =>
		`${departmentHref(page.url, `${department.id}/deployments`)}${before ? `?before=${before}` : ''}`;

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

	const goals = $derived(
		[
			{ label: 'Hosted', value: me.hosted, goal: me.host_quota },
			{ label: 'Attended', value: me.attended, goal: me.attend_quota }
		].filter((entry) => entry.goal || entry.value)
	);
</script>

{#snippet person(entry: { name: string; avatar_url: string; callsign: string })}
	<img src={entry.avatar_url} alt="" class="h-7 w-7 shrink-0 rounded-full" />
	<span class="flex min-w-0 items-center gap-2 text-sm">
		{#if entry.callsign}
			<span class="font-mono text-xs text-muted">{entry.callsign}</span>
		{/if}
		<span class="truncate">{entry.name}</span>
	</span>
{/snippet}

{#snippet attendees(deployment: DepartmentDeployment, removable: boolean)}
	{#if !deployment.attendees.length}
		<p class="px-5 py-6 text-center text-sm text-muted">Nobody has pressed Attending yet.</p>
	{:else}
		<ul class="divide-y divide-line">
			{#each deployment.attendees as entry (entry.user_id)}
				<li class="flex items-center gap-3 px-5 py-2.5">
					{@render person(entry)}
					<span class="ml-auto shrink-0 text-xs text-muted" title={exactTime(entry.at)}>
						{relativeTime(entry.at)}
					</span>
					{#if removable}
						<form
							method="POST"
							action="?/remove"
							use:enhance={() => control('remove', `${entry.name} is off the attendance.`)}
						>
							<input type="hidden" name="deploymentId" value={deployment.id} />
							<input type="hidden" name="userId" value={entry.user_id} />
							<button
								type="submit"
								disabled={running !== ''}
								aria-label="Take {entry.name} off the attendance"
								class="rounded-md p-1 text-muted transition-colors hover:bg-red-500/10 hover:text-red-400 disabled:opacity-60"
							>
								<X class="h-4 w-4" />
							</button>
						</form>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
{/snippet}

<svelte:head><title>Deployments - {department.name} - CSRP Moderation</title></svelte:head>

{#if !department.server}
	<div class="rounded-xl border border-yellow-400/25 bg-yellow-400/10 p-5 text-sm text-yellow-200">
		This department has no Discord server linked, so it cannot deploy yet.
	</div>
{:else}
	<div class="grid gap-4 lg:grid-cols-[1.4fr_1fr]">
		<section class="overflow-hidden rounded-xl border border-line bg-surface">
			<div class="flex items-center justify-between gap-3 border-b border-line px-5 py-4">
				<h2 class="font-semibold">
					{active ? `Deployment #${active.number}` : 'No deployment running'}
				</h2>
				{#if active}
					<span class="font-mono text-sm text-green-400 tabular-nums">
						{stopwatch(clock - active.started_at)}
					</span>
				{/if}
			</div>

			{#if active}
				<div class="flex flex-wrap items-center gap-3 px-5 py-4">
					{@render person(active.host)}
					<span class="text-xs text-muted">is hosting</span>
					<div class="ml-auto flex gap-2">
						{#if !hosting}
							<form
								method="POST"
								action="?/attend"
								use:enhance={() =>
									control(
										'attend',
										attending ? 'You are no longer attending.' : 'You are down as attending.'
									)}
							>
								<input type="hidden" name="deploymentId" value={active.id} />
								<button
									type="submit"
									disabled={running !== ''}
									class="rounded-lg px-4 py-2 text-sm font-semibold transition-colors disabled:opacity-60 {attending
										? 'border border-line text-muted hover:bg-white/5 hover:text-white'
										: 'bg-green-500/15 text-green-300 hover:bg-green-500/25'}"
								>
									{attending ? 'Not attending' : 'Attending'}
								</button>
							</form>
						{/if}
						{#if hosting || manager}
							<form
								method="POST"
								action="?/end"
								use:enhance={() => control('end', 'Deployment ended.')}
							>
								<input type="hidden" name="deploymentId" value={active.id} />
								<button
									type="submit"
									disabled={running !== ''}
									class="flex items-center gap-2 rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-2 text-sm font-semibold text-red-300 transition-colors hover:bg-red-400/20 disabled:opacity-60"
								>
									<Square class="h-4 w-4" />
									End
								</button>
							</form>
						{/if}
					</div>
				</div>
				<p class="border-t border-line px-5 pt-4 pb-2 text-xs font-semibold text-muted uppercase">
					Attending ({active.attendees.length})
				</p>
				{@render attendees(active, manager)}
			{:else}
				<div class="flex flex-col gap-3 px-5 py-6 sm:flex-row sm:items-center">
					<p class="flex-1 text-sm text-muted">
						{can('deployments.host')
							? 'Starting one posts the announcement in the department server.'
							: 'When a host starts one, it shows here and in the department server.'}
					</p>
					{#if can('deployments.host')}
						<form
							method="POST"
							action="?/start"
							use:enhance={() => control('start', 'Deployment started.')}
						>
							<button
								type="submit"
								disabled={running !== ''}
								class="flex items-center gap-2 rounded-lg bg-white px-5 py-2.5 text-sm font-semibold text-bg transition-opacity hover:opacity-85 disabled:opacity-60"
							>
								<Play class="h-4 w-4" />
								Start a deployment
							</button>
						</form>
					{/if}
					{#if can('deployments.request')}
						<form
							method="POST"
							action="?/request"
							use:enhance={() => control('request', 'Your request was sent to the hosts.')}
						>
							<button
								type="submit"
								disabled={running !== '' || data.requestReady > clock}
								class="flex items-center gap-2 rounded-lg border border-line px-4 py-2.5 text-sm font-semibold transition-colors hover:bg-white/5 disabled:opacity-60"
							>
								<Megaphone class="h-4 w-4" />
								{data.requestReady > clock
									? `Ask again in ${stopwatch(data.requestReady - clock)}`
									: 'Ask for one'}
							</button>
						</form>
					{/if}
				</div>
			{/if}
		</section>

		<section class="rounded-xl border border-line bg-surface p-6">
			<h2 class="font-semibold">Your week</h2>
			{#if !goals.length}
				<p class="mt-4 text-sm text-muted">
					You have not hosted or attended a deployment this week.
				</p>
			{:else}
				<div class="mt-4 flex flex-col gap-4">
					{#each goals as entry (entry.label)}
						<div>
							<div class="flex items-baseline justify-between text-sm">
								<span class="text-muted">{entry.label}</span>
								<span class="font-medium">
									{entry.value}
									{#if entry.goal}<span class="text-muted">/ {entry.goal}</span>{/if}
								</span>
							</div>
							{#if entry.goal}
								<div class="mt-2 h-1.5 overflow-hidden rounded-full bg-white/8">
									<div
										class="h-full rounded-full {entry.value >= entry.goal
											? 'bg-green-400'
											: 'bg-white'}"
										style="width: {Math.min(100, (entry.value / entry.goal) * 100)}%"
									></div>
								</div>
							{/if}
						</div>
					{/each}
				</div>
			{/if}
		</section>
	</div>

	<div class="mt-6 overflow-hidden rounded-xl border border-line bg-surface">
		<p class="border-b border-line px-5 py-3 text-sm font-semibold">
			{data.before ? 'Older deployments' : 'Past deployments'}
		</p>
		{#if !data.history.length}
			<p class="px-5 py-10 text-center text-sm text-muted">No deployments yet.</p>
		{:else}
			<ul class="divide-y divide-line">
				{#each data.history as deployment (deployment.id)}
					<li>
						<div class="flex flex-wrap items-center gap-3 px-5 py-3">
							<span class="w-10 shrink-0 font-mono text-xs text-muted">#{deployment.number}</span>
							<div class="flex min-w-0 flex-1 items-center gap-3">
								{@render person(deployment.host)}
							</div>
							<span class="text-xs text-muted" title={exactTime(deployment.started_at)}>
								{relativeTime(deployment.started_at)} · {duration(
									deployment.ended_at - deployment.started_at
								)}
							</span>
							{#if deployment.excluded}
								<span
									class="rounded-md bg-yellow-400/10 px-2 py-0.5 text-xs font-medium text-yellow-300"
								>
									Off quota
								</span>
							{/if}
							<button
								type="button"
								onclick={() => (open = open === deployment.id ? null : deployment.id)}
								class="rounded-lg border border-line px-3 py-1.5 text-xs text-muted transition-colors hover:bg-white/5 hover:text-white"
							>
								{deployment.attendees.length} attended
							</button>
							{#if manager}
								<form
									method="POST"
									action={deployment.excluded ? '?/include' : '?/exclude'}
									use:enhance={() =>
										control(
											'exclude',
											deployment.excluded ? 'It counts towards quota again.' : 'Taken off quota.'
										)}
								>
									<input type="hidden" name="deploymentId" value={deployment.id} />
									<button
										type="submit"
										disabled={running !== ''}
										class="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-white/5 disabled:opacity-60"
									>
										{deployment.excluded ? 'Count it' : 'Take off quota'}
									</button>
								</form>
							{/if}
						</div>
						{#if open === deployment.id}
							<div class="border-t border-line bg-bg">
								{@render attendees(deployment, manager)}
							</div>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</div>

	<div class="mt-4 flex justify-between">
		{#if data.before}
			<a href={pageHref(0)} class="text-sm text-muted hover:text-white">Newest</a>
		{:else}
			<span></span>
		{/if}
		{#if data.history.length >= 25}
			<a href={pageHref(oldest)} class="text-sm text-muted hover:text-white">Older</a>
		{/if}
	</div>
{/if}
