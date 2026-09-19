<script lang="ts">
	import Terminal from '@lucide/svelte/icons/terminal';
	import type { Panel } from '$lib/panelClient.svelte';

	let { panel }: { panel: Panel } = $props();

	const suggestions = [':h ', ':m ', ':pm ', ':time ', ':weather ', ':priority '];

	let command = $state('');
	let history = $state<string[]>([]);
	let cursor = $state(-1);

	const ready = $derived(command.trim().length > 0 && !panel.pending);

	async function run() {
		const text = command.trim();
		if (!text) return;

		const done = await panel.act('command.run', { action: 'command.run', command: text });
		if (!done) return;

		history = [text, ...history.filter((entry) => entry !== text)].slice(0, 10);
		cursor = -1;
		command = '';
	}

	function keys(event: KeyboardEvent) {
		if (event.key === 'Enter' && !event.shiftKey) {
			event.preventDefault();
			void run();
			return;
		}

		// Up and down walk what was run before, like a terminal.
		if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
		if (!history.length) return;

		event.preventDefault();
		const next = event.key === 'ArrowUp' ? cursor + 1 : cursor - 1;
		cursor = Math.max(-1, Math.min(next, history.length - 1));
		command = cursor === -1 ? '' : history[cursor];
	}
</script>

<div class="flex flex-col gap-3 px-5 py-4">
	<p class="text-xs text-muted">
		Runs in your linked server as though typed in game. A leading colon is added if you leave it
		out.
	</p>

	<div class="flex items-center gap-2 rounded-lg border border-line bg-white/5 px-3">
		<Terminal class="h-4 w-4 shrink-0 text-muted" />
		<input
			bind:value={command}
			onkeydown={keys}
			placeholder=":h Server restarting shortly"
			aria-label="Command to run in game"
			autocomplete="off"
			spellcheck="false"
			class="w-full border-0 bg-transparent px-0 py-2 font-mono text-sm placeholder:text-muted focus:ring-0 pointer-coarse:py-3"
		/>
	</div>

	<div class="flex flex-wrap gap-1.5">
		{#each suggestions as hint (hint)}
			<button
				type="button"
				onclick={() => (command = hint)}
				class="rounded-full border border-line bg-white/5 px-2.5 py-1 font-mono text-[11px] text-muted transition-colors hover:bg-white/10 hover:text-white"
			>
				{hint.trim()}
			</button>
		{/each}
	</div>

	<button
		type="button"
		onclick={run}
		disabled={!ready}
		class="rounded-lg bg-white px-3 py-2 text-sm font-semibold text-bg transition-opacity hover:opacity-85 disabled:cursor-not-allowed disabled:opacity-60 pointer-coarse:py-3"
	>
		{panel.pending ? 'Sending...' : 'Run command'}
	</button>

	{#if history.length}
		<div class="border-t border-line pt-3">
			<p class="text-xs text-muted">Recent</p>
			<ul class="mt-1.5 flex flex-col gap-1">
				{#each history as entry (entry)}
					<li>
						<button
							type="button"
							onclick={() => (command = entry)}
							class="w-full truncate rounded px-2 py-1 text-left font-mono text-xs text-muted transition-colors hover:bg-white/5 hover:text-white"
						>
							{entry}
						</button>
					</li>
				{/each}
			</ul>
		</div>
	{/if}
</div>
