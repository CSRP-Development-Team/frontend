import { browser } from '$app/environment';
import type { Intent } from '$lib/intents.svelte';

export const modLabel = browser && /mac/i.test(navigator.userAgent) ? '⌘' : 'Ctrl';

export const leader = 'g';

export interface Sequence {
	key: string;
	label: string;
	intent: Intent;
}

export const sequences: Sequence[] = [
	{ key: 'm', label: 'New moderation', intent: { kind: 'punish' } },
	{ key: 'p', label: 'Priority requests', intent: { kind: 'pane', id: 'priorities' } },
	{ key: 'r', label: 'Staff requests', intent: { kind: 'pane', id: 'requests' } },
	{ key: 'b', label: 'BOLOs', intent: { kind: 'pane', id: 'bolos' } },
	{ key: 'd', label: 'Documentation', intent: { kind: 'pane', id: 'docs' } },
	{ key: 'a', label: 'Announcements', intent: { kind: 'pane', id: 'announcements' } },
	{ key: 'c', label: 'Commands', intent: { kind: 'pane', id: 'commands' } }
];

export const shortcuts: { keys: string[]; label: string }[] = [
	{ keys: [modLabel, 'K'], label: 'Open the command menu' },
	{ keys: [modLabel, ','], label: 'Open your settings' },
	{ keys: [modLabel, 'G'], label: 'Go to your servers' },
	{ keys: ['/'], label: 'Search from the command menu' },
	{ keys: ['?'], label: 'Show this list' },
	{ keys: ['Esc'], label: 'Close menus and dialogs' }
];
