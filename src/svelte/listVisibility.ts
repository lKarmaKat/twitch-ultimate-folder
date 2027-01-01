import * as CST from '../constantes';
import { getSmartMatchedChannels } from './smartList';
import { effectiveLayout, showsDirectChannels, getShownChannelIds, getPlacedChannelIds, offlineMode } from './layoutRules';
import { isHeadless } from './panelRules';

/**
 * Does the config hold at least one channel anywhere in the tree? Tells
 * "nothing configured" from "configured, but nobody live". A smartList counts
 * as configured on its rule alone: 0 current matches isn't "nothing set up".
 */
export function hasAnyChannel(configManager: any, listId: string): boolean {
	const list = configManager?.selectedConfig?.[listId];
	if (!list) return false;

	if (list.source && list.source.kind !== CST.SOURCE_KIND_MANUAL) return true;

	for (const item of list.items ?? []) {
		if (item.type === CST.TYPE_LIST) {
			if (hasAnyChannel(configManager, item.id)) return true;
		} else if (item.channel_id !== undefined && item.channel_id !== null) {
			return true;
		}
	}
	return false;
}

function getOwnChannelIds(configManager: any, listId: string, categoryId: string | null = null): Set<any> {
	const config = configManager.selectedConfig;
	const list = config[listId];

	if (list?.source && list.source.kind !== CST.SOURCE_KIND_MANUAL) {
		return new Set(getSmartMatchedChannels(configManager, listId, categoryId).map(ch => ch.channel_id));
	}

	const ids = getShownChannelIds(config, listId);
	if (ids.delete(CST.ALL_OTHER_CHANNELS)) {
		const placed = getPlacedChannelIds(config);
		for (const ch of configManager.channelsPickRef) {
			if (!placed.has(ch.channel_id)) ids.add(ch.channel_id);
		}
	}
	return ids;
}

function getSubListIds(configManager: any, listId: string): string[] {
	return (configManager.selectedConfig[listId]?.items ?? [])
		.filter((item: any) => item.type === CST.TYPE_LIST)
		.map((item: any) => item.id);
}

export function countChannels(configManager: any, listId: string, categoryId: string | null = null): { live: number, total: number } {
	let live = 0;
	let total = 0;

	for (const id of getOwnChannelIds(configManager, listId, categoryId)) {
		if (configManager.getChannel(id)) total++;
		if (configManager.getLiveChannel(id)) live++;
	}

	for (const subListId of getSubListIds(configManager, listId)) {
		const sub = countChannels(configManager, subListId);
		live += sub.live;
		total += sub.total;
	}
	return { live, total };
}

function sortLikeRows(channels: any[], sort: number): any[] {
	if (sort === CST.VIEWER_SORT) return [...channels].sort((a, b) => b.viewer_count - a.viewer_count);
	if (sort === CST.ALPHA_SORT) return [...channels].sort((a, b) => ('' + a.channel_name).localeCompare(b.channel_name));
	return channels;
}

/** Live channels of a list and its sub-lists, each one once, in the order its rows show them. */
export function getLiveChannels(configManager: any, listId: string, categoryId: string | null = null, found = new Map<any, any>()): any[] {
	const config = configManager.selectedConfig;
	const list = config[listId];
	const automatic = !!list?.source && list.source.kind !== CST.SOURCE_KIND_MANUAL;
	const storedSort = list?.sort ?? CST.CUSTOM_SORT;
	const sort = automatic && storedSort === CST.CUSTOM_SORT ? CST.VIEWER_SORT : storedSort;

	const toLive = (ids: any[]) => ids.map(id => configManager.getLiveChannel(id)).filter(Boolean);
	const add = (channels: any[]) => channels.forEach(channel => found.set(channel.channel_id, channel));

	const ownIds = [...getOwnChannelIds(configManager, listId, categoryId)];
	if (automatic || sort !== CST.CUSTOM_SORT) {
		const direct = new Set((list?.items ?? []).map((item: any) => item.channel_id));
		add(sortLikeRows(toLive(automatic ? ownIds : ownIds.filter(id => direct.has(id))), sort));
	}

	const shown = new Set(ownIds);
	for (const item of list?.items ?? []) {
		if (item.type === CST.TYPE_LIST) {
			getLiveChannels(configManager, item.id, null, found);
		} else if (automatic) {
			continue;
		} else if (item.channel_id < 0) {
			const placed = getPlacedChannelIds(config);
			const others = configManager.channelsPickRef.filter((ch: any) => ch.isLive && !placed.has(ch.channel_id));
			add(sortLikeRows(others, item.sort ?? CST.VIEWER_SORT));
		} else if (sort === CST.CUSTOM_SORT && shown.has(item.channel_id)) {
			add(toLive([item.channel_id]));
		}
	}
	return [...found.values()];
}

