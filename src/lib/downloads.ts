export type Family = 'windows' | 'macos' | 'linux';

export interface Download {
	id: number;
	name: string;
	family: Family;
	label: string;
	size: number;
}

export interface Release {
	version: string;
	published: number;
	downloads: Download[];
}
