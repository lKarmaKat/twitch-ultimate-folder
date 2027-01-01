import * as CST from '../constantes';
import { getSmartMatchedChannels } from './smartList';
import { showsDirectChannels, getShownChannelIds, getPlacedChannelIds } from './layoutRules';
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

export function countChannels(configManager: any, listId: string, categoryId: string | null = null): { live: number, total: number } {
	const config = configManager.selectedConfig;
	const list = config[listId];
	let live = 0;
	let total = 0;

	if (list?.source && list.source.kind !== CST.SOURCE_KIND_MANUAL) {
		const matched = getSmartMatchedChannels(configManager, listId, categoryId);
		live = matched.filter(ch => ch.isLive).length;
		total = matched.length;
	} else {
		const ids = getShownChannelIds(config, listId);
		if (ids.delete(CST.ALL_OTHER_CHANNELS)) {
			const placed = getPlacedChannelIds(config);
			for (const ch of configManager.channelsPickRef) {
				if (!placed.has(ch.channel_id)) ids.add(ch.channel_id);
			}
		}
		for (const id of ids) {
			if (configManager.getChannel(id)) total++;
			if (configManager.getLiveChannel(id)) live++;
		}
	}

	for (const item of list?.items ?? []) {
		if (item.type !== CST.TYPE_LIST) continue;
		const sub = countChannels(configManager, item.id);
		live += sub.live;
		total += sub.total;
	}
	return { live, total };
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

/**
 * A list shows content if it is flagged "show even if offline", holds a live
 * channel, "all others", a smartList match, or a sub-list that does. Shared with Display.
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
		} else if (showsDirectChannels(configManager.selectedConfig, list) && configManager.getLiveChannel(item.channel_id)) return true;
	}
	return false;
}