/** An empty list still has a header to show when it is flagged "show even if offline". */
export function hasAlwaysShownList(configManager: any, listId: string): boolean {
	const config = configManager?.selectedConfig;
	return (config?.[listId]?.items ?? []).some((item: any) => {
		if (item.type !== CST.TYPE_LIST) return false;
		const child = config[item.id];
		return (!!child?.behavior?.[CST.SHOW_EVEN_IF_NO_LIVE] && !isHeadless(child))
			|| hasAlwaysShownList(configManager, item.id);
	});
}

function hasUnplacedChannel(configManager: any): boolean {
	const placed = getPlacedChannelIds(configManager.selectedConfig);
	return configManager.channelsPickRef.some((ch: any) => !placed.has(ch.channel_id));
}

export function getRowChannel(configManager: any, list: any, channelId: any): any {
	return offlineMode(list) === CST.OFFLINE_HIDDEN
		? configManager.getLiveChannel(channelId)
		: configManager.getChannel(channelId);
}

/** Whether the body of a list puts anything on screen when it is rendered without its header. */
export function hasShownContent(configManager: any, listId: string): boolean {
	const config = configManager?.selectedConfig;
	const list = config?.[listId];
	if (!list) return false;

	const automatic = !!list.source && list.source.kind !== CST.SOURCE_KIND_MANUAL;
	if (automatic && getSmartMatchedChannels(configManager, listId).some(ch => ch.isLive)) return true;

	const layout = effectiveLayout(list);
	const groupsSubLists = layout === CST.LIST_LAYOUT_SPLIT || layout === CST.LIST_LAYOUT_TABS;
	return (list.items ?? []).some((item: any) => {
		if (item.type === CST.TYPE_LIST) {
			return groupsSubLists || isHeadless(config[item.id])
				? hasShownContent(configManager, item.id)
				: hasVisibleContent(configManager, item.id);
		}
		if (automatic) return false;
		if (item.channel_id < 0) {
			return layout !== CST.LIST_LAYOUT_TABS
				&& (item.type === CST.ALL_OTHER_HEADER_SORTABLE || hasUnplacedChannel(configManager));
		}
		return showsDirectChannels(config, list) && !!getRowChannel(configManager, list, item.channel_id);
	});
}

/**
 * A list shows content if it is flagged "show even if offline", holds a channel
 * it has a row for, "all others", a smartList match, or a sub-list that does. Shared with Display.
 */
export function hasVisibleContent(configManager: any, listId: string): boolean {
	const list = configManager?.selectedConfig?.[listId];
	if (!list) return false;

	if (list.behavior?.[CST.SHOW_EVEN_IF_NO_LIVE]) return true;

	if (list.source && list.source.kind !== CST.SOURCE_KIND_MANUAL) {
		if (getSmartMatchedChannels(configManager, listId).length > 0) return true;
	}

	for (const item of list.items ?? []) {
		if (item.channel_id < 0) return true;
		if (item.type === CST.TYPE_LIST) {
			if (hasVisibleContent(configManager, item.id)) return true;
		} else if (showsDirectChannels(configManager.selectedConfig, list) && getRowChannel(configManager, list, item.channel_id)) return true;
	}
	return false;
}
