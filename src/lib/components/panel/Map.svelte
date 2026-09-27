<script lang="ts">
	import Crosshair from '@lucide/svelte/icons/crosshair';
	import Maximize2 from '@lucide/svelte/icons/maximize-2';
	import Minimize2 from '@lucide/svelte/icons/minimize-2';
	import Ruler from '@lucide/svelte/icons/ruler';
	import TriangleAlert from '@lucide/svelte/icons/triangle-alert';
	import { defaultMap, flagColour, imagePoint, mapById, mapImages, teamColours } from '$lib/maps';
	import type { Panel } from '$lib/panelClient.svelte';
	import type { MapPlayer } from '$lib/server/panel';

	let {
		panel,
		onselect
	}: {
		panel: Panel;
		onselect: (player: MapPlayer, event: MouseEvent) => void;
	} = $props();

	const positions = $derived(panel.snapshot.positions);

	let variant = $state(defaultMap.id);
	let calibrating = $state(false);
	let picked = $state<{ x: number; y: number } | null>(null);

	const map = $derived(mapById(variant));
	let zoom = $state(1);
	let offset = $state({ x: 0, y: 0 });
	let full = $state(false);
	let dragging = $state(false);
	let moved = $state(false);
	let captured = false;
	let frameWidth = $state(0);
	let frameHeight = $state(0);

	// The largest square that fits, so the image never stretches and the dots
	// stay in step with it.
	const side = $derived(Math.max(0, Math.min(frameWidth, frameHeight)));

	// Dots keep a constant on screen size as the map is zoomed.
	const dotSize = $derived(Math.max(5, 14 / zoom));
	let origin = { x: 0, y: 0, offsetX: 0, offsetY: 0 };

	const zoomLimits = { min: 1, max: 6 };

	const points = $derived(
		new Map(positions.players.map((player) => [player.id, imagePoint(map, player.x, player.z)]))
	);

	// Drawn separately from the placed count, so a coordinate system that does
	// not match what was measured is obvious rather than silently off screen.
	const placed = $derived(positions.players.filter((player) => points.get(player.id)?.inside));
	const offMap = $derived(positions.players.length - placed.length);

	function clampOffset(next: { x: number; y: number }, scale: number) {
		// At scale 1 the image exactly fills the frame, so there is nothing to
		// pan. Beyond that the slack is half the overflow in each direction.
		const slack = Math.max(0, (scale - 1) / 2) * 100;

		return {
			x: Math.max(-slack, Math.min(slack, next.x)),
			y: Math.max(-slack, Math.min(slack, next.y))
		};
	}

	function scaleTo(next: number) {
		zoom = Math.max(zoomLimits.min, Math.min(zoomLimits.max, next));
		offset = clampOffset(offset, zoom);
	}

	function wheel(event: WheelEvent) {
		event.preventDefault();
		scaleTo(zoom * (event.deltaY < 0 ? 1.15 : 1 / 1.15));
	}

	function down(event: PointerEvent) {
		if (event.button !== 0) return;

		dragging = true;
		moved = false;
		captured = false;
		origin = { x: event.clientX, y: event.clientY, offsetX: offset.x, offsetY: offset.y };
	}

	function move(event: PointerEvent) {
		if (!dragging) return;

		const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
		if (!box.width || !box.height) return;

		const dx = ((event.clientX - origin.x) / box.width) * 100;
		const dy = ((event.clientY - origin.y) / box.height) * 100;

		if (Math.abs(dx) > 0.5 || Math.abs(dy) > 0.5) moved = true;

		// Capture only once this is really a pan. Capturing on pointerdown sends
		// the click to this container instead of the dot that was pressed, which
		// is why selecting a player used to do nothing.
		if (moved && !captured) {
			(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
			captured = true;
		}

		offset = clampOffset({ x: origin.offsetX + dx, y: origin.offsetY + dy }, zoom);
	}

	function up(event: PointerEvent) {
		dragging = false;

		if (captured) {
			(event.currentTarget as HTMLElement).releasePointerCapture(event.pointerId);
			captured = false;
		}
	}

	function reset() {
		zoom = 1;
		offset = { x: 0, y: 0 };
	}

	function pick(event: MouseEvent) {
		if (!calibrating || moved) return;

		const box = (event.currentTarget as HTMLElement).getBoundingClientRect();
		if (!box.width || !box.height) return;

		picked = {
			x: Math.round(((event.clientX - box.left) / box.width) * map.size),
			y: Math.round(((event.clientY - box.top) / box.height) * map.size)
		};
	}

	function choose(player: MapPlayer, event: MouseEvent) {
		// A click that ended a pan is not a click on a player.
		if (moved) return;

		event.stopPropagation();
		onselect(player, event);
	}

	const flagged = $derived(placed.filter((player) => player.flagged));

	const empty = $derived.by(() => {
		if (placed.length) return '';
		if (offMap) {
			return `${offMap} player${offMap === 1 ? '' : 's'} reported a position outside the map image.`;
		}
		if (!positions.total) return 'Nobody is in the server right now.';

		return `${positions.total} in game, but ER:LC sent no position for any of them.`;
	});

	function colour(player: MapPlayer): string {
		if (player.flagged) return flagColour;
		return teamColours[player.team] ?? '#94a3b8';
	}
</script>

<div class="flex min-h-0 flex-1 flex-col {full ? 'fixed inset-0 z-50 bg-bg p-4' : ''}">
	<div class="flex items-center gap-2 border-b border-line px-5 py-2.5">
		<select
			bind:value={variant}
			class="rounded-lg border border-line bg-white/5 px-2 py-1 text-xs font-semibold"
		>
			{#each mapImages as entry (entry.id)}
				<option value={entry.id} disabled={!entry.available}>{entry.label}</option>
			{/each}
		</select>

		<span class="text-xs text-muted">
			{placed.length} of {positions.total} placed
			{#if flagged.length}
				<span class="ml-1 font-semibold text-yellow-300">- {flagged.length} flagged</span>
			{/if}
		</span>

		<div class="ml-auto flex items-center gap-1.5">
			{#if calibrating}
				<span class="font-mono text-xs text-muted tabular-nums">
					{picked ? `map x ${picked.x}, y ${picked.y}` : 'Click where you are'}
				</span>
			{/if}

			<button
				type="button"
				onclick={() => {
					calibrating = !calibrating;
					picked = null;
				}}
				aria-label={calibrating ? 'Stop calibrating' : 'Calibrate the map'}
				aria-pressed={calibrating}
				title="Click a spot to read its map pixel, to line the map up with ER:LC"
				class="rounded-lg border border-line p-1.5 transition-colors {calibrating
					? 'bg-white/15'
					: 'bg-white/5 hover:bg-white/10'}"
			>
				<Ruler class="h-3.5 w-3.5" />
			</button>

			<button
				type="button"
				onclick={reset}
				aria-label="Reset the view"
				class="rounded-lg border border-line bg-white/5 p-1.5 transition-colors hover:bg-white/10"
			>
				<Crosshair class="h-3.5 w-3.5" />
			</button>

			<button
				type="button"
				onclick={() => (full = !full)}
				aria-label={full ? 'Exit full screen' : 'Go full screen'}
				class="rounded-lg border border-line bg-white/5 p-1.5 transition-colors hover:bg-white/10"
			>
				{#if full}
					<Minimize2 class="h-3.5 w-3.5" />
				{:else}
					<Maximize2 class="h-3.5 w-3.5" />
				{/if}
			</button>
		</div>
	</div>

	{#if positions.status !== 'ok'}
		<div class="flex flex-1 items-center justify-center px-5 py-8 text-center text-sm text-muted">
			{positions.message}
		</div>
	{:else}
		{#if !positions.scanning}
			<p
				class="flex items-center gap-2 border-b border-line px-5 py-2 text-xs text-muted"
				title="Movement is compared between scans, so flags appear once a few have run."
			>
				<TriangleAlert class="h-3.5 w-3.5 shrink-0" />
				Movement checks are still starting up.
			</p>
		{/if}

		<svelte:boundary>
			<div
				role="presentation"
				onwheel={wheel}
				onpointerdown={down}
				onpointermove={move}
				onpointerup={up}
				onpointercancel={up}
				bind:clientWidth={frameWidth}
				bind:clientHeight={frameHeight}
				class="relative w-full touch-none overflow-hidden {full
					? 'flex-1'
					: 'aspect-square'} {dragging ? 'cursor-grabbing' : 'cursor-grab'}"
			>
				<div class="absolute inset-0 flex items-center justify-center">
					<!-- Dots are placed as a percentage of this box, so it has to be
					     exactly the image and nothing else. The side is measured rather
					     than left to aspect-ratio, which does not shrink a box that has
					     been given a definite width. -->
					<div
						role="presentation"
						onclick={pick}
						class="relative origin-center transition-transform duration-75 {calibrating
							? 'cursor-crosshair'
							: ''}"
						style="width: {side}px; height: {side}px; transform: translate({offset.x}%, {offset.y}%) scale({zoom})"
					>
						<img
							src="/api/map/{map.id}"
							alt="Map of the server"
							draggable="false"
							class="absolute inset-0 h-full w-full select-none"
						/>

						{#each placed as player (player.id)}
							{@const point = points.get(player.id)}
							<button
								type="button"
								onclick={(event) => choose(player, event)}
								oncontextmenu={(event) => {
									event.preventDefault();
									choose(player, event);
								}}
								title="{player.name}{player.postal ? ` - postal ${player.postal}` : ''}"
								style="left: {point?.left ?? 0}%; top: {point?.top ??
									0}%; background-color: {colour(player)}; width: {dotSize}px; height: {dotSize}px"
								class="absolute -translate-x-1/2 -translate-y-1/2 rounded-full border border-black/60 shadow-sm shadow-black/50 {player.flagged
									? 'animate-pulse ring-2 ring-yellow-300/80'
									: ''}"
								aria-label="{player.name}, {player.team}"
							></button>
						{/each}
					</div>
				</div>

				{#if empty}
					<div class="pointer-events-none absolute inset-0 flex items-center justify-center p-6">
						<p
							class="max-w-xs rounded-lg border border-line bg-bg/85 px-4 py-3 text-center text-sm text-muted"
						>
							{empty}
						</p>
					</div>
				{/if}
			</div>
		</svelte:boundary>

		{#if positions.players.length}
			<ul class="max-h-24 shrink-0 overflow-y-auto border-t border-line">
				{#each positions.players as player (player.id)}
					<li class="flex items-center justify-between gap-3 px-5 py-1.5 text-xs">
						<span class="truncate">{player.name}</span>
						<span class="shrink-0 font-mono text-muted tabular-nums">
							x {Math.round(player.x)}, z {Math.round(player.z)}{player.postal
								? ` - postal ${player.postal}`
								: ''}
						</span>
					</li>
				{/each}
			</ul>
		{/if}

		{#if flagged.length}
			<ul class="max-h-28 shrink-0 overflow-y-auto border-t border-line">
				{#each flagged as player (player.id)}
					<li class="flex items-start gap-2 px-5 py-2 text-xs">
						<TriangleAlert class="mt-0.5 h-3.5 w-3.5 shrink-0 text-yellow-300" />
						<span class="min-w-0">
							<span class="font-semibold">{player.name}</span>
							<span class="text-muted"> - {player.flagReason}</span>
						</span>
					</li>
				{/each}
			</ul>
		{/if}
	{/if}
</div>
