<script lang="ts">
	import Building2 from '@lucide/svelte/icons/building-2';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import Link2 from '@lucide/svelte/icons/link-2';
	import Pencil from '@lucide/svelte/icons/pencil';
	import Plus from '@lucide/svelte/icons/plus';
	import Trash2 from '@lucide/svelte/icons/trash-2';
	import Unlink from '@lucide/svelte/icons/unlink';
	import { enhance } from '$app/forms';
	import { invalidateAll } from '$app/navigation';
	import DetailsFields from '$lib/components/departments/DetailsFields.svelte';
	import Modal from '$lib/components/Modal.svelte';
	import Callout from '$lib/components/settings/Callout.svelte';
	import Card from '$lib/components/settings/Card.svelte';
	import PageHeader from '$lib/components/settings/PageHeader.svelte';
	import { initials, type Department, type DepartmentDetails } from '$lib/departments';
	import { toast } from '$lib/toast.svelte';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	let running = $state('');
	let editing = $state<{ id: string; details: DepartmentDetails } | null>(null);
	let linking = $state<Department | null>(null);
	let removing = $state<Department | null>(null);
	let unlinking = $state<Department | null>(null);

	const valid = $derived(!!editing && editing.details.name.trim().length >= 2);

	function create() {
		editing = { id: '', details: { name: '', short_name: '', colour: '#3b82f6', team: '' } };
	}

	function edit(department: Department) {
		editing = {
			id: department.id,
			details: {
				name: department.name,
				short_name: department.shortName,
				colour: department.colour,
				team: department.team
			}
		};
	}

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

	function dashboardUrl(department: Department): string {
		return `${data.siteUrl}/${department.id}`;
	}
</script>

<svelte:head><title>Departments - CSRP Moderation</title></svelte:head>

<PageHeader
	description="Give each department its own Discord server, ranks and dashboard. Your management always has full access to every department here."
/>

