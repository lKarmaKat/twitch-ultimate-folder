const mockDictionaries: Record<string, any> = {};
let mockActive = '';

jest.mock('svelte-i18n', () => ({
	addMessages: (tag: string, dictionary: unknown) => { mockDictionaries[tag] = dictionary; },
	init: () => {},
	getLocaleFromNavigator: () => 'en',
	locale: { set: (tag: string) => { mockActive = tag; } }
}), { virtual: true });
jest.mock('svelte/store', () => ({ get: () => mockActive }), { virtual: true });

(globalThis as any).chrome = { storage: { local: {} } };

const { IntlMessageFormat } = require('intl-messageformat');
const { applyLocale, currentLocaleId, SUPPORTED_LOCALES } = require('../../src/i18n/index');

describe('message formatting', () => {
	test.each([...SUPPORTED_LOCALES])('%s fills the parameters of a message', id => {
		applyLocale(id);

		const message = mockDictionaries[mockActive].display.overflowMore;

		expect(currentLocaleId()).toBe(id);
		expect(new IntlMessageFormat(message, mockActive).format({ count: 7 })).toContain('7');
	});
});
