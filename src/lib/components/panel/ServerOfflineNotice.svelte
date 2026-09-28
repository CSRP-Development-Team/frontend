<script lang="ts">
	import Modal from '$lib/components/Modal.svelte';

	let { open = $bindable(false) }: { open?: boolean } = $props();
</script>

{#if open}
	<Modal title="The In-Game Server Isn't Running" width="max-w-md" onclose={() => (open = false)}>
		<p class="text-sm text-muted">To complete this BOLO, you must ban the user ingame.</p>

		{#snippet footer()}
			<button
				type="button"
				onclick={() => (open = false)}
				class="rounded-lg border border-line bg-white/5 px-4 py-2 text-sm font-semibold transition-colors hover:bg-white/10 pointer-coarse:py-3"
			>
				Acknowledge
			</button>
		{/snippet}
	</Modal>
{/if}
