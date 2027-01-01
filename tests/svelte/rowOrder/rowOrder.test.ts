import * as CST from '../../../src/constantes';
import { orderRows, foldRows, isOfflineRow } from '../../../src/svelte/rowOrder';
import { offlineMode } from '../../../src/svelte/layoutRules';
import { hasVisibleContent } from '../../../src/svelte/listVisibility';

const channels = [
	{ channel_id: 1, channel_name: 'dora', isLive: false },
	{ channel_id: 2, channel_name: 'carl', isLive: true, viewer_count: 30 },
	{ channel_id: 3, channel_name: 'bob', isLive: false },
	{ channel_id: 4, channel_name: 'alice', isLive: true, viewer_count: 10 }
];
const byId = new Map(channels.map(ch => [ch.channel_id, ch]));
const manager: any = {
	channelsPickRef: channels,
	getChannel: (id: number) => byId.get(id),
	getLiveChannel: (id: number) => byId.get(id)?.isLive ? byId.get(id) : undefined
};

const item = (id: number) => ({ id: `item${id}`, channel_id: id });
const sub = { id: 'sub', type: CST.TYPE_LIST };
const items = [item(1), sub, item(2), item(3), item(4)];
const order = (sort: number, offline: number) => orderRows(manager, items, sort, offline).map(i => i.id);

describe('orderRows', () => {
	it('keeps the custom order when offline channels are mixed in or hidden', () => {
		const stored = items.map(i => i.id);
		expect(order(CST.CUSTOM_SORT, CST.OFFLINE_MIXED)).toEqual(stored);
		expect(order(CST.CUSTOM_SORT, CST.OFFLINE_HIDDEN)).toEqual(stored);
	});

	it('moves offline channels to the end of a custom list, in their own order', () => {
		expect(order(CST.CUSTOM_SORT, CST.OFFLINE_BOTTOM)).toEqual(['sub', 'item2', 'item4', 'item1', 'item3']);
	});

	it('groups offline channels by name after the live ones', () => {
		expect(order(CST.VIEWER_SORT, CST.OFFLINE_BOTTOM)).toEqual(['item2', 'item4', 'item3', 'item1', 'sub']);
		expect(order(CST.ALPHA_SORT, CST.OFFLINE_BOTTOM)).toEqual(['item4', 'item2', 'item3', 'item1', 'sub']);
	});

	it('mixes offline channels alphabetically', () => {
		expect(order(CST.ALPHA_SORT, CST.OFFLINE_MIXED)).toEqual(['item4', 'item3', 'item2', 'item1', 'sub']);
	});
});

describe('foldRows', () => {
	const fold = (max: number) => foldRows([item(1), item(2), item(3), item(4)], max, () => true, i => isOfflineRow(manager, i));

	it('gives the slots to live channels first', () => {
		expect(fold(2).visible.map(i => i.id)).toEqual(['item2', 'item4']);
		expect(fold(2).hidden).toBe(2);
		expect(fold(3).visible.map(i => i.id)).toEqual(['item1', 'item2', 'item4']);
	});

	it('folds nothing without a limit', () => {
		expect(fold(0)).toMatchObject({ hidden: 0 });
		expect(fold(0).visible).toHaveLength(4);
	});
});

describe('offlineMode', () => {
	const list = (offline?: number, sort = CST.CUSTOM_SORT, kind = CST.SOURCE_KIND_MANUAL) =>
		({ sort, source: { kind }, type: { [CST.TYPE_OFFLINE]: offline }, behavior: {}, items: [item(1)] });

	it('hides them by default and on automatic lists', () => {
		expect(offlineMode(list())).toBe(CST.OFFLINE_HIDDEN);
		expect(offlineMode(list(CST.OFFLINE_MIXED, CST.CUSTOM_SORT, CST.SOURCE_KIND_GAME))).toBe(CST.OFFLINE_HIDDEN);
	});

	it('puts them at the bottom when sorted by viewers', () => {
		expect(offlineMode(list(CST.OFFLINE_MIXED, CST.VIEWER_SORT))).toBe(CST.OFFLINE_BOTTOM);
	});

	it('makes a list with only offline channels visible once they are shown', () => {
		expect(hasVisibleContent({ ...manager, selectedConfig: { a: list() } }, 'a')).toBe(false);
		expect(hasVisibleContent({ ...manager, selectedConfig: { a: list(CST.OFFLINE_BOTTOM) } }, 'a')).toBe(true);
	});
});
