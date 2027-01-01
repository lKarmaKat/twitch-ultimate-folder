import * as CST from '../constantes';

const ALLOWED_SUB_LAYOUTS: Record<number, number[]> = {
	[CST.LIST_LAYOUT_STACK]: CST.LIST_LAYOUT_OPTIONS.map(o => o.id),
	[CST.LIST_LAYOUT_FLYOUT]: [CST.LIST_LAYOUT_STACK, CST.LIST_LAYOUT_SPLIT, CST.LIST_LAYOUT_TABS, CST.LIST_LAYOUT_GRID, CST.LIST_LAYOUT_DOCK],
	[CST.LIST_LAYOUT_SPLIT]: [CST.LIST_LAYOUT_STACK, CST.LIST_LAYOUT_SPLIT],
	[CST.LIST_LAYOUT_TABS]: [CST.LIST_LAYOUT_STACK, CST.LIST_LAYOUT_SPLIT, CST.LIST_LAYOUT_GRID, CST.LIST_LAYOUT_DOCK],
	[CST.LIST_LAYOUT_GRID]: [CST.LIST_LAYOUT_SPLIT, CST.LIST_LAYOUT_GRID, CST.LIST_LAYOUT_DOCK],
	[CST.LIST_LAYOUT_DOCK]: []
};

const LAYOUTS_WITHOUT_CHANNELS = [CST.LIST_LAYOUT_SPLIT, CST.LIST_LAYOUT_TABS];

export type Refusal =
	| { key: 'automaticList' | 'noSubLists' | 'holdsAllOthers' }
	| { key: 'notInParent' | 'subListLayout' | 'noAutomaticContent', layout: number };

export function isAutomaticList(list: any): boolean {
	return (list?.source?.kind ?? CST.SOURCE_KIND_MANUAL) !== CST.SOURCE_KIND_MANUAL;
}

/** The layout a list renders with. The stored one is never rewritten. */
export function effectiveLayout(list: any): number {
	const stored = list?.type?.layout ?? CST.LIST_LAYOUT_STACK;
	return isAutomaticList(list) && LAYOUTS_WITHOUT_CHANNELS.includes(stored) ? CST.LIST_LAYOUT_STACK : stored;
}

/** Where a list puts its offline channels: they have no viewers to be mixed in by. */
export function offlineMode(list: any): number {
	const stored = list?.type?.[CST.TYPE_OFFLINE] ?? CST.OFFLINE_HIDDEN;
	if (stored === CST.OFFLINE_HIDDEN || isAutomaticList(list)) return CST.OFFLINE_HIDDEN;
	return list.sort === CST.VIEWER_SORT ? CST.OFFLINE_BOTTOM : stored;
}

export function allowsDirectChannels(list: any): boolean {
	return !LAYOUTS_WITHOUT_CHANNELS.includes(effectiveLayout(list));
}

export function isSubLayoutAllowed(parentLayout: number, childLayout: number): boolean {
	return (ALLOWED_SUB_LAYOUTS[parentLayout] ?? ALLOWED_SUB_LAYOUTS[CST.LIST_LAYOUT_STACK]).includes(childLayout);
}

function isAllOthersItem(item: any): boolean {
	return item.channel_id < 0;
}

function isChannelItem(item: any): boolean {
	return item.type !== CST.TYPE_LIST && item.type !== CST.TYPE_SEPARATOR && item.channel_id !== undefined && !isAllOthersItem(item);
}

export function countDirectChannels(list: any): number {
	return (list?.items ?? []).filter(isChannelItem).length;
}

export function removeDirectChannels(list: any): void {
	list.items = list.items.filter((item: any) => !isChannelItem(item));
}

export function canDropInto(config: any, targetId: string, item: any): boolean {
	const target = config[targetId];
	if (!target || isAutomaticList(target)) return false;
	if (item.type === CST.TYPE_SEPARATOR) return true;
	if (item.type === CST.TYPE_LIST) return isSubLayoutAllowed(effectiveLayout(target), effectiveLayout(config[item.id]));
	if (isAllOthersItem(item)) return effectiveLayout(target) !== CST.LIST_LAYOUT_TABS;
	return allowsDirectChannels(target);
}

