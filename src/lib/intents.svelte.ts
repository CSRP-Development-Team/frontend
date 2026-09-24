export type Intent = { kind: 'punish' } | { kind: 'pane'; id: string };

let pending = $state<Intent | null>(null);
let help = $state(false);

export const intents = {
	get pending() {
		return pending;
	},
	get help() {
		return help;
	},
	request(intent: Intent) {
		pending = intent;
	},
	clear() {
		pending = null;
	},
	showHelp() {
		help = true;
	},
	hideHelp() {
		help = false;
	}
};
