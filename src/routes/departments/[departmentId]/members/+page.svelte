<script lang="ts">
	import Search from '@lucide/svelte/icons/search';
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import Modal from '$lib/components/Modal.svelte';
	import Input from '$lib/components/settings/Input.svelte';
	import { page } from '$app/state';
	import { departmentHref, recordManagers, type DepartmentMember } from '$lib/departments';
	import { toast } from '$lib/toast.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const department = $derived(data.department);
	const canAssign = $derived(department.permissions.includes('callsigns.manage'));
	const canRecords = $derived(recordManagers.some((key) => department.permissions.includes(key)));
	const mine = $derived(data.members.find((member) => member.user_id === data.me));

	let query = $state('');
	let running = $state('');
	let editing = $state<{ member: DepartmentMember; callsign: string } | null>(null);
	let requesting = $state<{ callsign: string } | null>(null);

	const requests = $derived(data.members.filter((member) => member.requested));
	const shown = $derived(
		data.members.filter((member) => {
			const needle = query.trim().toLowerCase();
			if (!needle) return true;
			return [member.name, member.username, member.callsign, member.rank_name].some((value) =>
				value.toLowerCase().includes(needle)
			);
		})
	);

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
</script>

<svelte:head><title>Members - {department.name} - CSRP Moderation</title></svelte:head>

