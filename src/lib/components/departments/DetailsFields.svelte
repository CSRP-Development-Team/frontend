<script lang="ts">
	import ColorPicker from '$lib/components/settings/ColorPicker.svelte';
	import Input from '$lib/components/settings/Input.svelte';
	import Select from '$lib/components/settings/Select.svelte';
	import type { DepartmentDetails } from '$lib/departments';

	let {
		details = $bindable(),
		teams
	}: {
		details: DepartmentDetails;
		teams: string[];
	} = $props();

	const teamOptions = $derived(teams.map((team) => ({ value: team, label: team })));
</script>

<div class="grid gap-5 sm:grid-cols-2">
	<label class="block sm:col-span-2">
		<span class="text-sm text-muted">Name</span>
		<div class="mt-2">
			<Input bind:value={details.name} maxlength={80} placeholder="Los Angeles Police Department" />
		</div>
	</label>

	<label class="block">
		<span class="text-sm text-muted">Short name</span>
		<div class="mt-2">
			<Input bind:value={details.short_name} maxlength={12} placeholder="LAPD" />
		</div>
	</label>

	<div class="block">
		<span class="text-sm text-muted">In game team</span>
		<div class="mt-2">
			<Select
				options={teamOptions}
				bind:value={details.team}
				placeholder="No team"
				clearable
				label="In game team"
			/>
		</div>
	</div>

	<div class="flex items-center gap-3 sm:col-span-2">
		<ColorPicker bind:value={details.colour} label="Colour" />
		<span class="text-sm text-muted">Used when the department's server has no icon</span>
	</div>
</div>
