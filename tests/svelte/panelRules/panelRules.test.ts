import * as CST from '../../../src/constantes';
import { getPanelVisibility, hasOwnOpenIndicator, isLastOpener, opensOnClick, shownInParent, startsExpanded } from '../../../src/svelte/panelRules';

const {
	LIST_LAYOUT_STACK: ROWS, LIST_LAYOUT_FLYOUT: FLYOUT, LIST_LAYOUT_SPLIT: COLUMNS,
	LIST_LAYOUT_TABS: TABS, LIST_LAYOUT_GRID: GRID, LIST_LAYOUT_DOCK: DOCK
} = CST;

const channel = (id: number) => ({ id: `item${id}`, channel_id: id });
const sub = (id: number) => ({ id, type: CST.TYPE_LIST });
const separator = { id: 'sep1', type: CST.TYPE_SEPARATOR, name: '' };
const allOthers = { id: 'others', channel_id: CST.ALL_OTHER_CHANNELS };
const list = (layout: number, items: any[] = [], type: any = {}, name = 'a list') =>
	({ name, items, type: { layout, ...type }, source: { kind: CST.SOURCE_KIND_MANUAL } });

function shown(layout: number, type: any = {}, items: any[] = [channel(1)]) {
	const { shownIn, ...options } = getPanelVisibility({ 1: list(layout, items, type) }, '1');
	return Object.entries(options).filter(([, visible]) => visible).map(([key]) => key).sort();
}

const ALWAYS = 'alwaysShow';
const HEADER = ['height', 'badge', 'chevron', 'rounded', 'bar'];
const EXPANSION = ['expansion', 'alwaysShow'];
const expected = (...keys: string[]) => keys.sort();

describe('options shown per layout', () => {
	it('Rows', () => {
		expect(shown(ROWS)).toEqual(expected('sort', 'maxItems', 'offline', 'autoRotate', ...EXPANSION, 'headless', ...HEADER, 'icon', 'rail'));
	});

	it('Columns', () => {
		expect(shown(COLUMNS, {}, [sub(2)])).toEqual(expected('autoRotate', ...EXPANSION, 'headless', ...HEADER, 'icon', 'rail'));
	});

	it('Flyout', () => {
		expect(shown(FLYOUT)).toEqual(expected('sort', 'maxItems', 'offline', 'autoRotate', 'alwaysShow', ...HEADER, 'icon'));
	});

	it('Tabs', () => {
		expect(shown(TABS, {}, [sub(2)])).toEqual(expected('autoRotate', 'alwaysShow', 'height', 'badge', 'rounded', 'bar'));
	});

	it('Grid', () => {
		expect(shown(GRID)).toEqual(expected('columns', 'sort', 'maxItems', 'offline', 'autoRotate', ...EXPANSION, 'headless', ...HEADER, 'icon', 'rail'));
	});

	it('Dock', () => {
		expect(shown(DOCK)).toEqual(expected('liveHalo', 'sort', 'maxItems', 'offline', 'autoRotate', ...EXPANSION, 'headless', ...HEADER, 'icon'));
	});

	it.each([
		[ROWS, [ALWAYS, 'sort', 'maxItems', 'offline', 'headless', 'rail']],
		[GRID, [ALWAYS, 'columns', 'sort', 'maxItems', 'offline', 'headless', 'rail']],
		[DOCK, [ALWAYS, 'liveHalo', 'sort', 'maxItems', 'offline', 'headless']],
		[COLUMNS, [ALWAYS, 'headless', 'rail']]
	])('without header, layout %i', (layout, keys) => {
		expect(shown(layout, { headless: true }, layout === COLUMNS ? [sub(2)] : [channel(1)])).toEqual(expected(...keys));
	});

	it.each([FLYOUT, TABS])('ignores a stored "No header" on layout %i', layout => {
		expect(shown(layout, { headless: true })).toContain('height');
		expect(shown(layout, { headless: true })).not.toContain('headless');
	});
});

describe('options depending on the content', () => {
	it('offers "one sub-list at a time" only with sub-lists', () => {
		expect(shown(ROWS)).not.toContain('exclusive');
		expect(shown(ROWS, {}, [sub(2)])).toContain('exclusive');
		expect(shown(ROWS, { headless: true }, [sub(2)])).toContain('exclusive');
		expect(shown(FLYOUT, {}, [sub(2)])).toContain('exclusive');
		expect(shown(COLUMNS, {}, [sub(2)])).not.toContain('exclusive');
	});

	it('offers the sort on columns only when something is shown under them', () => {
		expect(shown(COLUMNS, {}, [sub(2)])).not.toContain('sort');
		expect(shown(COLUMNS, {}, [sub(2), channel(1)])).toContain('sort');
		expect(shown(COLUMNS, {}, [sub(2), separator])).toContain('sort');
		const config = { rootList: list(ROWS, [sub(1), allOthers]), 1: list(COLUMNS, [channel(1)]) };
		expect(getPanelVisibility(config, '1').sort).toBe(false);
	});

	it('hides the icon of a small header', () => {
		expect(shown(ROWS, { height: CST.HEADER_HEIGHT_SMALL })).not.toContain('icon');
	});

	it('hides the chevron next to the angle and cross icons, unless the header is too small to draw them', () => {
		expect(shown(ROWS, { iconType: 3 })).not.toContain('chevron');
		expect(shown(ROWS, { iconType: 4 })).not.toContain('chevron');
		expect(shown(ROWS, { iconType: 1 })).toContain('chevron');
		expect(shown(ROWS, { iconType: 3, height: CST.HEADER_HEIGHT_SMALL })).toContain('chevron');
		expect(hasOwnOpenIndicator(undefined)).toBe(false);
	});

	it('follows the rendered layout of an automatic list saved as tabs', () => {
		const smart = { ...list(TABS), source: { kind: CST.SOURCE_KIND_GAME } };
		const visibility = getPanelVisibility({ 1: smart }, '1');
		expect(visibility.sort).toBe(true);
		expect(visibility.expansion).toBe(true);
		expect(visibility.headless).toBe(false);
	});

	it('does not touch the stored config', () => {
		const config = { 1: list(TABS, [sub(2)], { headless: true, maxItems: 3 }) };
		const before = JSON.stringify(config);
		getPanelVisibility(config, '1');
		expect(JSON.stringify(config)).toBe(before);
	});
});

