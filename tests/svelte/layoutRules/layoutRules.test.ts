import * as CST from '../../../src/constantes';
import {
	allowsDirectChannels, canDropInto, countDirectChannels, effectiveLayout, getPlacedChannelIds,
	isSubLayoutAllowed, layoutRefusal, newSubListLayout, removeDirectChannels, sourceKindRefusal,
	getShownChannelIds, showsDirectChannels, switchToManualContent, applyLayout
} from '../../../src/svelte/layoutRules';

const {
	LIST_LAYOUT_STACK: ROWS, LIST_LAYOUT_FLYOUT: FLYOUT, LIST_LAYOUT_SPLIT: COLUMNS,
	LIST_LAYOUT_TABS: TABS, LIST_LAYOUT_GRID: GRID, LIST_LAYOUT_DOCK: DOCK
} = CST;
const ALL = [ROWS, FLYOUT, COLUMNS, TABS, GRID, DOCK];

const channel = (id: number) => ({ id: `item${id}`, channel_id: id });
const sub = (id: number) => ({ id, type: CST.TYPE_LIST });
const separator = { id: 'sep1', type: CST.TYPE_SEPARATOR, name: '' };
const list = (layout: number | undefined, items: any[] = [], kind: string = CST.SOURCE_KIND_MANUAL) =>
	({ items, source: { kind }, type: layout === undefined ? {} : { layout } });

describe('allowed sub-list layouts', () => {
	it.each([
		[ROWS, ALL],
		[FLYOUT, [ROWS, COLUMNS, TABS, GRID, DOCK]],
		[COLUMNS, [ROWS, COLUMNS]],
		[TABS, [ROWS, COLUMNS, GRID, DOCK]],
		[GRID, [COLUMNS, GRID, DOCK]],
		[DOCK, []]
	])('parent %i', (parent, allowed) => {
		expect(ALL.filter(child => isSubLayoutAllowed(parent, child))).toEqual(ALL.filter(l => allowed.includes(l)));
	});

	it.each(ALL)('direct channels in layout %i', layout => {
		expect(allowsDirectChannels(list(layout))).toBe(layout !== COLUMNS && layout !== TABS);
	});
});

describe('configs saved by earlier versions', () => {
	it('treats a list without layout or source as rows', () => {
		const old = { items: [channel(1)] };
		expect(effectiveLayout(old)).toBe(ROWS);
		expect(allowsDirectChannels(old)).toBe(true);
		expect([...getPlacedChannelIds({ rootList: old })]).toEqual([1]);
	});

	it.each([COLUMNS, TABS])('renders an automatic list stored with layout %i as rows without rewriting it', layout => {
		const smart = list(layout, [], CST.SOURCE_KIND_FRESH);
		expect(effectiveLayout(smart)).toBe(ROWS);
		expect(smart.type.layout).toBe(layout);
	});

	it('keeps showing the channels of saved columns when there is no "All other channels" element', () => {
		const config = { rootList: list(ROWS, [sub(1)]), 1: list(COLUMNS, [channel(1)]) };
		expect(showsDirectChannels(config, config[1])).toBe(true);
		expect([...getShownChannelIds(config, '1')]).toEqual([1]);
	});

	it('does not rely on an "All other channels" element that tabs never render', () => {
		const config = { rootList: list(ROWS, [sub(1), sub(2)]), 1: list(COLUMNS, [channel(1)]), 2: list(TABS, [channel(CST.ALL_OTHER_CHANNELS)]) };
		expect(showsDirectChannels(config, config[1])).toBe(true);
	});

	it('never shows the direct channels of tabs', () => {
		const config = { rootList: list(ROWS, [sub(1)]), 1: list(TABS, [channel(1)]) };
		expect(getShownChannelIds(config, '1').size).toBe(0);
	});

	it('hands the direct channels of columns and tabs over to "All other channels", and deletes nothing', () => {
		const config = {
			rootList: list(ROWS, [channel(1), sub(1), sub(2), channel(CST.ALL_OTHER_CHANNELS)]),
			1: list(TABS, [channel(2), sub(3)]),
			2: list(COLUMNS, [channel(3)]),
			3: list(ROWS, [channel(4), separator])
		};
		const stored = JSON.stringify(config);
		expect([...getPlacedChannelIds(config)].filter(id => id > 0).sort()).toEqual([1, 4]);
		expect(JSON.stringify(config)).toBe(stored);
	});

	it('keeps channels of other non-conforming nesting placed', () => {
		const config = {
			rootList: list(ROWS, [sub(1)]),
			1: list(DOCK, [channel(1), sub(2)]),
			2: list(TABS, [sub(3)]),
			3: list(FLYOUT, [channel(2)])
		};
		expect([...getPlacedChannelIds(config)].sort()).toEqual([1, 2]);
	});

	it('survives a reference to a missing sub-list', () => {
		expect(getPlacedChannelIds({ rootList: list(ROWS, [sub(9)]) }).size).toBe(0);
		expect(layoutRefusal({ rootList: list(ROWS, [sub(1)]), 1: list(ROWS, [sub(9)]) }, '1', DOCK)).toBeNull();
	});
});

