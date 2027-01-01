import * as CST from '../../../src/constantes';
import { countChannels, getLiveChannels, hasAlwaysShownList, hasShownContent } from '../../../src/svelte/listVisibility';

const channel = (id: number) => ({ id: `item${id}`, channel_id: id });
const sub = (id: number) => ({ id, type: CST.TYPE_LIST });
const list = (items: any[] = [], layout: number = CST.LIST_LAYOUT_STACK, behavior: any = {}) =>
	({ items, behavior, type: { layout } });

function manager(selectedConfig: any, liveIds: number[], ids: number[] = [1, 2, 3, 4, 5]) {
	const channels = ids.map(id => ({ channel_id: id, isLive: liveIds.includes(id) }));
	const byId = new Map(channels.map(ch => [ch.channel_id, ch]));
	return {
		selectedConfig,
		channelsPickRef: channels,
		getChannel: (id: number) => byId.get(id),
		getLiveChannel: (id: number) => byId.get(id)?.isLive ? byId.get(id) : undefined
	};
}

describe('countChannels', () => {
	it('counts a list holding only sub-lists, at any depth', () => {
		const config = { rootList: list([sub(1)]), 1: list([sub(2)]), 2: list([channel(1), sub(3)]), 3: list([channel(2), channel(3)]) };
		expect(countChannels(manager(config, [1, 2]), '1')).toEqual({ live: 2, total: 3 });
	});

	it('counts the channels kept under saved columns along with the columns', () => {
		const config = { rootList: list([sub(1)]), 1: list([sub(2), channel(3)], CST.LIST_LAYOUT_SPLIT), 2: list([channel(1), channel(2)]) };
		expect(countChannels(manager(config, [1, 2, 3]), '1')).toEqual({ live: 3, total: 3 });
	});

	it('adds "All other channels" to the channels of the list holding it', () => {
		const config = { rootList: list([sub(1)]), 1: list([channel(1), channel(CST.ALL_OTHER_CHANNELS)]) };
		expect(countChannels(manager(config, [1, 2]), '1')).toEqual({ live: 2, total: 5 });
	});
});

describe('getLiveChannels', () => {
	it('gathers the live channels of sub-lists, each one once', () => {
		const config = { rootList: list([sub(1)]), 1: list([channel(1), sub(2)]), 2: list([channel(1), channel(2), channel(3)]) };
		const found = getLiveChannels(manager(config, [1, 2]), '1');
		expect(found.map(ch => ch.channel_id).sort()).toEqual([1, 2]);
	});
});

describe('getLiveChannels order', () => {
	const viewers: Record<number, number> = { 1: 10, 2: 30, 3: 20 };
	const names: Record<number, string> = { 1: 'b', 2: 'c', 3: 'a' };
	const order = (sort: number) => {
		const config = { rootList: list([sub(1)]), 1: { ...list([channel(1), channel(2), channel(3)]), sort } };
		const base = manager(config, [1, 2, 3]);
		base.channelsPickRef.forEach((ch: any) => Object.assign(ch, { viewer_count: viewers[ch.channel_id], channel_name: names[ch.channel_id] }));
		return getLiveChannels(base, '1').map(ch => ch.channel_id);
	};

	it('follows the sort of the list', () => {
		expect(order(CST.CUSTOM_SORT)).toEqual([1, 2, 3]);
		expect(order(CST.VIEWER_SORT)).toEqual([2, 3, 1]);
		expect(order(CST.ALPHA_SORT)).toEqual([3, 1, 2]);
	});
});

describe('hasAlwaysShownList', () => {
	const flagged = { [CST.SHOW_EVEN_IF_NO_LIVE]: true };

	it('finds an empty list flagged "always show", at any depth', () => {
		const config = { rootList: list([sub(1)]), 1: list([sub(2)]), 2: list([], CST.LIST_LAYOUT_STACK, flagged) };
		expect(hasAlwaysShownList(manager(config, []), 'rootList')).toBe(true);
	});

	it('ignores the root list and lists that have no header to show', () => {
		const hidden = { items: [], behavior: flagged, type: { layout: CST.LIST_LAYOUT_STACK, [CST.TYPE_HEADLESS]: true } };
		const config = { rootList: list([sub(1), sub(2)], CST.LIST_LAYOUT_STACK, flagged), 1: list(), 2: hidden };
		expect(hasAlwaysShownList(manager(config, []), 'rootList')).toBe(false);
	});
});

describe('hasShownContent', () => {
	const flagged = { [CST.SHOW_EVEN_IF_NO_LIVE]: true };

	it.each([CST.LIST_LAYOUT_STACK, CST.LIST_LAYOUT_FLYOUT])('is empty when "All other channels" has nothing left to show, layout %i', layout => {
		const others = { ...channel(CST.ALL_OTHER_CHANNELS), type: CST.ALL_OTHER_HEADER_NONE };
		const config = { rootList: list([sub(1), sub(2)]), 1: list([others], layout), 2: list([channel(1)]) };
		expect(hasShownContent(manager(config, [], [1]), '1')).toBe(false);
		expect(hasShownContent(manager(config, [], [1, 2]), '1')).toBe(true);
	});

	it('keeps the sortable "All other channels" header, even with no channel under it', () => {
		const others = { ...channel(CST.ALL_OTHER_CHANNELS), type: CST.ALL_OTHER_HEADER_SORTABLE };
		const config = { rootList: list([sub(1)]), 1: list([others]) };
		expect(hasShownContent(manager(config, [], []), '1')).toBe(true);
	});

	it.each([CST.LIST_LAYOUT_STACK, CST.LIST_LAYOUT_SPLIT])('is empty with only offline channels, layout %i', layout => {
		const config = { 1: list([sub(2)], layout), 2: list([channel(1)]) };
		expect(hasShownContent(manager(config, []), '1')).toBe(false);
		expect(hasShownContent(manager(config, [1]), '1')).toBe(true);
	});

	it('counts the header of a sub-list flagged "always show"', () => {
		const config = { 1: list([sub(2)]), 2: list([], CST.LIST_LAYOUT_STACK, flagged) };
		expect(hasShownContent(manager(config, []), '1')).toBe(true);
	});
});
