<script lang="ts">
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import ShieldAlert from '@lucide/svelte/icons/shield-alert';
	import Square from '@lucide/svelte/icons/square';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import Callout from '$lib/components/settings/Callout.svelte';
	import Card from '$lib/components/settings/Card.svelte';
	import ChannelSelect from '$lib/components/settings/ChannelSelect.svelte';
	import DatePicker, { isoDate } from '$lib/components/settings/DatePicker.svelte';
	import Duration from '$lib/components/settings/Duration.svelte';
	import Input from '$lib/components/settings/Input.svelte';
	import PageHeader from '$lib/components/settings/PageHeader.svelte';
	import Row from '$lib/components/settings/Row.svelte';
	import SaveBar from '$lib/components/settings/SaveBar.svelte';
	import TimePicker from '$lib/components/settings/TimePicker.svelte';
	import Switch from '$lib/components/Switch.svelte';
	import Roles from '$lib/components/settings/Roles.svelte';
	import { dashboardHref } from '$lib/dashboard';
	import { editable } from '$lib/settingsForm.svelte';
	import { duration, exactTime, relativeTime } from '$lib/staff';
	import { toast } from '$lib/toast.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const form = editable(() => ({ ...data.settings, inactivity: data.inactivity }));

	const today = isoDate();

	let running = $state('');
	let removing = $state('');
	let endDate = $state('');
	let endTime = $state('00:00');

	const endAt = $derived(
		endDate ? Math.floor(new Date(`${endDate}T${endTime}`).getTime() / 1000) : 0
	);

	const waveHref = (id: string) =>
		`${dashboardHref(data.guild.id, 'shift-waves')}/${id}` as ReturnType<typeof dashboardHref>;

	function control(action: string, done: string, after: () => void = () => {}) {
		running = action;

		return async ({ result }: { result: { type: string; data?: Record<string, unknown> } }) => {
			running = '';

			if (result.type === 'failure') {
				toast(String(result.data?.message ?? 'That did not work.'), 'error');
				return;
			}

			after();
			await invalidateAll();
			toast(done, 'success');
		};
	}

	function resetSchedule() {
		endDate = '';
		endTime = '00:00';
	}
</script>

<svelte:head><title>Shift Waves - CSRP Moderation</title></svelte:head>

<PageHeader
	description="A wave is a fixed period of shift time. When it ends, everyone's shifts are cleared and the totals are kept here for good."
/>

