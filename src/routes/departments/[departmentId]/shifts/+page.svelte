<script lang="ts">
	import ChevronLeft from '@lucide/svelte/icons/chevron-left';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import Modal from '$lib/components/Modal.svelte';
	import Duration from '$lib/components/settings/Duration.svelte';
	import Select from '$lib/components/settings/Select.svelte';
	import { formatDate, formatDateTime } from '$lib/datetime';
	import { departmentHref, type DepartmentShift, type WeekRow } from '$lib/departments';
	import { duration } from '$lib/staff';
	import { toast } from '$lib/toast.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const department = $derived(data.department);
	const canManage = $derived(department.permissions.includes('shifts.manage'));
	const typeOptions = $derived(
		data.shifts.types.map((entry) => ({ value: entry.id, label: entry.name }))
	);

	const deploying = $derived(
		!!(data.week.hostQuota || data.week.attendQuota) ||
			data.week.rows.some((row) => row.hosted || row.attended)
	);
	const anyQuota = $derived(
		!!(data.week.quota || data.week.hostQuota || data.week.attendQuota || data.week.byRank)
	);
	const quotas = $derived.by(() => {
		const parts = [
			data.week.quota ? duration(data.week.quota) : '',
			data.week.hostQuota ? `${data.week.hostQuota} hosted` : '',
			data.week.attendQuota ? `${data.week.attendQuota} attended` : ''
		]
			.filter(Boolean)
			.join(', ');
		if (!data.week.byRank) return parts;
		return parts ? `${parts}, some ranks differ` : 'by rank';
	});

	const owed = (row: WeekRow) =>
		[
			row.quota ? duration(row.quota) : '',
			row.host_quota ? `${row.host_quota} hosted` : '',
			row.attend_quota ? `${row.attend_quota} attended` : ''
		]
			.filter(Boolean)
			.join(', ') || 'Exempt';

	let viewing = $state<WeekRow | null>(null);
	let history = $state<DepartmentShift[] | null>(null);
	let running = $state('');
	let amount = $state(3600);
	let typeId = $state('');

	const weekHref = (offset: number) =>
		`${departmentHref(page.url, `${department.id}/shifts`)}${offset ? `?week=${offset}` : ''}`;

	function canOpen(row: WeekRow): boolean {
		return canManage || row.user_id === data.me;
	}

	function open(row: WeekRow) {
		viewing = row;
		history = null;
		amount = 3600;
		typeId = '';
	}

	function loaded() {
		return async ({ result }: { result: { type: string; data?: Record<string, unknown> } }) => {
			if (result.type === 'failure') {
				toast(String(result.data?.message ?? 'Those shifts could not be loaded.'), 'error');
				viewing = null;
				return;
			}
			history = (result.data?.history as DepartmentShift[]) ?? [];
		};
	}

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
			if (!viewing) return;

			const id = viewing.user_id;
			viewing = data.week.rows.find((row) => row.user_id === id) ?? viewing;
			reload?.requestSubmit();
		};
	}

	let reload = $state<HTMLFormElement>();

	$effect(() => {
		if (viewing && reload && history === null) reload.requestSubmit();
	});
</script>

<svelte:head><title>Shifts - {department.name} - CSRP Moderation</title></svelte:head>

