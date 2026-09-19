const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const root = __dirname;

function readEnv(file) {
	let raw;
	try {
		raw = readFileSync(join(root, file), 'utf8');
	} catch {
		return {};
	}

	const env = {};
	for (const line of raw.split('\n')) {
		const trimmed = line.trim();
		if (!trimmed || trimmed.startsWith('#')) continue;

		const split = trimmed.indexOf('=');
		if (split < 1) continue;

		const key = trimmed.slice(0, split).trim();
		let value = trimmed.slice(split + 1).trim();
		if (value.length > 1 && (value.startsWith('"') || value.startsWith("'"))) {
			if (value.at(0) === value.at(-1)) value = value.slice(1, -1);
		}

		env[key] = value;
	}

	return env;
}

module.exports = {
	apps: [
		{
			name: 'frontend',
			script: 'build/index.js',
			cwd: root,
			exec_mode: 'fork',
			instances: 1,
			autorestart: true,
			watch: false,
			env: {
				NODE_ENV: 'production',
				HOST: '0.0.0.0',
				PORT: '3000',
				...readEnv('.env')
			}
		}
	]
};
