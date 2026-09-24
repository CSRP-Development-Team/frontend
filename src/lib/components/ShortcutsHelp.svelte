<script lang="ts">
	import Modal from '$lib/components/Modal.svelte';
	import { intents } from '$lib/intents.svelte';
	import { leader, sequences, shortcuts } from '$lib/shortcuts';
</script>

{#if intents.help}
	<Modal
		title="Keyboard shortcuts"
		description="Press these anywhere outside a text box."
		width="max-w-xl"
		onclose={() => intents.hideHelp()}
	>
		<div class="flex flex-col gap-6">
			<ul class="flex flex-col gap-2">
				{#each shortcuts as shortcut (shortcut.label)}
					<li class="flex items-center justify-between gap-4">
						<span class="text-sm text-muted">{shortcut.label}</span>
						<span class="flex shrink-0 gap-1">
							{#each shortcut.keys as key (key)}
								<kbd
									class="rounded border border-line bg-surface px-2 py-0.5 text-xs font-semibold"
								>
									{key}
								</kbd>
							{/each}
						</span>
					</li>
				{/each}
			</ul>

			<div>
				<h3 class="text-sm font-semibold">
					Press <kbd class="rounded border border-line bg-surface px-2 py-0.5 text-xs">{leader}</kbd
					>, then
				</h3>
				<p class="mt-1 text-xs text-muted">
					Only inside a server. Anything on the panel opens it there first.
				</p>
				<ul class="mt-3 flex flex-col gap-2">
					{#each sequences as entry (entry.key)}
						<li class="flex items-center justify-between gap-4">
							<span class="text-sm text-muted">{entry.label}</span>
							<span class="flex shrink-0 gap-1">
								<kbd
									class="rounded border border-line bg-surface px-2 py-0.5 text-xs font-semibold"
								>
									{leader}
								</kbd>
								<kbd
									class="rounded border border-line bg-surface px-2 py-0.5 text-xs font-semibold"
								>
									{entry.key}
								</kbd>
							</span>
						</li>
					{/each}
				</ul>
			</div>
		</div>
	</Modal>
{/if}
