<script lang="ts">
	import Ban from '@lucide/svelte/icons/ban';
	import Check from '@lucide/svelte/icons/check';
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import Clock from '@lucide/svelte/icons/clock';
	import LogOut from '@lucide/svelte/icons/log-out';
	import Siren from '@lucide/svelte/icons/siren';
	import X from '@lucide/svelte/icons/x';
	import Menu, { type MenuItem } from '$lib/components/panel/Menu.svelte';
	import { ago, type Panel } from '$lib/panelClient.svelte';
	import type { TodoItem } from '$lib/server/panel';

	let { panel, now }: { panel: Panel; now: number } = $props();

	const todo = $derived(panel.snapshot.todo);

	let showDone = $state(false);
	let menu = $state<{ x: number; y: number; items: MenuItem[] } | null>(null);
	let expanded = $state<Record<string, boolean>>({});

	interface Victim {
		id: string;
		name: string;
		at: number;
	}

	function victims(item: TodoItem): Victim[] {
		const raw = item.payload.victims;
		return Array.isArray(raw) ? (raw as Victim[]) : [];
	}

	function clockTime(epoch: number): string {
		return new Date(epoch * 1000).toLocaleTimeString(undefined, {
			hour: '2-digit',
			minute: '2-digit',
			second: '2-digit'
		});
	}

	const kindLabels: Record<string, string> = {
		staff_call: 'Staff call',
		priority: 'Priority',
		rejoin: 'Rejoined after kick',
		rdm: 'Mass RDM',
		sniper_rdm: 'Sniper RDM'
	};

	const actionLabels: Record<string, string> = {
		dismiss: 'Dismiss',
		complete: 'Done',
		kick: 'Kick',
		ban: 'Ban',
		respond: 'Respond'
	};

	const actionIcons = { dismiss: X, complete: Check, kick: LogOut, ban: Ban, respond: Check };

	function seconds(item: TodoItem): number {
		if (!item.deadlineAt) return 0;
		return Math.max(0, item.deadlineAt - Math.floor(now / 1000));
	}

	function clock(value: number): string {
		const minutes = Math.floor(value / 60);
		return `${minutes}:${String(value % 60).padStart(2, '0')}`;
	}

	function openActions(event: MouseEvent, item: TodoItem) {
		const box = (event.currentTarget as HTMLElement).getBoundingClientRect();

		// Anchored under the button, right aligned, so it never covers the row.
		menu = {
			x: Math.max(8, box.right - 168),
			y: box.bottom + 6,
			items: item.actions.map((action) => ({
				label: actionLabels[action] ?? action,
				icon: actionIcons[action as keyof typeof actionIcons] ?? Check,
				danger: action === 'ban',
				action: () => resolve(item, action)
			}))
		};
	}

	function resolve(item: TodoItem, action: string) {
		if (item.source === 'request') {
			panel.act(`todo:${item.id}`, { action: 'request.ack', id: item.id });
			return;
		}

		panel.act(`todo:${item.id}`, { action: 'todo.resolve', id: item.id, todoAction: action });
	}
</script>

