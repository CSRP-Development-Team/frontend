<script lang="ts">
	import ArrowDown from '@lucide/svelte/icons/arrow-down';
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import ArrowUp from '@lucide/svelte/icons/arrow-up';
	import Plus from '@lucide/svelte/icons/plus';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import { page } from '$app/state';
	import DetailsFields from '$lib/components/departments/DetailsFields.svelte';
	import Card from '$lib/components/settings/Card.svelte';
	import Input from '$lib/components/settings/Input.svelte';
	import RoleSelect from '$lib/components/settings/RoleSelect.svelte';
	import SaveBar from '$lib/components/settings/SaveBar.svelte';
	import Switch from '$lib/components/Switch.svelte';
	import { departmentHref } from '$lib/departments';
	import { editable } from '$lib/settingsForm.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const form = editable(() => data.settings);

	const linked = $derived(!!data.department.guildId);
	const catalog = $derived(Object.entries(data.catalog));

	function addRank() {
		form.value.ranks = [...form.value.ranks, { id: crypto.randomUUID(), name: '', role_id: '' }];
	}

	function moveRank(index: number, by: number) {
		const ranks = [...form.value.ranks];
		const [rank] = ranks.splice(index, 1);
		ranks.splice(index + by, 0, rank);
		form.value.ranks = ranks;
	}

	function addAccessRole() {
		form.value.access_roles = [
			...form.value.access_roles,
			{ id: crypto.randomUUID(), name: '', role_ids: [], permissions: ['department.view'] }
		];
	}

	function toggle(entry: { permissions: string[] }, key: string, on: boolean) {
		entry.permissions = on
			? [...new Set([...entry.permissions, key])]
			: entry.permissions.filter((held) => held !== key);
	}
</script>

<svelte:head><title>Settings - {data.department.name} - CSRP Moderation</title></svelte:head>

<a
	href={departmentHref(page.url, data.department.id)}
	class="inline-flex items-center gap-1.5 text-sm text-muted transition-colors hover:text-white"
>
	<ArrowLeft class="h-4 w-4" />
	{data.department.name}
</a>

<h1 class="mt-3 text-3xl font-bold tracking-[-0.03em]">Settings</h1>
<p class="mt-2 max-w-2xl text-muted">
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
	{/if}
</div>

<SaveBar {form} guild={false} />
