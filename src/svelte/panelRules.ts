import * as CST from '../constantes';
import { effectiveLayout, showsDirectChannels, countDirectChannels, allowsDirectChannels, isAutomaticList } from './layoutRules';
import { ICON_ANGLE, ICON_PLUS, ICON_X } from './components/icons/ids';

const OPENERS = [CST.EXTENDED_ON_STARTUP, CST.EXTENDEDS_ON_HOVER, CST.EXTENDEDS_ON_CLICK];

/** A list with no way to (re)open, once an exclusive parent closed it or as saved before the lock, opens on click. */
export function opensOnClick(behavior: any, exclusiveChild = false): boolean {
	return !!behavior?.[CST.EXTENDEDS_ON_CLICK]
		|| !OPENERS.some(id => behavior?.[id])
		|| (exclusiveChild && !behavior?.[CST.EXTENDEDS_ON_HOVER]);
}

export function isHeadless(list: any): boolean {
	return CST.LIST_LAYOUTS_WITH_HEADLESS.includes(list?.type?.layout ?? CST.LIST_LAYOUT_STACK) && !!list?.type?.[CST.TYPE_HEADLESS];
}

/** "Expanded on startup" is ignored by lists that cannot be collapsed under their header. */
export function startsExpanded(list: any): boolean {
	const layout = effectiveLayout(list);
	return !!list?.behavior?.[CST.EXTENDED_ON_STARTUP]
		&& !isHeadless(list) && layout !== CST.LIST_LAYOUT_FLYOUT && layout !== CST.LIST_LAYOUT_TABS;
}

export function isLastOpener(behavior: any, id: number): boolean {
	return OPENERS.includes(id) && !!behavior?.[id] && OPENERS.every(other => other === id || !behavior[other]);
}

export function hasOwnOpenIndicator(iconType: number | undefined): boolean {
	return iconType === ICON_ANGLE || iconType === ICON_PLUS || iconType === ICON_X;
}

/** The Columns or Tabs list showing this one as a column or a tab, if any. */
export function shownInParent(config: any, listId: string): { layout: number, name: string } | null {
	for (const list of Object.values<any>(config)) {
		const layout = effectiveLayout(list);
		if (layout !== CST.LIST_LAYOUT_SPLIT && layout !== CST.LIST_LAYOUT_TABS) continue;
		if (list.items?.some((item: any) => item.type === CST.TYPE_LIST && String(item.id) === String(listId))) {
			return { layout, name: list.name };
		}
	}
	return null;
}

function sortReorders(config: any, list: any): boolean {
	const layout = effectiveLayout(list);
	if (layout === CST.LIST_LAYOUT_TABS) return false;
	if (layout !== CST.LIST_LAYOUT_SPLIT) return true;
	return (showsDirectChannels(config, list) && countDirectChannels(list) > 0)
		|| !!list.items?.some((item: any) => item.type === CST.TYPE_SEPARATOR);
}

/** Which options of a list's panel change something on screen. Hidden ones keep their stored value. */
export function getPanelVisibility(config: any, listId: string) {
	const list = config[listId];
	const layout = effectiveLayout(list);
	const storedLayout = list.type?.layout ?? CST.LIST_LAYOUT_STACK;
	const parent = shownInParent(config, listId);
	const inColumn = parent?.layout === CST.LIST_LAYOUT_SPLIT;

	const headless = !parent && CST.LIST_LAYOUTS_WITH_HEADLESS.includes(storedLayout);
	const hasHeader = !parent && !(headless && list.type?.[CST.TYPE_HEADLESS]);
	const groupsSubLists = layout === CST.LIST_LAYOUT_SPLIT || layout === CST.LIST_LAYOUT_TABS;
	const hasSubLists = !!list.items?.some((item: any) => item.type === CST.TYPE_LIST);
	const smallHeader = list.type?.height === CST.HEADER_HEIGHT_SMALL;

	return {
		shownIn: parent,

		columns: layout === CST.LIST_LAYOUT_GRID && !inColumn,
		liveHalo: layout === CST.LIST_LAYOUT_DOCK && !inColumn,

		sort: sortReorders(config, list),
		maxItems: !groupsSubLists,
		offline: !isAutomaticList(list)
			&& (allowsDirectChannels(list) || (showsDirectChannels(config, list) && countDirectChannels(list) > 0)),
		autoRotate: hasHeader,

		expansion: hasHeader && layout !== CST.LIST_LAYOUT_FLYOUT && layout !== CST.LIST_LAYOUT_TABS,
		exclusive: !groupsSubLists && hasSubLists,
		alwaysShow: true,

		headless,
		height: hasHeader,
		icon: !!parent || (hasHeader && layout !== CST.LIST_LAYOUT_TABS && !smallHeader),
		badge: hasHeader,
		chevron: hasHeader && layout !== CST.LIST_LAYOUT_TABS && (smallHeader || !hasOwnOpenIndicator(list.type?.iconType)),
		rounded: hasHeader,

		bar: hasHeader,
		rail: !CST.LIST_LAYOUTS_WITHOUT_RAIL.includes(layout) && layout !== CST.LIST_LAYOUT_TABS
	};
}