describe('column or tab of another list', () => {
	const config = {
		1: list(COLUMNS, [sub(3)], {}, 'Games'),
		2: list(TABS, [sub(4)], {}, 'Music'),
		3: list(ROWS, [channel(1), sub(5)], { headless: false }),
		4: list(GRID, [channel(2)], { height: CST.HEADER_HEIGHT_SMALL }),
		5: list(ROWS)
	};

	it('names the parent', () => {
		expect(shownInParent(config, '3')).toEqual({ layout: COLUMNS, name: 'Games' });
		expect(shownInParent(config, '4')).toEqual({ layout: TABS, name: 'Music' });
		expect(shownInParent(config, '5')).toBeNull();
	});

	it('still offers "one sub-list at a time" to a column or tab holding sub-lists', () => {
		expect(getPanelVisibility(config, '3').exclusive).toBe(true);
		expect(getPanelVisibility({ ...config, 4: list(ROWS, [sub(5)]) }, '4').exclusive).toBe(true);
		expect(getPanelVisibility({ ...config, 3: list(COLUMNS, [sub(5)]) }, '3').exclusive).toBe(false);
	});

	it('only keeps the icon among the opening and header options', () => {
		for (const id of ['3', '4']) {
			const visibility = getPanelVisibility(config, id);
			expect(visibility.icon).toBe(true);
			for (const key of ['expansion', 'headless', 'height', 'badge', 'chevron', 'rounded', 'bar', 'autoRotate'] as const) {
				expect(visibility[key]).toBe(false);
			}
		}
	});

	it('still offers "Always show", which keeps the ancestors visible', () => {
		expect(getPanelVisibility(config, '3').alwaysShow).toBe(true);
		expect(getPanelVisibility(config, '4').alwaysShow).toBe(true);
	});

	it('keeps the grid options in a tab but not in a column', () => {
		expect(getPanelVisibility(config, '4').columns).toBe(true);
		expect(getPanelVisibility({ ...config, 3: list(GRID) }, '3').columns).toBe(false);
	});
});

describe('ways to open a list', () => {
	const behavior = (startup: boolean, hover: boolean, click: boolean) => ({
		[CST.EXTENDED_ON_STARTUP]: startup, [CST.EXTENDEDS_ON_HOVER]: hover, [CST.EXTENDEDS_ON_CLICK]: click
	});

	it('opens on click when the saved config offers nothing', () => {
		expect(opensOnClick(behavior(false, false, false))).toBe(true);
		expect(opensOnClick(undefined)).toBe(true);
		expect(opensOnClick(behavior(true, false, false))).toBe(false);
		expect(opensOnClick(behavior(false, true, false))).toBe(false);
		expect(opensOnClick(behavior(false, false, true))).toBe(true);
	});

	it('lets a startup-only list reopen on click under an exclusive parent', () => {
		expect(opensOnClick(behavior(true, false, false), true)).toBe(true);
		expect(opensOnClick(behavior(false, true, false), true)).toBe(false);
		expect(opensOnClick(behavior(true, true, false), true)).toBe(false);
	});

	it('locks the only checked opener', () => {
		expect(isLastOpener(behavior(false, false, true), CST.EXTENDEDS_ON_CLICK)).toBe(true);
		expect(isLastOpener(behavior(false, true, false), CST.EXTENDEDS_ON_HOVER)).toBe(true);
		expect(isLastOpener(behavior(true, false, false), CST.EXTENDED_ON_STARTUP)).toBe(true);
		expect(isLastOpener(behavior(false, true, true), CST.EXTENDEDS_ON_CLICK)).toBe(false);
		expect(isLastOpener(behavior(false, false, true), CST.EXTENDEDS_ON_HOVER)).toBe(false);
		expect(isLastOpener(behavior(false, false, false), CST.SHOW_EVEN_IF_NO_LIVE)).toBe(false);
	});
});

describe('expanded on startup', () => {
	const startup = (layout: number, type: any = {}, kind: string = CST.SOURCE_KIND_MANUAL) =>
		startsExpanded({ ...list(layout, [], type), source: { kind }, behavior: { [CST.EXTENDED_ON_STARTUP]: true } });

	it('applies to lists that can be collapsed under their header', () => {
		for (const layout of [ROWS, COLUMNS, GRID, DOCK]) expect(startup(layout)).toBe(true);
		expect(startup(TABS, {}, CST.SOURCE_KIND_GAME)).toBe(true);
		expect(startup(TABS, { headless: true })).toBe(false);
	});

	it('is ignored by flyout, tabs and headerless lists', () => {
		expect(startup(FLYOUT)).toBe(false);
		expect(startup(TABS)).toBe(false);
		for (const layout of [ROWS, COLUMNS, GRID, DOCK]) expect(startup(layout, { headless: true })).toBe(false);
	});
});
