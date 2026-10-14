<script lang="ts">
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import RecordItem from '$lib/components/departments/RecordItem.svelte';
	import Modal from '$lib/components/Modal.svelte';
	import Input from '$lib/components/settings/Input.svelte';
	import Select from '$lib/components/settings/Select.svelte';
	import { departmentHref, type DepartmentRecord } from '$lib/departments';
	import { toast } from '$lib/toast.svelte';
	import type { PageData } from './$types';

	type Pending =
		| { action: 'rank'; choice: string; reason: string }
		| { action: 'infract'; choice: string; reason: string }
		| { action: 'revoke' | 'appeal'; record: DepartmentRecord; reason: string }
		| { action: 'decide'; record: DepartmentRecord; accept: boolean; reason: string };

	let { data }: { data: PageData } = $props();

	const department = $derived(data.department);
	const member = $derived(data.member);
	const self = $derived(member.user_id === data.me);
	const can = (key: string) => department.permissions.includes(key);

	const rankOptions = $derived(data.ranks.map((rank) => ({ value: rank.id, label: rank.name })));
	const typeOptions = $derived(data.types.map((entry) => ({ value: entry.id, label: entry.name })));

	let pending = $state<Pending | null>(null);
	let running = $state(false);

	const titles: Record<Pending['action'], string> = {
		rank: 'Change rank',
		infract: 'Give an infraction',
		revoke: 'Revoke infraction',
		appeal: 'Appeal infraction',
		decide: 'Decide appeal'
	};

	const ready = $derived(
		!!pending && pending.reason.trim().length > 0 && (!('choice' in pending) || !!pending.choice)
	);

	function submit() {
		running = true;

		return async ({ result }: { result: { type: string; data?: Record<string, unknown> } }) => {
			running = false;

			if (result.type === 'failure') {
				toast(String(result.data?.message ?? 'That did not work.'), 'error');
				return;
			}

			pending = null;
			await invalidateAll();
			toast('Done.', 'success');
		};
	}
</script>

<svelte:head><title>{member.name} - {department.name} - CSRP Moderation</title></svelte:head>

<a
	href={departmentHref(page.url, `${department.id}/members`)}
	class="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-white"
>
	<ArrowLeft class="h-4 w-4" />
	Members
</a>