describe('drag and drop', () => {
	const config = {
		rootList: list(ROWS),
		1: list(COLUMNS),
		2: list(GRID),
		3: list(DOCK),
		4: list(ROWS, [], CST.SOURCE_KIND_GAME),
		5: list(ROWS),
		6: list(COLUMNS, [], CST.SOURCE_KIND_GAME)
	};

	it('refuses channels in columns and accepts separators', () => {
		expect(canDropInto(config, '1', channel(1))).toBe(false);
		expect(canDropInto(config, '1', separator)).toBe(true);
		expect(canDropInto(config, 'rootList', channel(1))).toBe(true);
	});

	it('lets "All other channels" into columns, which render it, but not into tabs', () => {
		const allOthers = channel(CST.ALL_OTHER_CHANNELS);
		expect(canDropInto(config, '1', allOthers)).toBe(true);
		expect(canDropInto({ 1: list(TABS) }, '1', allOthers)).toBe(false);
	});

	it('refuses sub-lists the layout does not allow', () => {
		expect(canDropInto(config, '2', sub(5))).toBe(false);
		expect(canDropInto(config, '2', sub(1))).toBe(true);
		expect(canDropInto(config, '3', sub(5))).toBe(false);
	});

	it('refuses everything in an automatic list and judges a dragged one by what it renders as', () => {
		expect(canDropInto(config, '4', channel(1))).toBe(false);
		expect(canDropInto(config, '2', sub(6))).toBe(false);
		expect(canDropInto(config, '1', sub(6))).toBe(true);
	});
});

describe('new sub-list', () => {
	it.each([[ROWS, ROWS], [FLYOUT, ROWS], [COLUMNS, ROWS], [TABS, ROWS], [GRID, GRID], [DOCK, null]])(
		'inside layout %i gets %s', (parent, expected) => {
			expect(newSubListLayout(list(parent))).toBe(expected);
		});
});

