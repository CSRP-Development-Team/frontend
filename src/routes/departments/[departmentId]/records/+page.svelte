<script lang="ts">
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import { page } from '$app/state';
	import RecordItem from '$lib/components/departments/RecordItem.svelte';
	import Modal from '$lib/components/Modal.svelte';
	import Input from '$lib/components/settings/Input.svelte';
	import { departmentHref, type DepartmentRecord } from '$lib/departments';
	import { toast } from '$lib/toast.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const department = $derived(data.department);
	const oldest = $derived(data.records.at(-1)?.issued_at ?? 0);

	let deciding = $state<{ record: DepartmentRecord; accept: boolean; reason: string } | null>(null);
	let running = $state(false);

	const memberHref = (userId: string) =>
		departmentHref(page.url, `${department.id}/members/${userId}`);
	const pageHref = (before: number) =>
		`${departmentHref(page.url, `${department.id}/records`)}${before ? `?before=${before}` : ''}`;

	function submit() {
		running = true;

		return async ({ result }: { result: { type: string; data?: Record<string, unknown> } }) => {
			running = false;

			if (result.type === 'failure') {
				toast(String(result.data?.message ?? 'That did not work.'), 'error');
				return;
			}

			deciding = null;
			await invalidateAll();
			toast('Appeal decided.', 'success');
		};
	}
</script>

<svelte:head><title>Records - {department.name} - CSRP Moderation</title></svelte:head>

{#if data.appeals.length}
	<section class="mb-6 overflow-hidden rounded-xl border border-yellow-400/25 bg-yellow-400/5">
		<p class="border-b border-yellow-400/20 px-5 py-3 text-sm font-semibold text-yellow-200">
			Appeals waiting ({data.appeals.length})
		</p>
		<ul class="divide-y divide-line">
			{#each data.appeals as record (record.id)}
				<li>
					<RecordItem {record} showMember>
						{#snippet actions()}
							<button
								type="button"
								onclick={() => (deciding = { record, accept: true, reason: '' })}
								class="rounded-lg border border-line px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-white/5"
							>
								Decide
							</button>
						{/snippet}
					</RecordItem>
				</li>
			{/each}
		</ul>
	</section>
{/if}

<div class="overflow-hidden rounded-xl border border-line bg-surface">
	<p class="border-b border-line px-5 py-3 text-sm font-semibold">
		{data.before ? 'Older records' : 'Recent records'}
	</p>
	{#if !data.records.length}
		<p class="px-5 py-10 text-center text-sm text-muted">No promotions or infractions yet.</p>
	{:else}
		<ul class="divide-y divide-line">
			{#each data.records as record (record.id)}
				<li>
					<RecordItem {record} showMember>
						{#snippet actions()}
							<a
								href={memberHref(record.user_id)}
								class="rounded-lg border border-line px-3 py-1.5 text-xs text-muted transition-colors hover:bg-white/5 hover:text-white"
							>
								Open
							</a>
						{/snippet}
					</RecordItem>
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
	{#if data.records.length >= 50}
		<a href={pageHref(oldest)} class="text-sm text-muted hover:text-white">Older</a>
	{/if}
</div>

{#if deciding}
	{@const entry = deciding}
	<Modal
		title="Appeal from {entry.record.name}"
		description="Accepting revokes the infraction and puts back the roles it took."
		width="max-w-md"
		onclose={() => (deciding = null)}
	>
		<p class="text-sm break-words whitespace-pre-line text-muted">{entry.record.appeal?.reason}</p>
		<div class="mt-4 grid grid-cols-2 gap-2">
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
		<div class="mt-4">
			<Input
				bind:value={entry.reason}
				rows={3}
				maxlength={1000}
				placeholder="Reason"
				label="Reason"
			/>
		</div>

		{#snippet footer()}
			<button
				type="button"
				onclick={() => (deciding = null)}
				class="rounded-lg border border-line px-4 py-2 text-sm font-semibold text-muted transition-colors hover:bg-white/5 hover:text-white"
			>
				Cancel
			</button>
			<form method="POST" action="?/decide" use:enhance={submit}>
				<input type="hidden" name="recordId" value={entry.record.id} />
				<input type="hidden" name="accept" value={entry.accept ? '1' : '0'} />
				<input type="hidden" name="reason" value={entry.reason} />
				<button
					type="submit"
					disabled={running || !entry.reason.trim()}
					class="rounded-lg bg-white px-5 py-2 text-sm font-semibold text-bg transition-opacity hover:opacity-85 disabled:opacity-60"
				>
					Confirm
				</button>
			</form>
		{/snippet}
	</Modal>
{/if}
