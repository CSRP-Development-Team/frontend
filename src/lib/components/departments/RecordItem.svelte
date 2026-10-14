<script lang="ts">
	import type { Snippet } from 'svelte';
	import { formatDateTime } from '$lib/datetime';
	import type { DepartmentRecord } from '$lib/departments';

	let {
		record,
		showMember = false,
		actions
	}: {
		record: DepartmentRecord;
		showMember?: boolean;
		actions?: Snippet;
	} = $props();

	const tone = $derived(
		record.kind === 'promotion'
			? 'border-green-400/25 bg-green-400/10 text-green-400'
			: record.kind === 'demotion'
				? 'border-orange-400/25 bg-orange-400/10 text-orange-400'
				: 'border-red-400/25 bg-red-400/10 text-red-400'
	);

	const label = $derived(
		record.kind === 'promotion'
			? 'Promotion'
			: record.kind === 'demotion'
				? 'Demotion'
				: record.type_name || 'Infraction'
	);
</script>

<div class="flex flex-wrap items-start gap-3 px-5 py-4 {record.revoked ? 'opacity-60' : ''}">
	{#if showMember}
		<img src={record.avatar_url} alt="" class="h-8 w-8 shrink-0 rounded-full" />
	{/if}

	<div class="min-w-0 flex-1">
		<div class="flex flex-wrap items-center gap-2">
			<span class="rounded-full border px-2 py-0.5 text-[11px] font-semibold {tone}">{label}</span>
			<span class="font-mono text-xs text-muted">#{record.number}</span>
			{#if showMember}
				<span class="truncate text-sm font-medium">{record.name}</span>
			{/if}
			{#if record.revoked}
				<span class="text-xs text-muted">Revoked</span>
			{:else if record.appeal?.status === 'pending'}
				<span class="text-xs text-yellow-400">Appeal pending</span>
			{:else if record.appeal?.status === 'denied'}
				<span class="text-xs text-muted">Appeal denied</span>
			{/if}
		</div>

		{#if record.kind !== 'infraction'}
			<p class="mt-1.5 text-sm">
				{record.from_rank || 'No rank'} to <span class="font-semibold">{record.to_rank}</span>
			</p>
		{/if}
		<p class="mt-1 text-sm break-words whitespace-pre-line text-muted">{record.reason}</p>

		{#if record.appeal}
			<div class="mt-2 rounded-lg border border-line bg-bg px-3 py-2 text-sm">
				<p class="text-xs text-muted">Appeal</p>
				<p class="break-words whitespace-pre-line">{record.appeal.reason}</p>
				{#if record.appeal.decision_reason}
					<p class="mt-1 text-xs text-muted">
						{record.appeal.status === 'accepted' ? 'Accepted' : 'Denied'}: {record.appeal
							.decision_reason}
					</p>
				{/if}
			</div>
		{/if}

		{#if record.revoked && record.revoke_reason && !record.appeal}
			<p class="mt-1 text-xs text-muted">Revoked: {record.revoke_reason}</p>
		{/if}

		<p class="mt-2 text-xs text-muted">
			{record.issued_by_name} · {formatDateTime(record.issued_at * 1000)}
		</p>
	</div>

	{#if actions}
		<div class="flex shrink-0 flex-wrap gap-2">{@render actions()}</div>
	{/if}
</div>
