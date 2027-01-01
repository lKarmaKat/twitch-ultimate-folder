import * as CST from '../constantes';
import { getSourceGames } from './smartList';

const NO_ICON = 0;

/** Fills the keys missing from configs saved before these options existed, in place. */
export function applyListDefaults(list: any): void {
	if (!list) return;
	for (const opt of CST.STYLE_OPTIONS) {
		const group = list.style?.[opt.group];
		if (group && group[opt.key] === undefined) group[opt.key] = false;
	}
	if (list.type) {
		if (list.type.height === undefined) list.type.height = CST.HEADER_HEIGHT_MEDIUM;
		for (const opt of CST.TYPE_OPTIONS) {
			if (list.type[opt.key] === undefined) list.type[opt.key] = false;
		}
		if (list.type.layout === undefined) list.type.layout = CST.LIST_LAYOUT_STACK;
		if (list.type.columns === undefined) list.type.columns = 2;
		if (list.type.maxItems === undefined) list.type.maxItems = 0;
	}
	if (list.source === undefined) list.source = CST.createDefaultSource();
	const others = list.items?.find((i: any) => i.channel_id === CST.ALL_OTHER_CHANNELS);
	if (others && others.sort === undefined) others.sort = CST.ALPHA_SORT;
	if (others && others.type === undefined) others.type = CST.ALL_OTHER_HEADER_NONE;
	if (others && others.height === undefined) others.height = CST.HEADER_HEIGHT_MEDIUM;
	if (others && others.iconType === undefined) others.iconType = NO_ICON;
}

function snapshotItem(item: any) {
	if (item.type === CST.TYPE_LIST) return { id: item.id, type: item.type };
	if (item.type === CST.TYPE_SEPARATOR) return { id: item.id, type: item.type, name: item.name ?? '' };
	const { id, channel_id, sort, type, height, iconType } = item;
	return channel_id < 0 ? { id, channel_id, sort, type, height, iconType } : { id, channel_id };
}

function sortKeys(_key: string, value: any) {
	if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
	return Object.fromEntries(Object.keys(value).sort().map(k => [k, value[k]]));
}

/**
 * Comparable form of a config: only the lists reachable from the root, with
 * defaults applied so that merely opening a list's options changes nothing.
 */
export function snapshotConfig(config: any): string {
	if (!config) return '';
	const copy = JSON.parse(JSON.stringify(config));
	const lists: Record<string, any> = {};
	const visit = (id: string) => {
		const list = copy[id];
		if (!list || lists[id]) return;
		applyListDefaults(list);
		if (list.source && !Array.isArray(list.source.games)) list.source.games = getSourceGames(list.source);
		lists[id] = list;
		for (const item of list.items ?? []) if (item.type === CST.TYPE_LIST) visit(item.id);
		list.items = (list.items ?? []).map(snapshotItem);
	};
	visit('rootList');
	return JSON.stringify(lists, sortKeys);
}