<div class="flex flex-wrap items-center gap-3">
	<a
		href={weekHref(data.offset + 1)}
		aria-label="Previous week"
		class="rounded-lg border border-line p-2 text-muted transition-colors hover:bg-white/5 hover:text-white"
	>
		<ChevronLeft class="h-4 w-4" />
	</a>
	<div class="min-w-0">
		<p class="font-semibold">
			{data.offset === 0 ? 'This week' : data.offset === 1 ? 'Last week' : 'Week of'}
		</p>
		<p class="text-sm text-muted">
			{formatDate(data.week.weekStart * 1000, { month: 'short' })} to {formatDate(
				(data.week.weekEnd - 1) * 1000,
				{ month: 'short' }
			)}
		</p>
	</div>
	{#if data.offset > 0}
		<a
			href={weekHref(data.offset - 1)}
			aria-label="Next week"
			class="rounded-lg border border-line p-2 text-muted transition-colors hover:bg-white/5 hover:text-white"
		>
			<ChevronRight class="h-4 w-4" />
		</a>
	{/if}

	{#if anyQuota}
		<span class="ml-auto rounded-full border border-line bg-white/5 px-3 py-1 text-xs text-muted">
			Quota {quotas}
		</span>
	{/if}
</div>

<div class="mt-6 overflow-hidden rounded-xl border border-line bg-surface">
	{#if !data.week.rows.length}
		<p class="px-6 py-12 text-center text-sm text-muted">
			Nobody holds a rank yet and nobody has gone on duty this week.
		</p>
	{:else}
		<ul class="divide-y divide-line">
			{#each data.week.rows as row, index (row.user_id)}
				<li>
					<button
						type="button"
						disabled={!canOpen(row)}
						onclick={() => open(row)}
						class="flex w-full items-center gap-3 px-5 py-3 text-left transition-colors enabled:hover:bg-white/5"
					>
						<span class="w-6 shrink-0 text-sm text-muted tabular-nums">{index + 1}</span>
						<span class="relative shrink-0">
							<img src={row.avatar_url} alt="" class="h-8 w-8 rounded-full" />
							{#if row.on_duty}
								<span
									class="absolute -right-0.5 -bottom-0.5 h-3 w-3 rounded-full border-2 border-surface bg-green-400"
									title="On duty"
								></span>
							{/if}
						</span>
						<span class="min-w-0 flex-1">
							<span class="flex items-center gap-2 truncate text-sm font-medium">
								{#if row.callsign}
									<span class="font-mono text-xs text-muted">{row.callsign}</span>
								{/if}
								<span class="truncate">{row.name}</span>
							</span>
							<span class="block truncate text-xs text-muted">{row.rank_name || 'No rank'}</span>
						</span>
						<span class="hidden text-xs text-muted sm:block">
							{row.shifts} shift{row.shifts === 1 ? '' : 's'}
						</span>
						{#if deploying}
							<span
								class="hidden w-28 text-right text-xs text-muted md:block"
								title="Deployments hosted and attended"
							>
								{row.can_host || row.hosted ? `${row.hosted} hosted · ` : ''}{row.attended} attended
							</span>
						{/if}
						<span class="w-20 text-right font-mono text-sm tabular-nums"
							>{duration(row.seconds)}</span
						>
						{#if anyQuota && row.on_leave}
							<span
								title="On leave this week, so no quota is owed"
								class="w-16 shrink-0 rounded-full bg-sky-400/10 px-2 py-0.5 text-center text-[11px] font-semibold text-sky-300"
							>
								On leave
							</span>
						{:else if anyQuota}
							<span
								title={owed(row)}
								class="w-16 shrink-0 rounded-full px-2 py-0.5 text-center text-[11px] font-semibold {row.met_quota
									? 'bg-green-400/10 text-green-400'
									: 'bg-red-400/10 text-red-400'}"
							>
								{row.met_quota ? 'Met' : 'Not met'}
							</span>
						{/if}
					</button>
				</li>
			{/each}
		</ul>
	{/if}
</div>

{#if viewing}
	{@const member = viewing}
	<Modal
		title={member.name}
		description="{duration(member.seconds)} over {member.shifts} shift{member.shifts === 1
			? ''
			: 's'} in this week."
		width="max-w-2xl"
		tall
		onclose={() => (viewing = null)}
	>
		<form method="POST" action="?/history" bind:this={reload} use:enhance={loaded} class="hidden">
			<input type="hidden" name="userId" value={member.user_id} />
			<input type="hidden" name="week" value={data.offset} />
		</form>

		{#if canManage}
			<div class="grid gap-3 rounded-lg border border-line bg-bg p-4 sm:grid-cols-2">
				<div>
					<p class="text-sm font-medium">Duty time</p>
					<div class="mt-2">
						<Duration bind:seconds={amount} units={['minutes', 'hours']} min={60} />
					</div>
					<div class="mt-2 flex gap-2">
						{#each [{ sign: 1, label: 'Add' }, { sign: -1, label: 'Remove' }] as option (option.label)}
							<form
								method="POST"
								action="?/manage"
								class="flex-1"
								use:enhance={() =>
									control(
										'adjust',
										`${duration(amount)} ${option.sign > 0 ? 'added' : 'removed'}.`
									)}
							>
								<input type="hidden" name="action" value="adjust" />
								<input type="hidden" name="userId" value={member.user_id} />
								<input type="hidden" name="seconds" value={amount * option.sign} />
								<button
									type="submit"
									disabled={running !== ''}
									class="w-full rounded-lg border border-line bg-white/5 px-3 py-2 text-sm font-semibold transition-colors hover:bg-white/10 disabled:opacity-60"
								>
									{option.label}
								</button>
							</form>
						{/each}
					</div>
				</div>

				<div>
					<p class="text-sm font-medium">Shift</p>
					{#if member.on_duty}
						<p class="mt-2 text-sm text-muted">On duty right now.</p>
						<div class="mt-2 flex gap-2">
							{#each [{ action: 'break', label: 'Break or resume' }, { action: 'end', label: 'End shift' }] as option (option.action)}
								<form
									method="POST"
									action="?/manage"
									class="flex-1"
									use:enhance={() => control(option.action, 'Shift updated.')}
								>
									<input type="hidden" name="action" value={option.action} />
									<input type="hidden" name="userId" value={member.user_id} />
									<button
										type="submit"
										disabled={running !== ''}
										class="w-full rounded-lg border px-3 py-2 text-sm font-semibold transition-colors disabled:opacity-60 {option.action ===
										'end'
											? 'border-red-400/30 bg-red-400/10 text-red-300 hover:bg-red-400/20'
											: 'border-line bg-white/5 hover:bg-white/10'}"
									>
										{option.label}
									</button>
								</form>
							{/each}
						</div>
					{:else}
						<form
							method="POST"
							action="?/manage"
							class="mt-2 flex flex-col gap-2"
							use:enhance={() => control('start', 'Shift started.')}
						>
							{#if typeOptions.length}
								<Select
									options={typeOptions}
									bind:value={typeId}
									placeholder="Shift type"
									label="Shift type"
								/>
							{/if}
							<input type="hidden" name="action" value="start" />
							<input type="hidden" name="userId" value={member.user_id} />
							<input type="hidden" name="typeId" value={typeId} />
							<button
								type="submit"
								disabled={running !== '' || (typeOptions.length > 0 && !typeId)}
								class="rounded-lg border border-line bg-white/5 px-3 py-2 text-sm font-semibold transition-colors hover:bg-white/10 disabled:opacity-60"
							>
								Start a shift for them
							</button>
						</form>
					{/if}
				</div>
			</div>
		{/if}

		<p class="mt-5 text-sm font-medium">Shifts this week</p>
		{#if history === null}
			<p class="py-6 text-center text-sm text-muted">Loading shifts...</p>
		{:else if !history.length}
			<p class="py-6 text-center text-sm text-muted">No shifts in this week.</p>
		{:else}
			<ul class="mt-2 divide-y divide-line rounded-lg border border-line">
				{#each history as shift (shift.id)}
					<li
						class="flex items-center gap-3 px-4 py-2.5 text-sm {shift.voided ? 'opacity-50' : ''}"
					>
						<div class="min-w-0 flex-1">
							<p class="truncate font-medium">
								{#if shift.adjustment}
									{shift.seconds > 0 ? 'Time added' : 'Time removed'}
								{:else}
									{shift.type_name || 'Shift'}
								{/if}
								{#if shift.voided}<span class="text-xs text-red-400">· Voided</span>{/if}
								{#if !shift.ended_at && !shift.adjustment}
									<span class="text-xs text-green-400">· On duty</span>
								{/if}
							</p>
							<p class="truncate text-xs text-muted">{formatDateTime(shift.started_at * 1000)}</p>
						</div>
						<span class="font-mono tabular-nums">
							{shift.seconds < 0 ? '-' : ''}{duration(Math.abs(shift.seconds))}
						</span>
						{#if canManage && !shift.voided}
							<form
								method="POST"
								action="?/manage"
								use:enhance={() => control('void', 'Shift voided.')}
							>
								<input type="hidden" name="action" value="void" />
								<input type="hidden" name="shiftId" value={shift.id} />
								<button
									type="submit"
									disabled={running !== ''}
									class="rounded-lg border border-line px-2.5 py-1 text-xs text-muted transition-colors hover:bg-red-500/10 hover:text-red-400 disabled:opacity-60"
								>
									Void
								</button>
							</form>
						{/if}
					</li>
				{/each}
			</ul>
		{/if}
	</Modal>
{/if}
