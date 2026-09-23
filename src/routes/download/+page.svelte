<script lang="ts">
	import Apple from '@lucide/svelte/icons/apple';
	import Download from '@lucide/svelte/icons/download';
	import Monitor from '@lucide/svelte/icons/monitor';
	import Terminal from '@lucide/svelte/icons/terminal';
	import { resolve } from '$app/paths';
	import Footer from '$lib/components/Footer.svelte';
	import Meta from '$lib/components/Meta.svelte';
	import type { Download as Asset, Family } from '$lib/downloads';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const icons = { windows: Monitor, macos: Apple, linux: Terminal };

	const downloads = $derived(data.release?.downloads ?? []);
	const primary = $derived(
		data.family ? (downloads.find((asset) => asset.family === data.family) ?? null) : null
	);
	const others = $derived(downloads.filter((asset) => asset !== primary));

	let showAll = $state(false);
	let started = $state(false);

	function href(asset: Asset): string {
		return resolve('/download/[assetID]', { assetID: String(asset.id) });
	}

	const startAt = $derived(primary ? href(primary) : '');

	function size(bytes: number): string {
		if (!bytes) return '';
		return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
	}

	function name(family: Family): string {
		if (family === 'windows') return 'Windows';
		return family === 'macos' ? 'macOS' : 'Linux';
	}

	$effect(() => {
		if (started || !primary) return;
		started = true;

		const timer = setTimeout(() => {
			window.location.href = startAt;
		}, 800);

		return () => clearTimeout(timer);
	});
</script>

<Meta
	title="Download - CSRP Moderation"
	description="Get CSRP Moderation on your desktop. The staff panel in its own window, sitting in your tray so alerts still reach you."
/>

<section class="relative overflow-hidden">
	<div
		class="pointer-events-none absolute -top-50 left-1/2 h-150 w-250 -translate-x-1/2 rounded-full opacity-60 blur-[120px]"
		style="background: radial-gradient(closest-side, rgba(160,20,20,0.30), transparent)"
	></div>

	<div class="relative mx-auto max-w-275 px-6 pt-20 pb-16 text-center">
		<p class="text-sm font-semibold">Desktop</p>
		<h1 class="mt-2 text-4xl font-bold tracking-[-0.03em] text-balance sm:text-5xl">
			CSRP Moderation on your desktop.
		</h1>
		<p class="mx-auto mt-5 max-w-2xl text-lg leading-relaxed text-balance text-muted">
			The same staff panel in its own window, sitting in your tray so alerts still reach you with it
			closed.
		</p>
	</div>
</section>

<section class="mx-auto max-w-175 px-6 pb-28">
	{#if !data.release}
		<div class="rounded-xl border border-line bg-surface p-8 text-center">
			<h2 class="text-lg font-semibold">No build yet</h2>
			<p class="mx-auto mt-3 max-w-md leading-relaxed text-muted">
				The desktop app is still being put together. Until it is ready, the dashboard works the same
				way in any browser.
			</p>
			<a
				href={resolve('/guilds')}
				class="mt-6 inline-flex rounded-lg border border-line bg-surface px-6 py-3 text-sm font-semibold transition-colors hover:bg-white/8"
			>
				Open the dashboard
			</a>
		</div>
	{:else}
		{#if primary}
			{@const Icon = icons[primary.family]}
			<div class="rounded-xl border border-line bg-surface p-8 text-center">
				<Icon class="mx-auto size-8" />
				<h2 class="mt-4 text-lg font-semibold">Downloading for {name(primary.family)}</h2>
				<p class="mt-2 text-sm text-muted">
					{primary.label}
					{#if size(primary.size)}&middot; {size(primary.size)}{/if}
					{#if data.release.version}&middot; {data.release.version}{/if}
				</p>
				<p class="mt-5 text-sm text-muted">
					Your download starts on its own.
					<a
						href={resolve('/download/[assetID]', { assetID: String(primary.id) })}
						class="font-semibold text-white underline underline-offset-4"
					>
						Start it again
					</a>
					if nothing happened.
				</p>
			</div>
		{:else}
			<div class="rounded-xl border border-line bg-surface p-8 text-center">
				<Download class="mx-auto size-8" />
				<h2 class="mt-4 text-lg font-semibold">Pick your system</h2>
				<p class="mt-2 text-sm text-muted">
					The desktop app runs on Windows, macOS and Linux. It is not available on phones.
				</p>
			</div>
		{/if}

		{#if others.length}
			<div class="mt-6">
				{#if primary}
					<button
						type="button"
						onclick={() => (showAll = !showAll)}
						class="mx-auto flex rounded-lg border border-line bg-surface px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-white/8"
					>
						{showAll ? 'Hide other systems' : 'Other systems'}
					</button>
				{/if}

				{#if showAll || !primary}
					<ul class="mt-4 flex flex-col gap-2">
						{#each others as asset (asset.id)}
							{@const Icon = icons[asset.family]}
							<li>
								<a
									href={resolve('/download/[assetID]', { assetID: String(asset.id) })}
									class="flex items-center gap-4 rounded-lg border border-line bg-surface px-5 py-4 transition-colors hover:bg-white/8"
								>
									<Icon class="size-5 shrink-0 text-muted" />
									<span class="min-w-0 flex-1">
										<span class="block text-sm font-semibold">{asset.label}</span>
										<span class="block truncate text-xs text-muted">{asset.name}</span>
									</span>
									{#if size(asset.size)}
										<span class="shrink-0 text-xs text-muted">{size(asset.size)}</span>
									{/if}
								</a>
							</li>
						{/each}
					</ul>
				{/if}
			</div>
		{/if}

		<p class="mt-8 text-center text-xs leading-relaxed text-muted">
			Windows and macOS builds are not signed yet, so both will warn you the first time. On Windows
			choose More info, then Run anyway. On macOS open the app from its right click menu instead of
			double clicking it.
		</p>
	{/if}
</section>

<Footer />
