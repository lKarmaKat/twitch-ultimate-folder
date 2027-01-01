import * as CST from '../constantes';

const isChannel = (item: any) => item.type !== CST.TYPE_LIST && item.channel_id > 0;

export function isOfflineRow(configManager: any, item: any): boolean {
	if (!isChannel(item)) return false;
	const channel = configManager.getChannel(item.channel_id);
	return !!channel && !channel.isLive;
}

export function orderRows(configManager: any, items: any[], sort: number, offline: number): any[] {
	const byName = (a: any, b: any) => ('' + a.channel.channel_name).localeCompare(b.channel.channel_name);
	const shown = (item: any) => {
		if (!isChannel(item)) return null;
		const channel = configManager.getChannel(item.channel_id);
		return channel && (channel.isLive || offline !== CST.OFFLINE_HIDDEN) ? { item, channel } : null;
	};

	if (sort !== CST.VIEWER_SORT && sort !== CST.ALPHA_SORT) {
		if (offline !== CST.OFFLINE_BOTTOM) return [...items];
		const last = items.filter(item => isOfflineRow(configManager, item));
		return [...items.filter(item => !last.includes(item)), ...last];
	}

	const rows = items.map(shown).filter(row => row !== null);
	const live = rows.filter(row => row.channel.isLive);
	const others = rows.filter(row => !row.channel.isLive);
	if (sort === CST.VIEWER_SORT) live.sort((a, b) => b.channel.viewer_count - a.channel.viewer_count);
	else live.sort(byName);
	others.sort(byName);
	const sorted = sort === CST.ALPHA_SORT && offline === CST.OFFLINE_MIXED
		? [...live, ...others].sort(byName)
		: [...live, ...others];

	const placed = new Set(sorted.map(row => row.item));
	const rest = items.filter(item => !placed.has(item));
	return [
		...sorted.map(row => row.item),
		...rest.filter(item => item.type !== CST.TYPE_LIST),
		...rest.filter(item => item.type === CST.TYPE_LIST)
	];
}

/** Live entries take the slots first, so an offline one never folds a live one away. */
export function foldRows(items: any[], max: number, renders: (item: any) => boolean, isOffline: (item: any) => boolean) {
	const renderable = items.filter(renders);
	if (max <= 0 || renderable.length <= max) return { visible: items, hidden: 0 };
	const kept = new Set([
		...renderable.filter(item => !isOffline(item)),
		...renderable.filter(isOffline)
	].slice(0, max));
	return { visible: items.filter(item => kept.has(item)), hidden: renderable.length - max };
}
