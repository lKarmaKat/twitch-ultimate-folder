const fs = require('fs');
const path = require('path');

const directory = path.resolve(__dirname, '../../src/i18n/locales');
const files: string[] = fs.readdirSync(directory).filter((file: string) => file.endsWith('.json'));

function keysOf(node: unknown, prefix = ''): string[] {
	if (typeof node !== 'object' || node === null) return [prefix];
	return Object.entries(node).flatMap(([key, value]) => keysOf(value, prefix ? `${prefix}.${key}` : key));
}

function load(file: string): string[] {
	return keysOf(JSON.parse(fs.readFileSync(path.join(directory, file), 'utf8'))).sort();
}

describe('locales', () => {
	const reference = load('en.json');

	test.each(files)('%s has the same keys as en.json', file => {
		expect(load(file)).toEqual(reference);
	});
});