<div class="flex min-h-0 flex-1 flex-col">
	<ul class="divide-y divide-line">
		{#each todo.open as item (item.id)}
			{@const left = seconds(item)}
			{@const urgent = item.deadlineAt > 0 && left <= 30}

			<li class="px-5 py-4 {urgent ? 'bg-red-500/5' : ''}">
				<div class="flex items-start gap-4">
					<div class="min-w-0 flex-1">
						<div class="flex flex-wrap items-center gap-2">
							<span
								class="inline-flex items-center gap-1.5 rounded-md border border-line bg-white/5 px-2 py-0.5 text-xs font-semibold text-muted"
							>
								{#if item.kind === 'rdm' || item.kind === 'sniper_rdm'}
									<Siren class="h-3 w-3" />
								{/if}
								{kindLabels[item.kind] ?? 'To do'}
							</span>

							<p class="truncate text-sm font-medium">{item.subject.name}</p>
						</div>

						<p class="mt-1 text-sm text-muted">{item.detail}</p>

						<p class="mt-1 text-xs text-muted">
							{ago(item.createdAt, now)}
							{#if item.source === 'priority'}
								- accept or deny it in the Priorities panel
							{/if}
						</p>
					</div>

					<div class="flex shrink-0 flex-col items-end gap-2">
						{#if item.deadlineAt > 0}
							<span
								class="inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold tabular-nums {urgent
									? 'border-red-400/40 bg-red-400/10 text-red-300'
									: 'border-line bg-white/5 text-muted'}"
							>
								<Clock class="h-3.5 w-3.5" />
								{clock(left)}
							</span>
						{/if}

						{#if item.actions.length}
							<button
								type="button"
								disabled={!!panel.pending}
								onclick={(event) => openActions(event, item)}
								aria-label="Actions for {item.subject.name}"
								class="inline-flex items-center gap-1.5 rounded-lg border border-line bg-white/5 px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-white/10 disabled:opacity-50"
							>
								Actions
								<ChevronDown class="h-3.5 w-3.5" />
							</button>
						{/if}
					</div>
				</div>

				{#if item.deadlineAt > 0}
					<p class="mt-2 text-xs text-muted">
						No answer within the timer {item.defaultAction}s {item.subject.name} automatically.
					</p>
				{/if}

				{#if victims(item).length}
					<button
						type="button"
						onclick={() => (expanded[item.id] = !expanded[item.id])}
						class="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-muted transition-colors hover:text-white"
					>
						<ChevronDown
							class="h-3.5 w-3.5 transition-transform {expanded[item.id] ? 'rotate-180' : ''}"
						/>
						{victims(item).length} killed
					</button>

					{#if expanded[item.id]}
						<ul class="mt-2 space-y-1 rounded-lg border border-line bg-white/5 px-3 py-2">
							{#each victims(item) as victim (`${victim.id}-${victim.at}`)}
								<li class="flex items-center justify-between gap-3 text-xs">
									<span class="truncate">{victim.name}</span>
									<span class="shrink-0 text-muted tabular-nums">{clockTime(victim.at)}</span>
								</li>
							{/each}
						</ul>
					{/if}

					{#if item.kind === 'sniper_rdm' && typeof item.payload.distance === 'number'}
						<p class="mt-2 text-xs text-muted">
							{item.payload.distance} map units apart, over a threshold of {item.payload.threshold}.
						</p>
					{/if}
				{/if}
			</li>
		{:else}
			<li class="px-5 py-8 text-center text-sm text-muted">Nothing is waiting on staff.</li>
		{/each}
	</ul>

	{#if todo.done.length}
		<div class="mt-auto border-t border-line">
			<button
				type="button"
				onclick={() => (showDone = !showDone)}
				class="flex w-full items-center justify-between px-5 py-3 text-sm font-semibold text-muted transition-colors hover:text-white"
			>
				Completed ({todo.done.length})
				<ChevronDown class="h-4 w-4 transition-transform {showDone ? 'rotate-180' : ''}" />
			</button>

			{#if showDone}
				<ul class="divide-y divide-line border-t border-line">
					{#each todo.done as item (item.id)}
						<li class="px-5 py-3">
							<p class="truncate text-sm">
								<span class="text-muted">{kindLabels[item.kind] ?? 'To do'}</span>
								-
								{item.subject.name}
							</p>
							<p class="mt-0.5 text-xs text-muted">
								Completed by {item.resolution?.byUsername ?? 'a staff member'}
								{#if item.resolution?.action}
									({item.resolution.action})
								{/if}
							</p>
						</li>
					{/each}
				</ul>
			{/if}
		</div>
	{/if}
</div>

{#if menu}
	<Menu x={menu.x} y={menu.y} items={menu.items} close={() => (menu = null)} />
{/if}
