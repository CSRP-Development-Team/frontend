<script lang="ts">
	import ArrowDown from '@lucide/svelte/icons/arrow-down';
	import ArrowUp from '@lucide/svelte/icons/arrow-up';
	import Plus from '@lucide/svelte/icons/plus';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import DetailsFields from '$lib/components/departments/DetailsFields.svelte';
	import Card from '$lib/components/settings/Card.svelte';
	import Duration from '$lib/components/settings/Duration.svelte';
	import Input from '$lib/components/settings/Input.svelte';
	import RoleSelect from '$lib/components/settings/RoleSelect.svelte';
	import SaveBar from '$lib/components/settings/SaveBar.svelte';
	import Select from '$lib/components/settings/Select.svelte';
	import Switch from '$lib/components/Switch.svelte';
	import { weekdays, type DepartmentRank } from '$lib/departments';
	import { editable } from '$lib/settingsForm.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const form = editable(() => data.settings);

	const linked = $derived(!!data.department.guildId);
	const catalog = $derived(Object.entries(data.catalog));

	function addRank() {
		form.value.ranks = [
			...form.value.ranks,
			{
				id: crypto.randomUUID(),
				name: '',
				role_id: '',
				quota: null,
				host_quota: null,
				attend_quota: null
			}
		];
	}

	function moveRank(index: number, by: number) {
		const ranks = [...form.value.ranks];
		const [rank] = ranks.splice(index, 1);
		ranks.splice(index + by, 0, rank);
		form.value.ranks = ranks;
	}

	function ownQuotas(rank: DepartmentRank, on: boolean) {
		rank.quota = on ? form.value.shifts.quota : null;
		rank.host_quota = on ? form.value.deployments.host_quota : null;
		rank.attend_quota = on ? form.value.deployments.attend_quota : null;
	}

	const hasOwn = (rank: DepartmentRank) =>
		rank.quota !== null || rank.host_quota !== null || rank.attend_quota !== null;

	function addAccessRole() {
		form.value.access_roles = [
			...form.value.access_roles,
			{ id: crypto.randomUUID(), name: '', role_ids: [], permissions: ['department.view'] }
		];
	}

	const zones = [
		{ value: 'America/Los_Angeles', label: 'Pacific time' },
		{ value: 'America/Denver', label: 'Mountain time' },
		{ value: 'America/Chicago', label: 'Central time' },
		{ value: 'America/New_York', label: 'Eastern time' },
		{ value: 'UTC', label: 'UTC' },
		{ value: 'Europe/London', label: 'UK time' },
		{ value: 'Europe/Berlin', label: 'Central European time' },
		{ value: 'Australia/Sydney', label: 'Sydney time' }
	];

	const dayOptions = weekdays.map((day, index) => ({ value: String(index), label: day }));
	const hourOptions = Array.from({ length: 24 }, (_, hour) => ({
		value: String(hour),
		label: `${String(hour).padStart(2, '0')}:00`
	}));
	const channelOptions = $derived(
		data.channels.map((channel) => ({ value: channel.id, label: channel.name, prefix: '#' }))
	);

	function addInfractionType() {
		form.value.records.types = [
			...form.value.records.types,
			{ id: crypto.randomUUID(), name: '', add_roles: [], remove_roles: [], strip_ranks: false }
		];
	}

	function addType() {
		form.value.shifts.types = [
			...form.value.shifts.types,
			{ id: crypto.randomUUID(), name: '', role_id: '', allowed_role_ids: [] }
		];
	}

	function toggle(entry: { permissions: string[] }, key: string, on: boolean) {
		entry.permissions = on
			? [...new Set([...entry.permissions, key])]
			: entry.permissions.filter((held) => held !== key);
	}
</script>

<svelte:head><title>Settings - {data.department.name} - CSRP Moderation</title></svelte:head>

<p class="max-w-2xl text-muted">
	Management of the main server and the owner and administrators of the department's server always
	have every permission. Everyone else gets what their access roles give them.
</p>

