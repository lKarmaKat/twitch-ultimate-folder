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

export function sourceKindRefusal(list: any, kind: string): Refusal | null {
	if (kind === CST.SOURCE_KIND_MANUAL || isAutomaticList(list) || allowsDirectChannels(list)) return null;
	return { key: 'noAutomaticContent', layout: effectiveLayout(list) };
}

/** Channels actually shown by a list of the tree: the others belong to "All other channels". */
export function getPlacedChannelIds(config: any, listId: string = 'rootList', ids = new Set<any>()): Set<any> {
	const list = config[listId];
	const holdsChannels = allowsDirectChannels(list);
	for (const item of list?.items ?? []) {
		if (item.type === CST.TYPE_LIST) getPlacedChannelIds(config, item.id, ids);
		else if (item.channel_id && holdsChannels) ids.add(item.channel_id);
	}
	return ids;
}