describe('layout selector', () => {
	it('disables columns and tabs for an automatic list', () => {
		const config = { rootList: list(ROWS, [sub(1)]), 1: list(ROWS, [], CST.SOURCE_KIND_LANGUAGE) };
		expect(layoutRefusal(config, '1', COLUMNS)).toEqual({ key: 'automaticList' });
		expect(layoutRefusal(config, '1', TABS)).toEqual({ key: 'automaticList' });
		expect(layoutRefusal(config, '1', GRID)).toBeNull();
	});

	it('disables what the parent cannot hold, with numeric ids against string keys', () => {
		const config = { rootList: list(ROWS, [sub(1)]), 1: list(COLUMNS, [sub(2)]), 2: list(ROWS) };
		expect(layoutRefusal(config, '2', GRID)).toEqual({ key: 'notInParent', layout: COLUMNS });
		expect(layoutRefusal(config, 2 as any, COLUMNS)).toBeNull();
	});

	it('disables what cannot hold the existing sub-lists', () => {
		const config = { rootList: list(ROWS, [sub(1)]), 1: list(ROWS, [sub(2)]), 2: list(ROWS) };
		expect(layoutRefusal(config, '1', DOCK)).toEqual({ key: 'noSubLists' });
		expect(layoutRefusal(config, '1', GRID)).toEqual({ key: 'subListLayout', layout: ROWS });
		expect(layoutRefusal(config, '1', TABS)).toBeNull();
	});

	it('disables tabs for a list holding "All other channels"', () => {
		const config = { rootList: list(ROWS, [sub(1)]), 1: list(ROWS, [channel(CST.ALL_OTHER_CHANNELS)]) };
		expect(layoutRefusal(config, '1', TABS)).toEqual({ key: 'holdsAllOthers' });
		expect(layoutRefusal(config, '1', COLUMNS)).toBeNull();
	});

	it('disables automatic content for a columns or tabs list only', () => {
		expect(sourceKindRefusal(list(TABS), CST.SOURCE_KIND_GAME)).toEqual({ key: 'noAutomaticContent', layout: TABS });
		expect(sourceKindRefusal(list(TABS), CST.SOURCE_KIND_MANUAL)).toBeNull();
		expect(sourceKindRefusal(list(GRID), CST.SOURCE_KIND_GAME)).toBeNull();
		expect(sourceKindRefusal(list(TABS, [], CST.SOURCE_KIND_GAME), CST.SOURCE_KIND_FRESH)).toBeNull();
	});
});

describe('switching to columns or tabs', () => {
	it('counts and removes channels only, never "All other channels"', () => {
		const target = list(ROWS, [channel(1), separator, sub(2), channel(CST.ALL_OTHER_CHANNELS)]);
		expect(countDirectChannels(target)).toBe(1);
		removeDirectChannels(target);
		expect(target.items).toEqual([separator, sub(2), channel(CST.ALL_OTHER_CHANNELS)]);
	});
});

describe('switching an automatic list back to manual', () => {
	const smart = (layout: number) => list(layout, [], CST.SOURCE_KIND_GAME);

	it('writes rows for stored tabs under tabs or columns', () => {
		for (const parent of [TABS, COLUMNS]) {
			const config = { rootList: list(ROWS, [sub(1)]), 1: list(parent, [sub(2)]), 2: smart(TABS) };
			switchToManualContent(config, '2');
			expect(config[2].source.kind).toBe(CST.SOURCE_KIND_MANUAL);
			expect(config[2].type.layout).toBe(ROWS);
		}
	});

	it('writes rows for stored columns under a dock', () => {
		const config = { rootList: list(ROWS, [sub(1)]), 1: list(DOCK, [sub(2)]), 2: smart(COLUMNS) };
		switchToManualContent(config, '2');
		expect(config[2].type.layout).toBe(ROWS);
	});

	it.each([COLUMNS, TABS])('keeps the stored layout %i when it is still allowed', layout => {
		const config = { rootList: list(ROWS, [sub(1)]), 1: smart(layout) };
		switchToManualContent(config, '1');
		expect(config[1].type.layout).toBe(layout);
	});

	it('leaves other layouts alone, even non-conforming ones', () => {
		const config = { rootList: list(ROWS, [sub(1)]), 1: list(DOCK, [sub(2)]), 2: smart(GRID) };
		switchToManualContent(config, '2');
		expect(config[2].type.layout).toBe(GRID);
	});
});

describe('changing layout', () => {
	const headlessAfter = (from: number, to: number, headless: boolean) => {
		const target: any = { type: { layout: from, headless, maxItems: 4 } };
		applyLayout(target, to);
		expect(target.type.maxItems).toBe(4);
		return target.type.headless;
	};

	it('removes the header on entering Dock and restores it on leaving', () => {
		expect(headlessAfter(ROWS, DOCK, false)).toBe(true);
		for (const next of [ROWS, GRID, COLUMNS, FLYOUT, TABS]) expect(headlessAfter(DOCK, next, true)).toBe(false);
	});

	it('keeps "No header" between other layouts', () => {
		expect(headlessAfter(GRID, ROWS, true)).toBe(true);
		expect(headlessAfter(ROWS, GRID, false)).toBe(false);
	});
});
