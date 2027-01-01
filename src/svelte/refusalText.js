import * as CST from '../constantes.js';

export function refusalText(translate, refusal) {
	if (!refusal) return null;
	const name = CST.LIST_LAYOUT_OPTIONS.find(o => o.id === refusal.layout)?.name;
	return translate(`layoutRules.${refusal.key}`, { values: { layout: name ? translate(name) : '' } });
}
