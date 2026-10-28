<script lang="ts">
	import Search from '@lucide/svelte/icons/search';
	import ResponseCard from './ResponseCard.svelte';
	import { invalidateAll } from '$app/navigation';
	import Pager from '$lib/components/Pager.svelte';
	import Card from '$lib/components/settings/Card.svelte';
	import Select from '$lib/components/settings/Select.svelte';
	import type { ApplicationForm, ApplicationResponse } from '$lib/applications';

	let {
		applications,
		responses
	}: {
		applications: ApplicationForm[];
		responses: ApplicationResponse[];
	} = $props();

	const shell =
		'min-h-10 w-full rounded-lg border border-line bg-white/5 pointer-coarse:min-h-11 py-2 pr-3 pl-10 text-sm placeholder:text-muted focus:border-white/25 focus:ring-0';

	const perPage = 20;

	const statuses = [
		{ value: 'decided', label: 'Decided' },
		{ value: 'approved', label: 'Approved' },
		{ value: 'denied', label: 'Denied' },
		{ value: 'unreviewed', label: 'Pending' },
		{ value: 'staged', label: 'Staged' },
		{ value: 'all', label: 'Every response' }
	];

	const sorts = [
		{ value: 'decided', label: 'Latest decision' },
		{ value: 'newest', label: 'Newest first' },
		{ value: 'oldest', label: 'Oldest first' }
	];

	let status = $state('decided');
	let sort = $state('decided');
	let form = $state('');
	let reviewer = $state('');
	let query = $state('');
	let open = $state('');
	let page = $state(1);

	const forms = $derived(new Map(applications.map((entry) => [entry.id, entry])));

	const formOptions = $derived([
		{ value: '', label: 'Every application' },
		...applications.map((entry) => ({ value: entry.id, label: entry.title || 'Untitled' }))
	]);

	const reviewerOptions = $derived([
		{ value: '', label: 'Any reviewer' },
		...[
			...new Map(
				responses.flatMap((entry) =>
					entry.reviewedBy ? [[entry.reviewedBy.discordID, entry.reviewedBy.username] as const] : []
				)
			)
		]
			.toSorted((first, second) => first[1].localeCompare(second[1]))
			.map(([value, label]) => ({ value, label }))
	]);

	const decided = $derived(responses.filter((entry) => entry.reviewStatus !== 'unreviewed'));
	const approved = $derived(decided.filter((entry) => entry.reviewStatus === 'approved').length);

	const stats = $derived([
		{ label: 'Decided', value: String(decided.length) },
		{ label: 'Approved', value: String(approved) },
		{ label: 'Denied', value: String(decided.length - approved) },
		{ label: 'Pending', value: String(responses.length - decided.length) },
		{
			label: 'Approval rate',
			value: decided.length ? `${Math.round((approved / decided.length) * 100)}%` : '-'
		}
	]);

	function submitted(entry: ApplicationResponse): number {
		const parsed = Date.parse(entry.submittedAt);
		return Number.isFinite(parsed) ? parsed / 1000 : 0;
	}

	function matches(entry: ApplicationResponse, term: string): boolean {
		return [
			entry.username,
			entry.discordID,
			entry.reason,
			entry.reviewedBy?.username ?? '',
			entry.roblox?.username ?? '',
			...entry.comments.map((comment) => comment.content)
		].some((value) => value.toLowerCase().includes(term));
	}

	const visible = $derived.by(() => {
		const term = query.trim().toLowerCase();

		const filtered = responses.filter((entry) => {
			if (form && entry.applicationID !== form) return false;
			if (reviewer && entry.reviewedBy?.discordID !== reviewer) return false;
			if (status === 'decided' && entry.reviewStatus === 'unreviewed') return false;
			if (status === 'staged' && !entry.staged) return false;
			if (!['all', 'decided', 'staged'].includes(status) && entry.reviewStatus !== status) {
				return false;
			}

			return !term || matches(entry, term);
		});

		return filtered.toSorted((first, second) => {
			if (sort === 'decided') {
				return (second.reviewedAt || submitted(second)) - (first.reviewedAt || submitted(first));
			}
			return sort === 'oldest'
				? submitted(first) - submitted(second)
				: submitted(second) - submitted(first);
		});
	});

	const shown = $derived(visible.slice((page - 1) * perPage, page * perPage));

	$effect(() => {
		void [status, sort, form, reviewer, query];
		page = 1;
	});
</script>

<div class="flex flex-col gap-6">
	<Card
		title="History"
		description={applications.length > 1
			? "Past responses across every application you review, with the decision, the reason, who made it and the reviewers' comments."
			: "Past responses to this application, with the decision, the reason, who made it and the reviewers' comments."}
	>
		<div class="flex flex-wrap gap-3 border-b border-line px-6 py-5">
			{#each stats as stat (stat.label)}
				<div class="min-w-32 flex-1 rounded-lg border border-line bg-white/2 px-4 py-3">
					<p class="text-xs text-muted">{stat.label}</p>
					<p class="mt-1 text-xl font-semibold">{stat.value}</p>
				</div>
			{/each}
		</div>

		<div class="flex flex-col gap-3 px-6 py-5">
			<div class="relative min-w-0">
				<Search
					class="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-muted"
				/>
				<input
					bind:value={query}
					placeholder="Search applicants, reviewers, reasons and comments"
					aria-label="Search history"
					class={shell}
				/>
			</div>

			<div class="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
				{#if applications.length > 1}
					<Select options={formOptions} bind:value={form} placeholder="Every application" />
				{/if}
				<Select options={statuses} bind:value={status} placeholder="Decided" />
				<Select options={reviewerOptions} bind:value={reviewer} placeholder="Any reviewer" />
				<Select options={sorts} bind:value={sort} placeholder="Latest decision" />
			</div>
		</div>

		<Pager total={visible.length} {perPage} bind:page label="responses" />
	</Card>

	{#each shown as response (response.responseID)}
		{@const application = forms.get(response.applicationID)}
		{#if application}
			<ResponseCard
				{response}
				{application}
				source={application.title || 'Untitled'}
				expanded={open === response.responseID}
				ontoggle={() => (open = open === response.responseID ? '' : response.responseID)}
				onchanged={() => invalidateAll()}
			/>
		{/if}
	{:else}
		<p class="rounded-xl border border-line bg-surface px-6 py-10 text-center text-sm text-muted">
			{responses.length ? 'Nothing matches those filters.' : 'No responses yet.'}
		</p>
	{/each}
</div>