<div class="mt-8 flex flex-col gap-6">
	<Card title="Departments" description="Each one is linked to its own Discord server.">
		{#snippet action()}
			<button
				type="button"
				onclick={create}
				class="flex items-center gap-2 rounded-lg bg-white px-4 py-2 text-sm font-semibold text-bg transition-opacity hover:opacity-85 pointer-coarse:py-3"
			>
				<Plus class="h-4 w-4" />
				Add
			</button>
		{/snippet}

		{#if !data.departments.length}
			<div class="px-6 py-10 text-center">
				<div
					class="mx-auto flex h-11 w-11 items-center justify-center rounded-xl border border-line bg-white/5"
				>
					<Building2 class="h-5 w-5 text-muted" />
				</div>
				<p class="mt-4 font-medium">No departments yet</p>
				<p class="mx-auto mt-1 max-w-96 text-sm text-muted">
					Add a department, then link its Discord server. Its ranks and who can manage it are set up
					on the department dashboard.
				</p>
				<button
					type="button"
					onclick={create}
					class="mt-5 inline-flex items-center gap-2 rounded-lg border border-line bg-white/5 px-4 py-2 text-sm font-semibold transition-colors hover:bg-white/10 pointer-coarse:py-3"
				>
					<Plus class="h-4 w-4" />
					Add department
				</button>
			</div>
		{:else}
			<ul class="divide-y divide-line">
				{#each data.departments as department (department.id)}
					<li class="flex flex-wrap items-center gap-4 px-6 py-4">
						<span
							class="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-xs font-bold text-white"
							style="background: {department.colour}"
						>
							{department.shortName.slice(0, 4) || initials(department.name)}
						</span>

						<div class="min-w-0 flex-1">
							<div class="flex flex-wrap items-center gap-2">
								<span class="truncate font-medium">{department.name}</span>
								{#if department.team}
									<span
										class="rounded-full border border-line bg-white/5 px-2 py-0.5 text-[11px] text-muted"
									>
										{department.team}
									</span>
								{/if}
							</div>

							{#if department.server}
								<p class="mt-1 flex items-center gap-1.5 truncate text-sm text-muted">
									{#if department.server.iconUrl}
										<img src={department.server.iconUrl} alt="" class="h-4 w-4 rounded-full" />
									{/if}
									{department.server.name || 'Linked server'}
									{#if department.server.members}
										<span>· {department.server.members.toLocaleString()} members</span>
									{/if}
									<span>· {department.ranks.length} ranks</span>
								</p>
							{:else}
								<p class="mt-1 text-sm text-yellow-400">No Discord server linked yet</p>
							{/if}
						</div>

						<div class="flex flex-wrap gap-2">
							{#if department.server}
								<a
									href={dashboardUrl(department)}
									target="_blank"
									rel="noopener"
									class="flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-sm text-muted transition-colors hover:bg-white/5 hover:text-white"
								>
									<ExternalLink class="h-4 w-4" />
									Open
								</a>
								<button
									type="button"
									onclick={() => (unlinking = department)}
									aria-label="Unlink {department.name}'s server"
									class="rounded-lg border border-line px-3 py-2 text-muted transition-colors hover:bg-white/5 hover:text-white"
								>
									<Unlink class="h-4 w-4" />
								</button>
							{:else}
								<button
									type="button"
									onclick={() => (linking = department)}
									class="flex items-center gap-1.5 rounded-lg border border-line px-3 py-2 text-sm text-muted transition-colors hover:bg-white/5 hover:text-white"
								>
									<Link2 class="h-4 w-4" />
									Link server
								</button>
							{/if}

							<button
								type="button"
								onclick={() => edit(department)}
								aria-label="Edit {department.name}"
								class="rounded-lg border border-line px-3 py-2 text-muted transition-colors hover:bg-white/5 hover:text-white"
							>
								<Pencil class="h-4 w-4" />
							</button>

							<button
								type="button"
								onclick={() => (removing = department)}
								aria-label="Delete {department.name}"
								class="rounded-lg border border-line px-3 py-2 text-muted transition-colors hover:bg-red-500/10 hover:text-red-400"
							>
								<Trash2 class="h-4 w-4" />
							</button>
						</div>
					</li>
				{/each}
			</ul>
		{/if}
	</Card>
</div>

{#if editing}
	{@const entry = editing}
	<Modal
		title={entry.id ? 'Edit department' : 'Add department'}
		description="Ranks and access are set up on the department's own dashboard once its server is linked."
		onclose={() => (editing = null)}
	>
		<DetailsFields bind:details={entry.details} teams={data.teams} />

		{#snippet footer()}
			<button
				type="button"
				onclick={() => (editing = null)}
				class="rounded-lg border border-line px-4 py-2 text-sm font-semibold text-muted transition-colors hover:bg-white/5 hover:text-white pointer-coarse:py-3"
			>
				Cancel
			</button>

			<form
				method="POST"
				action={entry.id ? '?/update' : '?/create'}
				use:enhance={() =>
					control(
						'details',
						entry.id ? 'Department saved.' : 'Department added.',
						() => (editing = null)
					)}
			>
				<input type="hidden" name="departmentId" value={entry.id} />
				<input type="hidden" name="name" value={entry.details.name} />
				<input type="hidden" name="short_name" value={entry.details.short_name} />
				<input type="hidden" name="colour" value={entry.details.colour} />
				<input type="hidden" name="team" value={entry.details.team} />
				<button
					type="submit"
					disabled={!valid || running !== ''}
					class="rounded-lg bg-white px-5 py-2 text-sm font-semibold text-bg transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-60 pointer-coarse:py-3"
				>
					{entry.id ? 'Save changes' : 'Add department'}
				</button>
			</form>
		{/snippet}
	</Modal>
{/if}

{#if linking}
	{@const department = linking}
	<Modal
		title="Link {department.name}'s server"
		description="Pick the department's own Discord server. CSRP Moderation has to be in it, and you have to be its management."
		onclose={() => (linking = null)}
	>
		{#await data.linkable}
			<p class="py-6 text-center text-sm text-muted">Finding your servers...</p>
		{:then servers}
			{#if !servers.length}
				<Callout tone="warning">
					No servers can be linked. Invite CSRP Moderation to the department's server and make sure
					you are management there, then try again.
				</Callout>
			{:else}
				<ul class="flex flex-col gap-2">
					{#each servers as server (server.id)}
						<li>
							<form
								method="POST"
								action="?/link"
								use:enhance={() =>
									control(server.id, `${server.name} linked.`, () => (linking = null))}
							>
								<input type="hidden" name="departmentId" value={department.id} />
								<input type="hidden" name="serverId" value={server.id} />
								<button
									type="submit"
									disabled={running !== ''}
									class="flex w-full items-center gap-3 rounded-lg border border-line bg-white/5 p-3 text-left transition-colors hover:bg-white/10 disabled:opacity-60"
								>
									{#if server.iconUrl}
										<img src={server.iconUrl} alt="" class="h-9 w-9 rounded-full" />
									{:else}
										<span
											class="flex h-9 w-9 items-center justify-center rounded-full bg-white/10 text-xs font-semibold"
										>
											{initials(server.name)}
										</span>
									{/if}
									<span class="min-w-0 flex-1 truncate font-medium">{server.name}</span>
									<Link2 class="h-4 w-4 text-muted" />
								</button>
							</form>
						</li>
					{/each}
				</ul>
			{/if}
		{/await}
	</Modal>
{/if}

{#if unlinking}
	{@const department = unlinking}
	<Modal
		title="Unlink {department.name}'s server?"
		description="Its ranks and access roles stay saved, but nobody can open the department dashboard through that server until it is linked again."
		width="max-w-md"
		onclose={() => (unlinking = null)}
	>
		<p class="text-sm text-muted">Your management can still open the department.</p>

		{#snippet footer()}
			<button
				type="button"
				onclick={() => (unlinking = null)}
				class="rounded-lg border border-line px-4 py-2 text-sm font-semibold text-muted transition-colors hover:bg-white/5 hover:text-white pointer-coarse:py-3"
			>
				Cancel
			</button>

			<form
				method="POST"
				action="?/unlink"
				use:enhance={() => control('unlink', 'Server unlinked.', () => (unlinking = null))}
			>
				<input type="hidden" name="departmentId" value={department.id} />
				<button
					type="submit"
					disabled={running !== ''}
					class="rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-2 text-sm font-semibold text-red-300 transition-colors hover:bg-red-400/20 disabled:opacity-60 pointer-coarse:py-3"
				>
					Unlink
				</button>
			</form>
		{/snippet}
	</Modal>
{/if}

{#if removing}
	{@const department = removing}
	<Modal
		title="Delete {department.name}?"
		description="Its ranks and access roles are deleted with it. This cannot be undone."
		width="max-w-md"
		onclose={() => (removing = null)}
	>
		<p class="text-sm text-muted">Nothing in the department's Discord server is changed.</p>

		{#snippet footer()}
			<button
				type="button"
				onclick={() => (removing = null)}
				class="rounded-lg border border-line px-4 py-2 text-sm font-semibold text-muted transition-colors hover:bg-white/5 hover:text-white pointer-coarse:py-3"
			>
				Cancel
			</button>

			<form
				method="POST"
				action="?/remove"
				use:enhance={() => control('remove', 'Department deleted.', () => (removing = null))}
			>
				<input type="hidden" name="departmentId" value={department.id} />
				<button
					type="submit"
					disabled={running !== ''}
					class="flex items-center gap-1.5 rounded-lg border border-red-400/30 bg-red-400/10 px-4 py-2 text-sm font-semibold text-red-300 transition-colors hover:bg-red-400/20 disabled:opacity-60 pointer-coarse:py-3"
				>
					<Trash2 class="h-4 w-4" />
					Delete
				</button>
			</form>
		{/snippet}
	</Modal>
{/if}