{#if canAssign && requests.length}
	<section class="mb-6 overflow-hidden rounded-xl border border-yellow-400/25 bg-yellow-400/5">
		<p class="border-b border-yellow-400/20 px-5 py-3 text-sm font-semibold text-yellow-200">
			Callsign requests ({requests.length})
		</p>
		<ul class="divide-y divide-line">
			{#each requests as member (member.user_id)}
				<li class="flex flex-wrap items-center gap-3 px-5 py-3">
					<img src={member.avatar_url} alt="" class="h-8 w-8 rounded-full" />
					<div class="min-w-0 flex-1">
						<p class="truncate text-sm font-medium">{member.name}</p>
						<p class="text-xs text-muted">
							Wants <span class="font-mono text-white">{member.requested}</span>
							{#if member.callsign}, has <span class="font-mono">{member.callsign}</span>{/if}
						</p>
					</div>
					<form
						method="POST"
						action="?/assign"
						use:enhance={() => control('assign', `${member.requested} given to ${member.name}.`)}
					>
						<input type="hidden" name="userId" value={member.user_id} />
						<input type="hidden" name="callsign" value={member.requested} />
						<button
							type="submit"
							disabled={running !== ''}
							class="rounded-lg border border-green-400/30 bg-green-400/10 px-3 py-1.5 text-sm font-semibold text-green-300 transition-colors hover:bg-green-400/20 disabled:opacity-60"
						>
							Approve
						</button>
					</form>
					<form
						method="POST"
						action="?/deny"
						use:enhance={() => control('deny', 'Request denied.')}
					>
						<input type="hidden" name="userId" value={member.user_id} />
						<button
							type="submit"
							disabled={running !== ''}
							class="rounded-lg border border-line px-3 py-1.5 text-sm text-muted transition-colors hover:bg-white/5 hover:text-white disabled:opacity-60"
						>
							Deny
						</button>
					</form>
				</li>
			{/each}
		</ul>
	</section>
{/if}

<div class="flex flex-wrap items-center gap-3">
	<label
		class="flex min-w-60 flex-1 items-center gap-2 rounded-lg border border-line bg-surface px-3 py-2"
	>
		<Search class="h-4 w-4 text-muted" />
		<input
			bind:value={query}
			placeholder="Search members, ranks or callsigns"
			class="w-full bg-transparent text-sm outline-none placeholder:text-muted"
		/>
	</label>

	{#if mine}
		<a
			href={departmentHref(page.url, `${department.id}/members/${mine.user_id}`)}
			class="rounded-lg border border-line px-4 py-2 text-sm font-semibold transition-colors hover:bg-white/5"
		>
			Your record
		</a>
		<button
			type="button"
			onclick={() => (requesting = { callsign: mine.requested })}
			class="rounded-lg border border-line px-4 py-2 text-sm font-semibold transition-colors hover:bg-white/5"
		>
			{mine.requested ? `Requested ${mine.requested}` : 'Request a callsign'}
		</button>
	{/if}
</div>

<div class="mt-4 overflow-hidden rounded-xl border border-line bg-surface">
	{#if !data.members.length}
		<p class="px-6 py-12 text-center text-sm text-muted">
			Nobody holds one of the department's rank roles yet.
		</p>
	{:else if !shown.length}
		<p class="px-6 py-12 text-center text-sm text-muted">No members match that search.</p>
	{:else}
		<ul class="divide-y divide-line">
			{#each shown as member (member.user_id)}
				<li class="flex items-center gap-3 px-5 py-3">
					<img src={member.avatar_url} alt="" class="h-8 w-8 shrink-0 rounded-full" />
					<div class="min-w-0 flex-1">
						{#if canRecords || member.user_id === data.me}
							<a
								href={departmentHref(page.url, `${department.id}/members/${member.user_id}`)}
								class="block truncate text-sm font-medium hover:underline"
							>
								{member.name}
							</a>
						{:else}
							<p class="truncate text-sm font-medium">{member.name}</p>
						{/if}
						<p class="truncate text-xs text-muted">
							{member.rank_name || 'No rank'} · @{member.username}
						</p>
					</div>
					<span
						class="rounded-md border border-line px-2 py-0.5 font-mono text-xs {member.callsign
							? 'bg-white/5'
							: 'text-muted'}"
					>
						{member.callsign || 'No callsign'}
					</span>
					{#if canAssign}
						<button
							type="button"
							onclick={() => (editing = { member, callsign: member.callsign })}
							class="rounded-lg border border-line px-3 py-1.5 text-sm text-muted transition-colors hover:bg-white/5 hover:text-white"
						>
							Edit
						</button>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
</div>

{#if editing}
	{@const entry = editing}
	<Modal
		title="Callsign for {entry.member.name}"
		description="Leave it empty to take their callsign away. Two members cannot share one."
		width="max-w-md"
		onclose={() => (editing = null)}
	>
		<Input bind:value={entry.callsign} maxlength={16} placeholder="1A-12" label="Callsign" />

		{#snippet footer()}
			<button
				type="button"
				onclick={() => (editing = null)}
				class="rounded-lg border border-line px-4 py-2 text-sm font-semibold text-muted transition-colors hover:bg-white/5 hover:text-white"
			>
				Cancel
			</button>
			<form
				method="POST"
				action="?/assign"
				use:enhance={() => control('assign', 'Callsign saved.', () => (editing = null))}
			>
				<input type="hidden" name="userId" value={entry.member.user_id} />
				<input type="hidden" name="callsign" value={entry.callsign} />
				<button
					type="submit"
					disabled={running !== ''}
					class="rounded-lg bg-white px-5 py-2 text-sm font-semibold text-bg transition-opacity hover:opacity-85 disabled:opacity-60"
				>
					Save
				</button>
			</form>
		{/snippet}
	</Modal>
{/if}

{#if requesting}
	{@const entry = requesting}
	<Modal
		title="Request a callsign"
		description="The department's callsign managers see your request and can approve it."
		width="max-w-md"
		onclose={() => (requesting = null)}
	>
		<Input bind:value={entry.callsign} maxlength={16} placeholder="1A-12" label="Callsign" />

		{#snippet footer()}
			<button
				type="button"
				onclick={() => (requesting = null)}
				class="rounded-lg border border-line px-4 py-2 text-sm font-semibold text-muted transition-colors hover:bg-white/5 hover:text-white"
			>
				Cancel
			</button>
			<form
				method="POST"
				action="?/request"
				use:enhance={() => control('request', 'Request sent.', () => (requesting = null))}
			>
				<input type="hidden" name="callsign" value={entry.callsign} />
				<button
					type="submit"
					disabled={running !== '' || !entry.callsign.trim()}
					class="rounded-lg bg-white px-5 py-2 text-sm font-semibold text-bg transition-opacity hover:opacity-85 disabled:opacity-60"
				>
					Send request
				</button>
			</form>
		{/snippet}
	</Modal>
{/if}
