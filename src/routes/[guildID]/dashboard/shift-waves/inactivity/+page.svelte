<script lang="ts">
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import Ban from '@lucide/svelte/icons/ban';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import EllipsisVertical from '@lucide/svelte/icons/ellipsis-vertical';
	import Gavel from '@lucide/svelte/icons/gavel';
	import Plus from '@lucide/svelte/icons/plus';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
	import { fly } from 'svelte/transition';
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import Modal from '$lib/components/Modal.svelte';
	import Card from '$lib/components/settings/Card.svelte';
	import { defaultAvatar, duration, exactTime } from '$lib/staff';
	import { toast } from '$lib/toast.svelte';
	import type { ResolvedPathname } from '$app/types';
	import type { InactivityMember } from '$lib/server/inactivity';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const back = $derived(`/${data.guild.id}/dashboard/shift-waves` as ResolvedPathname);

	let open = $state('');
	let running = $state('');
	let confirming = $state<InactivityMember | null>(null);
	let reinstating = $state<InactivityMember | null>(null);
	let adding = $state<InactivityMember | null>(null);
	let menu = $state<{ member: InactivityMember; x: number; y: number } | null>(null);
	let count = $state(1);
	let note = $state('');

	const menuWidth = 208;
	const menuHeight = 132;

	const shell =
		'min-h-10 w-full rounded-lg border border-line bg-white/5 px-3 py-2 text-sm placeholder:text-muted focus:border-white/25 focus:ring-0 pointer-coarse:min-h-11';

	function openMenu(event: MouseEvent, member: InactivityMember) {
		const box = (event.currentTarget as HTMLElement).getBoundingClientRect();

		menu = {
			member,
			x: Math.max(8, Math.min(box.right - menuWidth, innerWidth - menuWidth - 8)),
			y: Math.min(box.bottom + 4, innerHeight - menuHeight - 8)
		};
	}

	function startAdding(member: InactivityMember) {
		menu = null;
		count = 1;
		note = '';
		adding = member;
	}

	const steps = $derived([
		{ key: 'warning', label: 'Inactivity Warning', points: data.thresholds.warning },
		{ key: 'strike', label: 'Inactivity Strike', points: data.thresholds.strike },
		{ key: 'termination', label: 'Termination', points: data.thresholds.termination }
	]);

	function standing(member: InactivityMember): string {
		if (member.terminated) return 'Terminated';
		if (member.tier === 'termination') return 'Termination';
		if (member.tier === 'strike') return 'Inactivity Strike';
		if (member.tier === 'warning') return 'Inactivity Warning';
		return 'Clear';
	}

	function tone(tier: string): string {
		if (tier === 'termination') return 'text-red-400 ring-red-400/30 bg-red-400/10';
		if (tier === 'strike') return 'text-yellow-400 ring-yellow-400/30 bg-yellow-400/10';
		if (tier === 'warning') return 'text-green-400 ring-green-400/30 bg-green-400/10';
		return 'text-muted ring-line bg-white/5';
	}

	function reason(point: { quota: number; waveNumber: number; reason: string }): string {
		// Points brought in from elsewhere carry their own wording, since they
		// have no wave of ours to refer to.
		if (point.reason) return point.reason;

		return `Did not meet the quota of ${duration(point.quota)} during wave #${point.waveNumber}`;
	}

	function control(id: string, done: string) {
		running = id;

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

<svelte:head><title>Inactivity Points - CSRP Moderation</title></svelte:head>

<a
	href={back}
	class="flex w-fit items-center gap-2 text-sm text-muted transition-colors hover:text-white"
>
	<ArrowLeft class="h-4 w-4" />
	Shift Waves
</a>

<div class="mt-6">
	<h1 class="text-3xl font-bold tracking-[-0.03em]">Inactivity Points</h1>
	<p class="mt-2 text-muted">
		A point for every wave a member finishes below quota. Void one to walk their standing back.
	</p>
</div>

<div class="mt-8 flex flex-col gap-6">
	<div
		class="grid grid-cols-3 gap-px overflow-hidden rounded-xl border border-line bg-line sm:grid-cols-3"
	>
		{#each steps as step (step.key)}
			<div class="bg-surface px-6 py-4">
				<p class="text-sm text-muted">{step.label}</p>
				<p class="mt-1 text-2xl font-semibold">{step.points}</p>
				<p class="text-xs text-muted">{step.points === 1 ? 'point' : 'points'}</p>
			</div>
		{/each}
	</div>

	<Card
		title="Members"
		description="Every staff member, most points first. Anybody with no points is clear."
	>
		{#if data.members.length}
			<ul class="divide-y divide-line border-t border-line">
				{#each data.members as member (member.userId)}
					{@const expanded = open === member.userId}
					<li>
						<div class="flex flex-wrap items-center gap-4 px-6 py-4">
							<img
								src={member.avatarUrl || defaultAvatar(member.userId)}
								alt=""
								class="h-10 w-10 rounded-full"
								loading="lazy"
							/>

							<div class="min-w-40 flex-1">
								<p class="font-medium">{member.username}</p>
								<p class="mt-0.5 text-sm text-muted">
									{#if member.terminated}
										Terminated {member.terminatedManually
											? `by ${member.terminatedByUsername || 'management'}`
											: 'automatically'}
										{#if member.terminatedAt}&middot; {exactTime(member.terminatedAt)}{/if}
									{:else}
										{member.points}
										{member.points === 1 ? 'point' : 'points'}
									{/if}
								</p>
							</div>

							{#if member.eligible}
								<span
									class="rounded-full px-3 py-1 text-xs font-semibold ring-1 {tone('termination')}"
								>
									ELIGIBLE FOR TERMINATION
								</span>
							{/if}

							<span
								class="rounded-full px-3 py-1 text-xs font-semibold ring-1 {tone(
									member.terminated ? 'termination' : member.tier
								)}"
							>
								{member.points} POINT{member.points === 1 ? '' : 'S'} &middot; {standing(
									member
								).toUpperCase()}
							</span>

							<button
								type="button"
								onclick={(event) => openMenu(event, member)}
								disabled={running !== ''}
								aria-label="More for {member.username}"
								aria-haspopup="menu"
								aria-expanded={menu?.member.userId === member.userId}
								class="rounded-lg border border-line bg-white/5 p-2 text-muted transition-colors hover:bg-white/10 hover:text-white disabled:cursor-not-allowed disabled:opacity-60 pointer-coarse:p-3"
							>
								<EllipsisVertical class="h-4 w-4" />
							</button>

							<button
								type="button"
								onclick={() => (open = expanded ? '' : member.userId)}
								aria-label="Toggle history for {member.username}"
								aria-expanded={expanded}
								class="rounded-lg border border-line bg-white/5 p-2 text-muted transition-colors hover:bg-white/10 hover:text-white pointer-coarse:p-3"
							>
								<ChevronDown class="h-4 w-4 transition-transform {expanded ? 'rotate-180' : ''}" />
							</button>
						</div>

						{#if expanded}
							<div class="border-t border-line bg-white/[0.02] px-6 py-5">
								<div class="flex flex-wrap items-center gap-3">
									{#each steps as step, index (step.key)}
										{@const reached = member.points >= step.points}
										<div class="flex items-center gap-3">
											<div
												class="flex h-10 w-10 items-center justify-center rounded-full ring-1 {reached
													? tone(step.key)
													: 'text-muted ring-line'}"
											>
												{#if reached && step.key === 'warning'}
													<TriangleAlert class="h-4 w-4" />
												{:else if reached && step.key === 'termination'}
													<Gavel class="h-4 w-4" />
												{:else}
													<span class="text-sm font-semibold">{index + 1}</span>
												{/if}
											</div>
											<div>
												<p class="text-sm font-medium">{step.label}</p>
												<p class="text-xs text-muted">{step.points} Points</p>
											</div>
										</div>

										{#if index < steps.length - 1}
											<div
												class="h-px min-w-8 flex-1 {member.points >= steps[index + 1].points
													? 'bg-green-400/60'
													: 'bg-line'}"
											></div>
										{/if}
									{/each}
								</div>

								<div class="mt-6 overflow-x-auto">
									<table class="w-full min-w-3xl text-left text-sm">
										<thead class="text-muted">
											<tr class="border-b border-line">
												<th class="py-2 pr-4 font-medium">Issued by</th>
												<th class="py-2 pr-4 font-medium">Date</th>
												<th class="py-2 pr-4 font-medium">Points</th>
												<th class="py-2 pr-4 font-medium">Reason</th>
												<th class="py-2 font-medium"></th>
											</tr>
										</thead>

										<tbody class="divide-y divide-line">
											{#each member.history as point (point.id)}
												<tr class={point.voided ? 'opacity-50' : ''}>
													<td class="py-3 pr-4">
														{#if point.addedByUsername}
															<p class="font-medium">{point.addedByUsername}</p>
															<p class="text-xs text-muted">Added by hand</p>
														{:else}
															<p class="font-medium">CSRP Moderation</p>
															<p class="text-xs text-muted">System</p>
														{/if}
													</td>
													<td class="py-3 pr-4 text-muted">{exactTime(point.awardedAt)}</td>
													<td class="py-3 pr-4">{point.voided ? '0' : '1'}</td>
													<td class="py-3 pr-4">
														{reason(point)}
														{#if point.voided}
															<span class="text-xs text-muted">
																&mdash; voided{point.voidedByUsername
																	? ` by ${point.voidedByUsername}`
																	: ''}
															</span>
														{/if}
													</td>
													<td class="py-3">
														{#if !point.voided}
															<form
																method="POST"
																action="?/void"
																use:enhance={() => control(point.id, 'Point voided.')}
															>
																<input type="hidden" name="pointId" value={point.id} />
																<button
																	type="submit"
																	disabled={running !== ''}
																	aria-label="Void this point"
																	class="rounded-lg border border-line bg-white/5 p-2 text-red-400 transition-colors hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-60 pointer-coarse:p-3"
																>
																	<Ban class="h-4 w-4" />
																</button>
															</form>
														{/if}
													</td>
												</tr>
											{/each}
										</tbody>
									</table>
								</div>
							</div>
						{/if}
					</li>
				{/each}
			</ul>
		{:else}
			<p class="border-t border-line px-6 py-8 text-center text-sm text-muted">
				Nobody has inactivity points.
			</p>
		{/if}
	</Card>
</div>

<svelte:window
	onscroll={() => (menu = null)}
	onresize={() => (menu = null)}
	onkeydown={(event) => event.key === 'Escape' && (menu = null)}
/>

{#if menu}
	{@const target = menu.member}
	<div
		class="fixed inset-0 z-60"
		role="presentation"
		onpointerdown={() => (menu = null)}
		oncontextmenu={(event) => {
			event.preventDefault();
			menu = null;
		}}
	></div>

	<div
		class="fixed z-70 w-52 overflow-hidden rounded-xl border border-line bg-surface py-1 shadow-2xl shadow-black/60"
		style="left: {menu.x}px; top: {menu.y}px"
		role="menu"
		transition:fly={{ y: -4, duration: 120 }}
	>
		<p class="truncate border-b border-line px-3 py-2 text-xs text-muted">{target.username}</p>

		<button
			type="button"
			role="menuitem"
			onclick={() => startAdding(target)}
			class="flex w-full items-center gap-3 px-3 py-2 text-sm transition-colors hover:bg-white/5 pointer-coarse:py-3"
		>
			<Plus class="h-4 w-4 text-muted" />
			Add points
		</button>

		{#if target.terminated}
			<button
				type="button"
				role="menuitem"
				disabled={!target.canReinstate}
				title={target.reinstateReason || undefined}
				onclick={() => {
					menu = null;
					reinstating = target;
				}}
				class="flex w-full items-center gap-3 px-3 py-2 text-left text-sm text-green-300 transition-colors hover:bg-green-400/10 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent pointer-coarse:py-3"
			>
				<RotateCcw class="h-4 w-4 shrink-0" />
				Reinstate
			</button>
		{:else}
			<button
				type="button"
				role="menuitem"
				disabled={!target.canTerminate}
				title={target.protectedReason || undefined}
				onclick={() => {
					menu = null;
					confirming = target;
				}}
				class="flex w-full items-center gap-3 px-3 py-2 text-left text-sm text-red-300 transition-colors hover:bg-red-400/10 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent pointer-coarse:py-3"
			>
				<Gavel class="h-4 w-4 shrink-0" />
				Terminate
			</button>
		{/if}

		{#if target.terminated ? !target.canReinstate : !target.canTerminate}
			<p class="border-t border-line px-3 py-2 text-xs text-muted">
				{target.terminated ? target.reinstateReason : target.protectedReason}
			</p>
		{/if}
	</div>
{/if}

{#if adding}
	{@const member = adding}
	<Modal
		title="Add points to {member.username}"
		description="Each point counts toward their standing like a missed wave, and is announced with your reason."
		width="max-w-md"
		onclose={() => running === '' && (adding = null)}
	>
		<form
			id="add-points"
			method="POST"
			action="?/add"
			class="flex flex-col gap-4"
			use:enhance={() => {
				const finish = control(
					member.userId,
					`${count} ${count === 1 ? 'point' : 'points'} added to ${member.username}.`
				);
				return async (outcome) => {
					if (outcome.result.type !== 'failure') adding = null;
					await finish(outcome);
				};
			}}
		>
			<input type="hidden" name="userId" value={member.userId} />

			<label class="flex flex-col gap-1.5 text-sm font-medium">
				Points
				<input name="count" type="number" min="1" max="10" bind:value={count} class={shell} />
			</label>

			<label class="flex flex-col gap-1.5 text-sm font-medium">
				Reason
				<textarea
					name="reason"
					rows="3"
					maxlength="300"
					bind:value={note}
					placeholder="Why are you adding these points?"
					class={shell}></textarea>
			</label>

			<p class="text-sm text-muted">
				They have {member.points}
				{member.points === 1 ? 'point' : 'points'} now, so this takes them to
				<span class="font-semibold text-white">{member.points + (Number(count) || 0)}</span>.
				{#if !member.terminated && member.points + (Number(count) || 0) >= data.thresholds.termination}
					That reaches the termination threshold.
				{/if}
			</p>
		</form>

		{#snippet footer()}
			<button
				type="button"
				onclick={() => (adding = null)}
				disabled={running !== ''}
				class="rounded-lg border border-line px-4 py-2 text-sm font-semibold text-muted transition-colors hover:bg-white/5 hover:text-white disabled:cursor-not-allowed disabled:opacity-60 pointer-coarse:py-3"
			>
				Cancel
			</button>

			<button
				type="submit"
				form="add-points"
				disabled={running !== '' || !note.trim() || count < 1 || count > 10}
				class="flex items-center gap-1.5 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-bg transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-60 pointer-coarse:py-3"
			>
				<Plus class="h-4 w-4" />
				{running !== '' ? 'Adding...' : 'Add points'}
			</button>
		{/snippet}
	</Modal>
{/if}

{#if confirming}
	{@const member = confirming}
	<Modal
		title="Terminate {member.username}?"
		description="They are given the termination role and it is announced. This does not add or remove points."
		width="max-w-md"
		onclose={() => (confirming = null)}
	>
		<p class="text-sm text-muted">
			{#if data.stripRoles}
				Their staff roles will be removed. Voiding a point later does not put them back.
			{:else}
				Their staff roles are left alone, because removing them is turned off in the Shift Waves
				settings.
			{/if}
		</p>

		{#snippet footer()}
			<button
				type="button"
				onclick={() => (confirming = null)}
				class="rounded-lg border border-line px-4 py-2 text-sm font-semibold text-muted transition-colors hover:bg-white/5 hover:text-white pointer-coarse:py-3"
			>
				Cancel
			</button>

			<form
				method="POST"
				action="?/terminate"
				use:enhance={() => {
					const finish = control(member.userId, `${member.username} terminated.`);
					return async (outcome) => {
						confirming = null;
						await finish(outcome);
					};
				}}
			>
				<input type="hidden" name="userId" value={member.userId} />
				<button
					type="submit"
					disabled={running !== ''}
					class="flex items-center gap-1.5 rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-2 text-sm font-semibold text-red-300 transition-colors hover:bg-red-400/20 disabled:cursor-not-allowed disabled:opacity-60 pointer-coarse:py-3"
				>
					<Gavel class="h-4 w-4" />
					Terminate
				</button>
			</form>
		{/snippet}
	</Modal>
{/if}

{#if reinstating}
	{@const member = reinstating}
	<Modal
		title="Reinstate {member.username}?"
		description="Their termination is lifted and it is announced. Their points are kept."
		width="max-w-md"
		onclose={() => (reinstating = null)}
	>
		<p class="text-sm text-muted">
			The roles their termination removed are put back, and the termination role is taken off. If
			the termination removed nothing, no roles change.
		</p>

		{#snippet footer()}
			<button
				type="button"
				onclick={() => (reinstating = null)}
				class="rounded-lg border border-line px-4 py-2 text-sm font-semibold text-muted transition-colors hover:bg-white/5 hover:text-white pointer-coarse:py-3"
			>
				Cancel
			</button>

			<form
				method="POST"
				action="?/reinstate"
				use:enhance={() => {
					const finish = control(member.userId, `${member.username} reinstated.`);
					return async (outcome) => {
						reinstating = null;
						await finish(outcome);
					};
				}}
			>
				<input type="hidden" name="userId" value={member.userId} />
				<button
					type="submit"
					disabled={running !== ''}
					class="flex items-center gap-1.5 rounded-lg border border-green-400/30 bg-green-400/10 px-4 py-2 text-sm font-semibold text-green-300 transition-colors hover:bg-green-400/20 disabled:cursor-not-allowed disabled:opacity-60 pointer-coarse:py-3"
				>
					<RotateCcw class="h-4 w-4" />
					Reinstate
				</button>
			</form>
		{/snippet}
	</Modal>
{/if}
