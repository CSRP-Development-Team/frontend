<script lang="ts">
	import Download from '@lucide/svelte/icons/download';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import Film from '@lucide/svelte/icons/film';
	import Picture from '@lucide/svelte/icons/image';
	import Link from '@lucide/svelte/icons/link';
	import X from '@lucide/svelte/icons/x';
	import { downloadHref, type Proof } from '$lib/proof';

	let {
		proofs,
		compact = false,
		onremove
	}: {
		proofs: Proof[];
		compact?: boolean;
		onremove?: (proof: Proof) => void;
	} = $props();

	function kindLabel(proof: Proof): string {
		if (proof.kind === 'image') return 'Image';
		if (proof.kind === 'video') return 'Video';
		return 'Link';
	}
</script>

{#if proofs.length}
	{#if compact}
		<div class="mt-1.5 flex flex-wrap gap-1.5">
			{#each proofs as proof (proof.url)}
				<a
					href={downloadHref(proof)}
					rel="noreferrer noopener nofollow"
					target={proof.uploaded ? undefined : '_blank'}
					download={proof.uploaded ? '' : undefined}
					title={proof.uploaded ? `Download ${proof.label}` : `Open ${proof.label}`}
					class="inline-flex max-w-full items-center gap-1.5 rounded-full border border-line bg-white/5 px-2.5 py-1 text-[11px] font-medium transition-colors hover:bg-white/10"
				>
					{#if proof.kind === 'video'}
						<Film class="h-3 w-3 shrink-0 text-muted" />
					{:else if proof.kind === 'image'}
						<Picture class="h-3 w-3 shrink-0 text-muted" />
					{:else}
						<Link class="h-3 w-3 shrink-0 text-muted" />
					{/if}
					<span class="truncate">{kindLabel(proof)} proof</span>
					{#if proof.uploaded}
						<Download class="h-3 w-3 shrink-0 text-muted" />
					{:else}
						<ExternalLink class="h-3 w-3 shrink-0 text-muted" />
					{/if}
				</a>
			{/each}
		</div>
	{:else}
		<ul class="mt-2 flex flex-col gap-2">
			{#each proofs as proof (proof.url)}
				<li class="flex items-center gap-3 rounded-lg border border-line bg-white/5 p-2">
					{#if proof.kind === 'image'}
						<img
							src={proof.url}
							alt=""
							loading="lazy"
							class="h-10 w-10 shrink-0 rounded-md border border-line object-cover"
						/>
					{:else}
						<span
							class="flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-line bg-white/5 text-muted"
						>
							{#if proof.kind === 'video'}
								<Film class="h-4 w-4" />
							{:else}
								<Link class="h-4 w-4" />
							{/if}
						</span>
					{/if}

					<span class="min-w-0 flex-1">
						<span class="block truncate text-sm font-medium">{proof.label}</span>
						<span class="block text-xs text-muted">
							{proof.uploaded ? `${kindLabel(proof)} uploaded` : 'External link'}
						</span>
					</span>

					<a
						href={downloadHref(proof)}
						rel="noreferrer noopener nofollow"
						target={proof.uploaded ? undefined : '_blank'}
						download={proof.uploaded ? '' : undefined}
						class="flex shrink-0 items-center gap-1.5 rounded-lg border border-line bg-white/5 px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-white/10 pointer-coarse:py-2.5"
					>
						{#if proof.uploaded}
							<Download class="h-3.5 w-3.5" />
							Download
						{:else}
							<ExternalLink class="h-3.5 w-3.5" />
							Open
						{/if}
					</a>

					{#if onremove}
						<button
							type="button"
							onclick={() => onremove(proof)}
							aria-label="Remove {proof.label}"
							class="shrink-0 rounded-lg p-1.5 text-muted transition-colors hover:bg-white/10 hover:text-white pointer-coarse:p-2.5"
						>
							<X class="h-4 w-4" />
						</button>
					{/if}
				</li>
			{/each}
		</ul>
	{/if}
{/if}