export function applyLayout(list: any, next: number): void {
	const previous = list.type.layout;
	list.type.layout = next;
	if (next === CST.LIST_LAYOUT_DOCK) list.type[CST.TYPE_HEADLESS] = true;
	else if (previous === CST.LIST_LAYOUT_DOCK) list.type[CST.TYPE_HEADLESS] = false;
}

/** Layout given to a sub-list created inside `parent`, or null when it can hold none. */
export function newSubListLayout(parent: any): number | null {
	const parentLayout = effectiveLayout(parent);
	return [CST.LIST_LAYOUT_STACK, parentLayout].find(layout => isSubLayoutAllowed(parentLayout, layout)) ?? null;
}

function parentsOf(config: any, listId: string): any[] {
	return Object.values(config).filter((list: any) =>
		list.items?.some((item: any) => item.type === CST.TYPE_LIST && String(item.id) === String(listId)));
}

export function layoutRefusal(config: any, listId: string, layout: number): Refusal | null {
	const list = config[listId];
	if (isAutomaticList(list) && LAYOUTS_WITHOUT_CHANNELS.includes(layout)) return { key: 'automaticList' };

	if (layout === CST.LIST_LAYOUT_TABS && list.items?.some(isAllOthersItem)) return { key: 'holdsAllOthers' };

	for (const parent of parentsOf(config, listId)) {
		const parentLayout = effectiveLayout(parent);
		if (!isSubLayoutAllowed(parentLayout, layout)) return { key: 'notInParent', layout: parentLayout };
	}

	for (const item of list.items ?? []) {
		if (item.type !== CST.TYPE_LIST || !config[item.id]) continue;
		const childLayout = effectiveLayout(config[item.id]);
		if (isSubLayoutAllowed(layout, childLayout)) continue;
		return ALLOWED_SUB_LAYOUTS[layout]?.length ? { key: 'subListLayout', layout: childLayout } : { key: 'noSubLists' };
	}
	return null;
}

/** An automatic list renders as rows: keeps it so when the stored layout would now be refused. */
export function switchToManualContent(config: any, listId: string): void {
	const list = config[listId];
	const shown = effectiveLayout(list);
	list.source.kind = CST.SOURCE_KIND_MANUAL;
	const stored = list.type?.layout ?? CST.LIST_LAYOUT_STACK;
	if (stored === shown || !layoutRefusal(config, listId, stored)) return;
	list.type.layout = shown;
	if (stored === CST.LIST_LAYOUT_TABS) list.type[CST.TYPE_HEADLESS] = false;
}

export function sourceKindRefusal(list: any, kind: string): Refusal | null {
	if (kind === CST.SOURCE_KIND_MANUAL || isAutomaticList(list) || allowsDirectChannels(list)) return null;
	return { key: 'noAutomaticContent', layout: effectiveLayout(list) };
}

function hasAllOthersBlock(config: any, listId: string = 'rootList'): boolean {
	const list = config[listId];
	const rendersItems = effectiveLayout(list) !== CST.LIST_LAYOUT_TABS;
	return (list?.items ?? []).some((item: any) => item.type === CST.TYPE_LIST
		? hasAllOthersBlock(config, item.id)
		: rendersItems && isAllOthersItem(item));
}

/** Saved columns keep their channels while no "All other channels" block could take them in. */
export function showsDirectChannels(config: any, list: any): boolean {
	return allowsDirectChannels(list) || (effectiveLayout(list) === CST.LIST_LAYOUT_SPLIT && !hasAllOthersBlock(config));
}

/** Channel ids a list renders itself, the "All other channels" one included. */
export function getShownChannelIds(config: any, listId: string): Set<any> {
	const list = config[listId];
	const showsChannels = showsDirectChannels(config, list);
	const rendersBlock = effectiveLayout(list) !== CST.LIST_LAYOUT_TABS;
	return new Set((list?.items ?? [])
		.filter((item: any) => item.channel_id && (showsChannels || (rendersBlock && isAllOthersItem(item))))
		.map((item: any) => item.channel_id));
}

/** Channels shown somewhere in the tree: the others belong to "All other channels". */
export function getPlacedChannelIds(config: any, listId: string = 'rootList', ids = new Set<any>()): Set<any> {
	getShownChannelIds(config, listId).forEach(id => ids.add(id));
	for (const item of config[listId]?.items ?? []) {
		if (item.type === CST.TYPE_LIST) getPlacedChannelIds(config, item.id, ids);
	}
	return ids;
}