<div class="mt-8 flex flex-col gap-6">
	<Card
		title="Current wave"
		description="Shifts logged right now belong to this wave. Closing it clears them."
	>
		{#if data.current}
			<div class="grid grid-cols-2 gap-px border-t border-line bg-line sm:grid-cols-4">
				<div class="bg-surface px-6 py-4">
					<p class="text-sm text-muted">Wave</p>
					<p class="mt-1 text-2xl font-semibold">#{data.current.number}</p>
				</div>
				<div class="bg-surface px-6 py-4">
					<p class="text-sm text-muted">Staff</p>
					<p class="mt-1 text-2xl font-semibold">{data.current.staffCount}</p>
				</div>
				<div class="bg-surface px-6 py-4">
					<p class="text-sm text-muted">Shifts</p>
					<p class="mt-1 text-2xl font-semibold">{data.current.totalShifts}</p>
				</div>
				<div class="bg-surface px-6 py-4">
					<p class="text-sm text-muted">Time logged</p>
					<p class="mt-1 text-2xl font-semibold">{duration(data.current.totalSeconds)}</p>
				</div>
			</div>

			<Row label="Started" description={exactTime(data.current.startAt)}>
				<span class="text-sm text-muted">{relativeTime(data.current.startAt)}</span>
			</Row>

			<Row label="Ends" description={exactTime(data.current.endAt)}>
				<span class="text-sm text-muted">{relativeTime(data.current.endAt)}</span>
			</Row>

			<Row label="Rankings so far" description="Live totals for the wave that is running.">
				<a
					href={waveHref(data.current.id)}
					class="flex items-center gap-1.5 rounded-lg border border-line bg-white/5 px-3 py-2 text-sm font-semibold transition-colors hover:bg-white/10 pointer-coarse:py-3"
				>
					View
					<ChevronRight class="h-4 w-4" />
				</a>
			</Row>

			<Row label="Close early" description="Clear shifts now instead of waiting for the end.">
				<form
					method="POST"
					action="?/close"
					use:enhance={() => control('close', 'Wave closed and shifts cleared.')}
				>
					<button
						type="submit"
						disabled={running !== ''}
						class="flex items-center gap-1.5 rounded-lg border border-line bg-white/5 px-3 py-2 text-sm font-semibold transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60 pointer-coarse:py-3"
					>
						<Square class="h-4 w-4" />
						{running === 'close' ? 'Closing...' : 'Close now'}
					</button>
				</form>
			</Row>
		{:else}
			<p class="border-t border-line px-6 py-8 text-center text-sm text-muted">
				No wave is running. Set an end date below to start one.
			</p>
		{/if}

		<form
			method="POST"
			action="?/schedule"
			use:enhance={() => control('schedule', 'Wave scheduled.', resetSchedule)}
			class="flex flex-col gap-4 border-t border-line px-6 py-4"
		>
			<input type="hidden" name="endAt" value={endAt} />
			<input type="hidden" name="length" value={form.value.length} />

			<div>
				<p class="font-medium">{data.current ? 'Move the end' : 'Start a wave'}</p>
				<p class="mt-1 text-sm text-muted">
					{data.current
						? 'Pick a new end date and time for the wave that is running.'
						: 'Pick when this wave should close and clear everyone’s shifts.'}
					{#if data.timeFormat.zone}
						Times are in your device's time zone, {data.timeFormat.zone}.
					{/if}
				</p>
			</div>

			<div class="grid gap-3 sm:grid-cols-3">
				<div class="flex flex-col gap-2 text-sm font-medium">
					End date
					<DatePicker bind:value={endDate} label="End date" placeholder="Pick a date" min={today} />
				</div>

				<div class="flex flex-col gap-2 text-sm font-medium">
					End time
					<TimePicker bind:value={endTime} />
				</div>

				<div class="flex items-end">
					<button
						type="submit"
						disabled={running !== '' || !endDate}
						class="w-full rounded-lg bg-white px-3 py-2 text-sm font-semibold text-bg transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-60 pointer-coarse:py-3"
					>
						{running === 'schedule' ? 'Saving...' : data.current ? 'Move end' : 'Start wave'}
					</button>
				</div>
			</div>
		</form>

		<Callout>
			Anyone on duty when a wave closes is taken off at the cutoff so their time counts here, then
			put straight back on duty in the new wave. Nobody has to go back on duty themselves.
		</Callout>
	</Card>

	<Card title="Automatic waves" description="How waves close and what happens when they do.">
		<Row
			label="Close waves automatically"
			description="Without this, a wave only closes when you close it by hand."
		>
			<Switch bind:checked={form.value.enabled} />
		</Row>

		<Row
			label="Wave length"
			description="How long the next wave runs for once this one closes."
			wide
		>
			<Duration bind:seconds={form.value.length} units={['hours', 'days']} min={3600} />
		</Row>

		<Row label="Announce in a channel" description="Post the rankings when a wave closes.">
			<Switch bind:checked={form.value.announce} />
		</Row>

		{#if form.value.announce}
			<Row label="Announcement channel" description="Where the closing summary is posted." wide>
				<ChannelSelect bind:value={form.value.channel} placeholder="No channel" />
			</Row>
		{/if}

		<Row
			label="Message everyone their summary"
			description="DM each member their own time, rank and quota when a wave closes."
		>
			<Switch bind:checked={form.value.direct_message} />
		</Row>

		<Callout tone="warning">
			Closing a wave deletes every shift it took from the live shift list. The archived copy on this
			page is what rankings are read from afterwards, so take a snapshot first if you need the raw
			shifts back.
		</Callout>
	</Card>

	<Card
		title="Inactivity points"
		description="Missing quota in a wave earns a point. Points decide a member's standing."
	>
		<Row
			label="Raise points automatically"
			description="Give a point to everyone below quota each time a wave closes."
		>
			<Switch bind:checked={form.value.inactivity.enabled} />
		</Row>

		<Row
			label="One point per"
			description="A member cannot earn another point until this has passed, however many waves close."
			wide
		>
			<Duration bind:seconds={form.value.inactivity.cooldown} units={['days']} min={0} />
		</Row>

		<div class="grid gap-px border-t border-line bg-line sm:grid-cols-3">
			<div class="bg-surface px-6 py-4">
				<p class="text-sm font-medium">Warning at</p>
				<p class="mt-1 text-xs text-muted">Points before a warning.</p>
				<div class="mt-3">
					<Input type="number" bind:value={form.value.inactivity.warning_points} min={1} />
				</div>
			</div>
			<div class="bg-surface px-6 py-4">
				<p class="text-sm font-medium">Strike at</p>
				<p class="mt-1 text-xs text-muted">Must be above the warning.</p>
				<div class="mt-3">
					<Input type="number" bind:value={form.value.inactivity.strike_points} min={1} />
				</div>
			</div>
			<div class="bg-surface px-6 py-4">
				<p class="text-sm font-medium">Termination at</p>
				<p class="mt-1 text-xs text-muted">Must be above the strike.</p>
				<div class="mt-3">
					<Input type="number" bind:value={form.value.inactivity.termination_points} min={1} />
				</div>
			</div>
		</div>

		<Row label="Warning role" description="Given while a member sits at warning." wide>
			<Roles
				selected={form.value.inactivity.warning_role ? [form.value.inactivity.warning_role] : []}
				single
				placeholder="No role"
				onchange={(value) => (form.value.inactivity.warning_role = value[0] ?? '')}
			/>
		</Row>

		<Row label="Strike role" description="Given while a member sits at strike." wide>
			<Roles
				selected={form.value.inactivity.strike_role ? [form.value.inactivity.strike_role] : []}
				single
				placeholder="No role"
				onchange={(value) => (form.value.inactivity.strike_role = value[0] ?? '')}
			/>
		</Row>

		<Row label="Termination role" description="Given once a member reaches termination." wide>
			<Roles
				selected={form.value.inactivity.termination_role
					? [form.value.inactivity.termination_role]
					: []}
				single
				placeholder="No role"
				onchange={(value) => (form.value.inactivity.termination_role = value[0] ?? '')}
			/>
		</Row>

		<Row
			label="Terminate automatically"
			description="Off keeps anybody who reaches termination at strike and flags them on the ledger, so management decides who is terminated."
		>
			<Switch bind:checked={form.value.inactivity.auto_terminate} />
		</Row>

		<Row
			label="Skip members on leave"
			description="Approved leave or reduced activity that is still running means no point is raised for that wave."
		>
			<Switch bind:checked={form.value.inactivity.skip_leave} />
		</Row>

		<Row
			label="Remove staff roles on termination"
			description="Takes the staff roles below off, whether the termination is automatic or from the ledger. Voiding a point does not put them back."
		>
			<Switch bind:checked={form.value.inactivity.strip_roles} />
		</Row>

		{#if form.value.inactivity.strip_roles}
			<Row
				label="Staff roles"
				description="Removed on termination. Left empty, the staff and shift roles set on those pages are removed instead."
				wide
			>
				<Roles
					bind:selected={form.value.inactivity.staff_roles}
					placeholder="Staff and shift roles"
				/>
			</Row>
		{/if}

		<Row label="Notice channel" description="Where points and voids are posted." wide>
			<ChannelSelect bind:value={form.value.inactivity.channel} placeholder="No channel" />
		</Row>

		<Row label="Message the member" description="DM them when their standing changes.">
			<Switch bind:checked={form.value.inactivity.direct_message} />
		</Row>

		<Row
			label="Who has points"
			description="The full ledger, with the history behind each member's standing."
		>
			<a
				href={`${dashboardHref(data.guild.id, 'shift-waves')}/inactivity` as ReturnType<
					typeof dashboardHref
				>}
				class="flex items-center gap-1.5 rounded-lg border border-line bg-white/5 px-3 py-2 text-sm font-semibold transition-colors hover:bg-white/10 pointer-coarse:py-3"
			>
				<ShieldAlert class="h-4 w-4" />
				Open ledger
			</a>
		</Row>

		<Callout tone="warning">A member only ever holds one tier role at a time.</Callout>
	</Card>

	<Card title="Past waves" description="Every wave that has closed, newest first.">
		{#if data.waves.length}
			<ul class="divide-y divide-line border-t border-line">
				{#each data.waves as wave (wave.id)}
					<li class="flex flex-wrap items-center gap-4 px-6 py-4">
						<div class="min-w-40 flex-1">
							<p class="font-medium">Wave #{wave.number}</p>
							<p class="mt-1 text-sm text-muted">
								{exactTime(wave.startAt)} to {exactTime(wave.endAt)}
							</p>
						</div>

						<div class="flex items-center gap-6 text-sm">
							<div>
								<p class="text-muted">Staff</p>
								<p class="mt-0.5 font-medium">{wave.staffCount}</p>
							</div>
							<div>
								<p class="text-muted">Shifts</p>
								<p class="mt-0.5 font-medium">{wave.totalShifts}</p>
							</div>
							<div>
								<p class="text-muted">Time</p>
								<p class="mt-0.5 font-medium">{duration(wave.totalSeconds)}</p>
							</div>
						</div>

						<div class="flex items-center gap-2">
							<a
								href={waveHref(wave.id)}
								class="flex items-center gap-1.5 rounded-lg border border-line bg-white/5 px-3 py-2 text-sm font-semibold transition-colors hover:bg-white/10 pointer-coarse:py-3"
							>
								Rankings
								<ChevronRight class="h-4 w-4" />
							</a>

							{#if removing === wave.id}
								<form
									method="POST"
									action="?/remove"
									use:enhance={() => control(wave.id, 'Wave deleted.', () => (removing = ''))}
								>
									<input type="hidden" name="waveId" value={wave.id} />
									<button
										type="submit"
										disabled={running !== ''}
										class="rounded-lg bg-red-500/90 px-3 py-2 text-sm font-semibold text-white transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-60 pointer-coarse:py-3"
									>
										{running === wave.id ? 'Deleting...' : 'Confirm'}
									</button>
								</form>
								<button
									type="button"
									onclick={() => (removing = '')}
									class="rounded-lg border border-line px-3 py-2 text-sm font-semibold text-muted transition-colors hover:bg-white/5 hover:text-white pointer-coarse:py-3"
								>
									Cancel
								</button>
							{:else}
								<button
									type="button"
									onclick={() => (removing = wave.id)}
									aria-label="Delete wave {wave.number}"
									class="rounded-lg border border-line bg-white/5 p-2 text-muted transition-colors hover:bg-white/10 hover:text-white pointer-coarse:p-3"
								>
									<Trash2 class="h-4 w-4" />
								</button>
							{/if}
						</div>
					</li>
				{/each}
			</ul>
		{:else}
			<p class="border-t border-line px-6 py-8 text-center text-sm text-muted">
				No wave has closed yet.
			</p>
		{/if}
	</Card>
</div>

<SaveBar {form} />