<div class="mt-4 flex flex-wrap items-center gap-4">
	<img src={member.avatar_url} alt="" class="h-14 w-14 rounded-full" />
	<div class="min-w-0 flex-1">
		<h2 class="truncate text-2xl font-bold">{member.name}</h2>
		<p class="text-sm text-muted">
			{member.rank_name || 'No rank'}
			{#if member.callsign}· <span class="font-mono">{member.callsign}</span>{/if}
			· @{member.username}
		</p>
	</div>

	<div class="flex flex-wrap gap-2">
		{#if can('promotions.manage') && !self && rankOptions.length}
			<button
				type="button"
				onclick={() => (pending = { action: 'rank', choice: '', reason: '' })}
				class="rounded-lg border border-line px-4 py-2 text-sm font-semibold transition-colors hover:bg-white/5"
			>
				Change rank
			</button>
		{/if}
		{#if can('infractions.manage') && !self && typeOptions.length}
			<button
				type="button"
				onclick={() => (pending = { action: 'infract', choice: '', reason: '' })}
				class="rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-2 text-sm font-semibold text-red-300 transition-colors hover:bg-red-400/20"
			>
				Infract
			</button>
		{/if}
	</div>
</div>

{#if can('infractions.manage') && !self && !typeOptions.length}
	<p class="mt-4 text-sm text-muted">Add infraction types in Settings to start infracting.</p>
{/if}

<div class="mt-8 overflow-hidden rounded-xl border border-line bg-surface">
	<p class="border-b border-line px-5 py-3 text-sm font-semibold">Record</p>
	{#if !data.records.length}
		<p class="px-5 py-10 text-center text-sm text-muted">No promotions or infractions yet.</p>
	{:else}
		<ul class="divide-y divide-line">
			{#each data.records as record (record.id)}
				<li>
					<RecordItem {record}>
						{#snippet actions()}
							{#if record.kind === 'infraction' && !record.revoked}
								{#if self && !record.appeal}
									<button
										type="button"
										onclick={() => (pending = { action: 'appeal', record, reason: '' })}
										class="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-white/5"
									>
										Appeal
									</button>
								{/if}
								{#if !self && can('appeals.manage') && record.appeal?.status === 'pending'}
									<button
										type="button"
										onclick={() =>
											(pending = { action: 'decide', record, accept: true, reason: '' })}
										class="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-white/5"
									>
										Decide appeal
									</button>
								{/if}
								{#if !self && can('infractions.manage')}
									<button
										type="button"
										onclick={() => (pending = { action: 'revoke', record, reason: '' })}
										class="rounded-lg border border-line px-3 py-1.5 text-xs text-muted transition-colors hover:bg-white/5 hover:text-white"
									>
										Revoke
									</button>
								{/if}
							{/if}
						{/snippet}
					</RecordItem>
				</li>
			{/each}
		</ul>
	{/if}
</div>

{#if pending}
	{@const entry = pending}
	<Modal title={titles[entry.action]} width="max-w-md" onclose={() => (pending = null)}>
		<div class="flex flex-col gap-4">
			{#if entry.action === 'rank'}
				<Select
					options={rankOptions}
					bind:value={entry.choice}
					placeholder="New rank"
					label="New rank"
				/>
			{:else if entry.action === 'infract'}
				<Select
					options={typeOptions}
					bind:value={entry.choice}
					placeholder="Infraction type"
					label="Infraction type"
				/>
			{:else if entry.action === 'decide'}
				<p class="text-sm break-words whitespace-pre-line text-muted">
					{entry.record.appeal?.reason}
				</p>
				<div class="grid grid-cols-2 gap-2">
					{#each [true, false] as option (option)}
						<button
							type="button"
							onclick={() => (entry.accept = option)}
							class="rounded-lg border px-3 py-2 text-sm font-semibold transition-colors {entry.accept ===
							option
								? option
									? 'border-green-400/40 bg-green-400/15 text-green-300'
									: 'border-red-400/40 bg-red-400/15 text-red-300'
								: 'border-line text-muted hover:bg-white/5'}"
						>
							{option ? 'Accept and revoke' : 'Deny'}
						</button>
					{/each}
				</div>
			{/if}

			<Input
				bind:value={entry.reason}
				rows={3}
				maxlength={1000}
				placeholder={entry.action === 'appeal' ? 'Why should it be revoked?' : 'Reason'}
				label="Reason"
			/>
		</div>

		{#snippet footer()}
			<button
				type="button"
				onclick={() => (pending = null)}
				class="rounded-lg border border-line px-4 py-2 text-sm font-semibold text-muted transition-colors hover:bg-white/5 hover:text-white"
			>
				Cancel
			</button>
			<form method="POST" action="?/{entry.action}" use:enhance={submit}>
				<input type="hidden" name="reason" value={entry.reason} />
				{#if entry.action === 'rank'}
					<input type="hidden" name="rankId" value={entry.choice} />
				{:else if entry.action === 'infract'}
					<input type="hidden" name="typeId" value={entry.choice} />
				{:else}
					<input type="hidden" name="recordId" value={entry.record.id} />
				{/if}
				{#if entry.action === 'decide'}
					<input type="hidden" name="accept" value={entry.accept ? '1' : '0'} />
				{/if}
				<button
					type="submit"
					disabled={!ready || running}
					class="rounded-lg bg-white px-5 py-2 text-sm font-semibold text-bg transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-60"
				>
					{running ? 'Working...' : 'Confirm'}
				</button>
			</form>
		{/snippet}
	</Modal>
{/if}