<div class="mt-8 flex flex-col gap-6 pb-24">
	<Card title="Details" description="How the department is shown everywhere.">
		<div class="px-6 py-5">
			<DetailsFields bind:details={form.value.details} teams={data.teams} />
		</div>
	</Card>

	{#if !linked}
		<div
			class="rounded-xl border border-yellow-400/25 bg-yellow-400/10 p-5 text-sm text-yellow-200"
		>
			Ranks and access roles come from the department's Discord server. Link it from the main
			server's dashboard first.
		</div>
	{:else}
		<Card
			title="Ranks"
			description="Highest first. Each rank is one role in the department server."
		>
			{#snippet action()}
				<button
					type="button"
					onclick={addRank}
					class="flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-bg transition-opacity hover:opacity-85 pointer-coarse:py-3"
				>
					<Plus class="h-4 w-4" />
					Add
				</button>
			{/snippet}

			{#if !form.value.ranks.length}
				<p class="px-6 py-8 text-center text-sm text-muted">
					No ranks yet. Add them from the highest down.
				</p>
			{:else}
				<ol class="divide-y divide-line">
					{#each form.value.ranks as rank, index (rank.id)}
						<li class="flex flex-wrap items-center gap-3 px-6 py-3">
							<span class="w-6 text-sm text-muted">{index + 1}</span>

							<div class="min-w-40 flex-1">
								<Input
									bind:value={rank.name}
									maxlength={80}
									placeholder="Rank name"
									label="Rank name"
								/>
							</div>

							<div class="min-w-48 flex-1">
								<RoleSelect
									roles={data.roles}
									selected={rank.role_id ? [rank.role_id] : []}
									onchange={(selected) => (rank.role_id = selected[0] ?? '')}
									single
									placeholder="Pick a role"
									label="Rank role"
								/>
							</div>

							<div class="flex gap-1">
								<button
									type="button"
									onclick={() => moveRank(index, -1)}
									disabled={index === 0}
									aria-label="Move {rank.name || 'rank'} up"
									class="rounded-lg border border-line p-2 text-muted transition-colors hover:bg-white/5 hover:text-white disabled:opacity-40"
								>
									<ArrowUp class="h-4 w-4" />
								</button>
								<button
									type="button"
									onclick={() => moveRank(index, 1)}
									disabled={index === form.value.ranks.length - 1}
									aria-label="Move {rank.name || 'rank'} down"
									class="rounded-lg border border-line p-2 text-muted transition-colors hover:bg-white/5 hover:text-white disabled:opacity-40"
								>
									<ArrowDown class="h-4 w-4" />
								</button>
								<button
									type="button"
									onclick={() =>
										(form.value.ranks = form.value.ranks.filter((item) => item.id !== rank.id))}
									aria-label="Delete {rank.name || 'rank'}"
									class="rounded-lg border border-line p-2 text-muted transition-colors hover:bg-red-500/10 hover:text-red-400"
								>
									<Trash2 class="h-4 w-4" />
								</button>
							</div>

							<div class="w-full pl-9">
								<label class="flex cursor-pointer items-center gap-3">
									<Switch
										checked={hasOwn(rank)}
										onchange={(on: boolean) => ownQuotas(rank, on)}
										label="Own quotas for {rank.name || 'this rank'}"
									/>
									<span class="text-sm text-muted">
										{hasOwn(rank)
											? 'Own quotas for this rank. 0 exempts it.'
											: 'Uses the department quotas'}
									</span>
								</label>
								{#if hasOwn(rank)}
									<div class="mt-3 grid gap-3 sm:grid-cols-3">
										<div>
											<span class="text-xs text-muted">Shift time</span>
											<div class="mt-1">
												<Duration
													bind:seconds={() => rank.quota ?? 0, (next) => (rank.quota = next)}
													units={['minutes', 'hours']}
													label="Shift time quota for {rank.name || 'this rank'}"
												/>
											</div>
										</div>
										<div>
											<span class="text-xs text-muted">Deployments hosted</span>
											<div class="mt-1">
												<Input
													type="number"
													bind:value={
														() => rank.host_quota ?? 0,
														(next) => (rank.host_quota = Math.max(0, Number(next) || 0))
													}
													min={0}
													max={50}
													label="Hosting quota for {rank.name || 'this rank'}"
												/>
											</div>
										</div>
										<div>
											<span class="text-xs text-muted">Deployments attended</span>
											<div class="mt-1">
												<Input
													type="number"
													bind:value={
														() => rank.attend_quota ?? 0,
														(next) => (rank.attend_quota = Math.max(0, Number(next) || 0))
													}
													min={0}
													max={50}
													label="Attendance quota for {rank.name || 'this rank'}"
												/>
											</div>
										</div>
									</div>
								{/if}
							</div>
						</li>
					{/each}
				</ol>
			{/if}
		</Card>

		<Card
			title="Access roles"
			description="Give roles in the department server permissions on this dashboard."
		>
			{#snippet action()}
				<button
					type="button"
					onclick={addAccessRole}
					class="flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-bg transition-opacity hover:opacity-85 pointer-coarse:py-3"
				>
					<Plus class="h-4 w-4" />
					Add
				</button>
			{/snippet}

			{#if !form.value.access_roles.length}
				<p class="px-6 py-8 text-center text-sm text-muted">
					No access roles yet. Until you add one, only management can open this department.
				</p>
			{:else}
				<ul class="divide-y divide-line">
					{#each form.value.access_roles as entry (entry.id)}
						<li class="px-6 py-5">
							<div class="flex flex-wrap items-center gap-3">
								<div class="min-w-40 flex-1">
									<Input
										bind:value={entry.name}
										maxlength={80}
										placeholder="Supervisors"
										label="Access role name"
									/>
								</div>
								<div class="min-w-48 flex-1">
									<RoleSelect
										roles={data.roles}
										bind:selected={entry.role_ids}
										placeholder="Pick roles"
										label="Roles"
									/>
								</div>
								<button
									type="button"
									onclick={() =>
										(form.value.access_roles = form.value.access_roles.filter(
											(item) => item.id !== entry.id
										))}
									aria-label="Delete {entry.name || 'access role'}"
									class="rounded-lg border border-line p-2 text-muted transition-colors hover:bg-red-500/10 hover:text-red-400"
								>
									<Trash2 class="h-4 w-4" />
								</button>
							</div>

							<div class="mt-4 grid gap-3 sm:grid-cols-2">
								{#each catalog as [key, description] (key)}
									<label class="flex cursor-pointer items-center gap-3">
										<Switch
											checked={entry.permissions.includes(key)}
											onchange={(on: boolean) => toggle(entry, key, on)}
											label={description}
										/>
										<span class="text-sm text-muted">{description}</span>
									</label>
								{/each}
							</div>
						</li>
					{/each}
				</ul>
			{/if}
		</Card>

		<Card
			title="Shifts"
			description="How going on duty works. Members use the dashboard or /department duty in the department server."
		>
			<div class="grid gap-5 px-6 py-5 sm:grid-cols-2">
				<div>
					<span class="text-sm text-muted">Shift log channel</span>
					<div class="mt-2">
						<Select
							options={channelOptions}
							bind:value={form.value.shifts.log_channel}
							placeholder="No shift log"
							clearable
							label="Shift log channel"
						/>
					</div>
				</div>

				<div>
					<span class="text-sm text-muted">On duty role</span>
					<div class="mt-2">
						<RoleSelect
							roles={data.roles}
							selected={form.value.shifts.on_duty_role ? [form.value.shifts.on_duty_role] : []}
							onchange={(selected) => (form.value.shifts.on_duty_role = selected[0] ?? '')}
							single
							placeholder="No role"
							label="On duty role"
						/>
					</div>
				</div>

				<div>
					<span class="text-sm text-muted">Week starts</span>
					<div class="mt-2 grid grid-cols-2 gap-2">
						<Select
							options={dayOptions}
							value={String(form.value.shifts.week_day)}
							onchange={(next) => (form.value.shifts.week_day = Number(next))}
							label="Week start day"
						/>
						<Select
							options={hourOptions}
							value={String(form.value.shifts.week_hour)}
							onchange={(next) => (form.value.shifts.week_hour = Number(next))}
							label="Week start hour"
						/>
					</div>
				</div>

				<div>
					<span class="text-sm text-muted">Time zone</span>
					<div class="mt-2">
						<Select options={zones} bind:value={form.value.shifts.time_zone} label="Time zone" />
					</div>
				</div>

				<div class="sm:col-span-2">
					<span class="text-sm text-muted">Weekly quota</span>
					<div class="mt-2 max-w-sm">
						<Duration bind:seconds={form.value.shifts.quota} units={['minutes', 'hours']} />
					</div>
					<p class="mt-1 text-xs text-muted">Set it to 0 for no quota.</p>
				</div>
			</div>

			<div class="border-t border-line px-6 py-5">
				<div class="flex items-center justify-between gap-3">
					<div>
						<p class="text-sm font-medium">Shift types</p>
						<p class="text-xs text-muted">
							Optional. With types, members pick one when they go on duty.
						</p>
					</div>
					<button
						type="button"
						onclick={addType}
						class="flex items-center gap-2 rounded-lg border border-line px-3 py-1.5 text-sm font-semibold transition-colors hover:bg-white/5"
					>
						<Plus class="h-4 w-4" />
						Add type
					</button>
				</div>

				{#if form.value.shifts.types.length}
					<ul class="mt-4 flex flex-col gap-3">
						{#each form.value.shifts.types as entry (entry.id)}
							<li
								class="grid gap-3 rounded-lg border border-line bg-bg p-4 sm:grid-cols-[1fr_1fr_1fr_auto]"
							>
								<Input
									bind:value={entry.name}
									maxlength={50}
									placeholder="Patrol"
									label="Type name"
								/>
								<RoleSelect
									roles={data.roles}
									selected={entry.role_id ? [entry.role_id] : []}
									onchange={(selected) => (entry.role_id = selected[0] ?? '')}
									single
									placeholder="No extra role"
									label="Role while on this type"
								/>
								<RoleSelect
									roles={data.roles}
									bind:selected={entry.allowed_role_ids}
									placeholder="Open to everyone"
									label="Who can use it"
								/>
								<button
									type="button"
									onclick={() =>
										(form.value.shifts.types = form.value.shifts.types.filter(
											(item) => item.id !== entry.id
										))}
									aria-label="Delete {entry.name || 'shift type'}"
									class="rounded-lg border border-line p-2 text-muted transition-colors hover:bg-red-500/10 hover:text-red-400"
								>
									<Trash2 class="h-4 w-4" />
								</button>
							</li>
						{/each}
					</ul>
				{/if}
			</div>
		</Card>

		<Card
			title="Promotions and infractions"
			description="Members can only promote or infract those ranked below them, unless they are the department's owners."
		>
			<div class="grid gap-5 px-6 py-5 sm:grid-cols-2">
				<div>
					<span class="text-sm text-muted">Promotion log channel</span>
					<div class="mt-2">
						<Select
							options={channelOptions}
							bind:value={form.value.records.promotion_channel}
							placeholder="No promotion log"
							clearable
							label="Promotion log channel"
						/>
					</div>
				</div>
				<div>
					<span class="text-sm text-muted">Infraction log channel</span>
					<div class="mt-2">
						<Select
							options={channelOptions}
							bind:value={form.value.records.infraction_channel}
							placeholder="No infraction log"
							clearable
							label="Infraction log channel"
						/>
					</div>
				</div>
				<label class="flex cursor-pointer items-center gap-3 sm:col-span-2">
					<Switch bind:checked={form.value.records.dm_members} label="DM members" />
					<span class="text-sm text-muted">
						DM members when they are promoted, demoted or infracted, and when an appeal is decided.
					</span>
				</label>
			</div>

			<div class="border-t border-line px-6 py-5">
				<div class="flex items-center justify-between gap-3">
					<div>
						<p class="text-sm font-medium">Infraction types</p>
						<p class="text-xs text-muted">
							Revoking an infraction puts back the roles it removed and takes away the ones it gave.
						</p>
					</div>
					<button
						type="button"
						onclick={addInfractionType}
						class="flex items-center gap-2 rounded-lg border border-line px-3 py-1.5 text-sm font-semibold transition-colors hover:bg-white/5"
					>
						<Plus class="h-4 w-4" />
						Add type
					</button>
				</div>

				{#if form.value.records.types.length}
					<ul class="mt-4 flex flex-col gap-3">
						{#each form.value.records.types as entry (entry.id)}
							<li class="rounded-lg border border-line bg-bg p-4">
								<div class="grid gap-3 sm:grid-cols-[1fr_1fr_1fr_auto]">
									<Input
										bind:value={entry.name}
										maxlength={50}
										placeholder="Strike"
										label="Type name"
									/>
									<RoleSelect
										roles={data.roles}
										bind:selected={entry.add_roles}
										placeholder="Gives no roles"
										label="Roles it gives"
									/>
									<RoleSelect
										roles={data.roles}
										bind:selected={entry.remove_roles}
										placeholder="Takes no roles"
										label="Roles it takes"
									/>
									<button
										type="button"
										onclick={() =>
											(form.value.records.types = form.value.records.types.filter(
												(item) => item.id !== entry.id
											))}
										aria-label="Delete {entry.name || 'infraction type'}"
										class="rounded-lg border border-line p-2 text-muted transition-colors hover:bg-red-500/10 hover:text-red-400"
									>
										<Trash2 class="h-4 w-4" />
									</button>
								</div>
								<label class="mt-3 flex cursor-pointer items-center gap-3">
									<Switch bind:checked={entry.strip_ranks} label="Take rank roles" />
									<span class="text-sm text-muted">
										Also take every rank role, for suspensions and terminations
									</span>
								</label>
							</li>
						{/each}
					</ul>
				{/if}
			</div>
		</Card>

		<Card
			title="Deployments"
			description="Hosts start one from the Deployments tab or /department deploy. Members press Attending on the announcement."
		>
			<div class="grid gap-5 px-6 py-5 sm:grid-cols-2">
				<div>
					<span class="text-sm text-muted">Announcement channel</span>
					<div class="mt-2">
						<Select
							options={channelOptions}
							bind:value={form.value.deployments.channel}
							placeholder="Pick a channel"
							clearable
							label="Announcement channel"
						/>
					</div>
				</div>
				<div>
					<span class="text-sm text-muted">Role to ping</span>
					<div class="mt-2">
						<RoleSelect
							roles={data.roles}
							selected={form.value.deployments.ping_role ? [form.value.deployments.ping_role] : []}
							onchange={(selected) => (form.value.deployments.ping_role = selected[0] ?? '')}
							single
							placeholder="No ping"
							label="Deployment ping role"
						/>
					</div>
				</div>
				<div>
					<span class="text-sm text-muted">Deployment log channel</span>
					<div class="mt-2">
						<Select
							options={channelOptions}
							bind:value={form.value.deployments.log_channel}
							placeholder="No deployment log"
							clearable
							label="Deployment log channel"
						/>
					</div>
				</div>
				<div>
					<span class="text-sm text-muted">Image</span>
					<div class="mt-2">
						<Input
							bind:value={form.value.deployments.image_url}
							maxlength={500}
							placeholder="https://"
							label="Announcement image link"
						/>
					</div>
				</div>
				<div class="sm:col-span-2">
					<span class="text-sm text-muted">Title</span>
					<div class="mt-2">
						<Input
							bind:value={form.value.deployments.title}
							maxlength={200}
							placeholder={'{department} Deployment'}
							label="Announcement title"
						/>
					</div>
				</div>
				<div class="sm:col-span-2">
					<span class="text-sm text-muted">Message</span>
					<div class="mt-2">
						<Input
							bind:value={form.value.deployments.message}
							rows={3}
							maxlength={2000}
							placeholder={'{host} is hosting a deployment. Press Attending if you are joining.'}
							label="Announcement message"
						/>
					</div>
					<p class="mt-1 text-xs text-muted">
						{'{host}'} is the host and {'{department}'} the department's name.
					</p>
				</div>
				<div>
					<span class="text-sm text-muted">Weekly hosting quota</span>
					<div class="mt-2">
						<Input
							type="number"
							bind:value={form.value.deployments.host_quota}
							min={0}
							max={50}
							suffix="hosted"
							label="Weekly hosting quota"
						/>
					</div>
					<p class="mt-1 text-xs text-muted">Only for members who can host. 0 for none.</p>
				</div>
				<div>
					<span class="text-sm text-muted">Weekly attendance quota</span>
					<div class="mt-2">
						<Input
							type="number"
							bind:value={form.value.deployments.attend_quota}
							min={0}
							max={50}
							suffix="attended"
							label="Weekly attendance quota"
						/>
					</div>
					<p class="mt-1 text-xs text-muted">0 for none.</p>
				</div>
			</div>

			<div class="grid gap-5 border-t border-line px-6 py-5 sm:grid-cols-2">
				<div class="sm:col-span-2">
					<p class="text-sm font-medium">Requests</p>
					<p class="text-xs text-muted">
						Members with the "Ask for a deployment" permission can request one from the Deployments
						tab or /department requestdeploy.
					</p>
				</div>
				<div>
					<span class="text-sm text-muted">Request channel</span>
					<div class="mt-2">
						<Select
							options={channelOptions}
							bind:value={form.value.deployments.request_channel}
							placeholder="The announcement channel"
							clearable
							label="Request channel"
						/>
					</div>
					<p class="mt-1 text-xs text-muted">
						The bot command only works in this channel when set.
					</p>
				</div>
				<div>
					<span class="text-sm text-muted">Role to ping for requests</span>
					<div class="mt-2">
						<RoleSelect
							roles={data.roles}
							selected={form.value.deployments.request_ping_role
								? [form.value.deployments.request_ping_role]
								: []}
							onchange={(selected) =>
								(form.value.deployments.request_ping_role = selected[0] ?? '')}
							single
							placeholder="No ping"
							label="Request ping role"
						/>
					</div>
				</div>
				<div>
					<span class="text-sm text-muted">Time between requests</span>
					<div class="mt-2">
						<Input
							type="number"
							bind:value={form.value.deployments.request_cooldown}
							min={0}
							max={1440}
							suffix="minutes"
							label="Time between requests"
						/>
					</div>
				</div>
			</div>
		</Card>

		<Card
			title="Leave of absence"
			description="Members ask for leave with >loa or /loa request in the department server. Members with the leave permission answer it with the buttons on the request."
		>
			<div class="grid gap-5 px-6 py-5 sm:grid-cols-2">
				<label class="flex cursor-pointer items-center gap-3 sm:col-span-2">
					<Switch bind:checked={form.value.loas.enabled} label="Leave requests" />
					<span class="text-sm text-muted">
						Turn on leave requests. Members on leave owe no quota for that week.
					</span>
				</label>
				<div>
					<span class="text-sm text-muted">Request channel</span>
					<div class="mt-2">
						<Select
							options={channelOptions}
							bind:value={form.value.loas.channel}
							placeholder="Pick a channel"
							clearable
							label="Leave request channel"
						/>
					</div>
					<p class="mt-1 text-xs text-muted">Requests are posted here to be answered.</p>
				</div>
				<div>
					<span class="text-sm text-muted">Role to ping for requests</span>
					<div class="mt-2">
						<RoleSelect
							roles={data.roles}
							selected={form.value.loas.ping_role ? [form.value.loas.ping_role] : []}
							onchange={(selected) => (form.value.loas.ping_role = selected[0] ?? '')}
							single
							placeholder="No ping"
							label="Leave request ping role"
						/>
					</div>
				</div>
				<div>
					<span class="text-sm text-muted">Leave role</span>
					<div class="mt-2">
						<RoleSelect
							roles={data.roles}
							selected={form.value.loas.role ? [form.value.loas.role] : []}
							onchange={(selected) => (form.value.loas.role = selected[0] ?? '')}
							single
							placeholder="No role"
							label="Leave role"
						/>
					</div>
					<p class="mt-1 text-xs text-muted">Given while a member is on leave.</p>
				</div>
				<div>
					<span class="text-sm text-muted">Longest leave</span>
					<div class="mt-2">
						<Input
							type="number"
							bind:value={form.value.loas.max_days}
							min={1}
							max={365}
							suffix="days"
							label="Longest leave"
						/>
					</div>
				</div>
			</div>
		</Card>
	{/if}
</div>

<SaveBar {form} guild={false} />
