<script lang="ts">
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import LogOut from '@lucide/svelte/icons/log-out';
	import { fly } from 'svelte/transition';
	import { page } from '$app/state';
	import { departmentHref, initials } from '$lib/departments';
	import type { LayoutData } from './$types';

	let { data, children }: { data: LayoutData; children: import('svelte').Snippet } = $props();

	let user = $state<{ id: string; username: string; avatarUrl: string } | null>(null);
	let switching = $state(false);
	let shell = $state<HTMLDivElement>();

	$effect(() => {
		const incoming = Promise.resolve(
			page.data.user as { id: string; username: string; avatarUrl: string } | null
		);
		let active = true;

		incoming.then((value) => active && (user = value));

		return () => {
			active = false;
		};
	});

	const current = $derived(data.mine.find((entry) => entry.id === page.params.departmentId));
	const home = $derived(departmentHref(page.url));
</script>

<svelte:window
	onpointerdown={(event) => {
		if (switching && shell && !shell.contains(event.target as Node)) switching = false;
	}}
	onkeydown={(event) => event.key === 'Escape' && (switching = false)}
/>

<header class="sticky top-0 z-50 border-b border-line bg-bg/80 backdrop-blur-xl">
	<div class="mx-auto flex h-14 max-w-6xl items-center gap-3 px-4">
		<a href={home} class="flex shrink-0 items-center gap-2" aria-label="Departments">
			<img src="/branding/ERMred.svg" alt="" class="h-6 w-6" />
			<span class="hidden text-sm font-semibold sm:inline">Departments</span>
		</a>

		{#if data.mine.length}
			<span class="h-5 w-px bg-white/12"></span>

			<div class="relative min-w-0" bind:this={shell}>
				<button
					type="button"
					onclick={() => (switching = !switching)}
					aria-expanded={switching}
					class="flex max-w-full items-center gap-2 rounded-lg px-2 py-1.5 text-sm transition-colors hover:bg-white/5"
				>
					{#if current}
						<span class="h-2.5 w-2.5 shrink-0 rounded-full" style="background: {current.colour}"
						></span>
						<span class="truncate font-medium">{current.name}</span>
					{:else}
						<span class="text-muted">Pick a department</span>
					{/if}
					<ChevronDown class="h-4 w-4 shrink-0 text-muted" />
				</button>

				{#if switching}
					<div
						class="absolute top-full left-0 mt-2 w-72 max-w-[90vw] overflow-hidden rounded-xl border border-line bg-surface shadow-2xl shadow-black/60"
						transition:fly={{ y: -4, duration: 120 }}
					>
						{#each data.mine as entry (entry.id)}
							<a
								href={departmentHref(page.url, entry.id)}
								onclick={() => (switching = false)}
								class="flex items-center gap-3 px-4 py-3 text-sm transition-colors hover:bg-white/5"
							>
								<span
									class="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[10px] font-bold text-white"
									style="background: {entry.colour}"
								>
									{entry.shortName.slice(0, 4) || initials(entry.name)}
								</span>
								<span class="truncate">{entry.name}</span>
							</a>
						{/each}
					</div>
				{/if}
			</div>
		{/if}

		<div class="ml-auto flex items-center gap-2">
			{#if user}
				<img src={user.avatarUrl} alt="" class="h-7 w-7 rounded-full" />
				<span class="hidden text-sm sm:inline">{user.username}</span>
			{/if}
			<form method="POST" action="/logout">
				<button
					type="submit"
					aria-label="Log out"
					class="rounded-lg p-2 text-muted transition-colors hover:bg-white/5 hover:text-white"
				>
					<LogOut class="h-4 w-4" />
				</button>
			</form>
		</div>
	</div>
</header>

<div class="mx-auto max-w-6xl px-4 py-8">
	{@render children()}
</div>
