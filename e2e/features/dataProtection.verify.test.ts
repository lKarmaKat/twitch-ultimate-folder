import { expect, test } from '@playwright/test';
import { PopupPage } from '../pages/popup.page';
import { config, channelsRef } from '../const';
import * as CST from '../../src/constantes';

let popupPage: PopupPage;
const clone = (o: any) => JSON.parse(JSON.stringify(o));

const chowh1 = { id: 'i1', channel_id: '117168642' };
const bobRoss = { id: 'i2', channel_id: '105458682' };
const separator = { id: 'sep1', type: CST.TYPE_SEPARATOR, name: 'Friends' };
const allOthers = { id: 'others', channel_id: CST.ALL_OTHER_CHANNELS };
const sub = (id: number) => ({ id, type: CST.TYPE_LIST });

const wrap = (c: any) => ({ userId: 0, currentConfig: 'liste principale', configsList: [c] });

function build(items: any[]) {
	const c = clone(config);
	c['1'] = { ...CST.createNewList(), id: 'list 1', name: 'Target', items: clone(items) };
	c['2'] = { ...CST.createNewList(), id: 'list 2', name: 'Child', items: [clone(bobRoss)] };
	c.rootList.items = [sub(1)];
	return wrap(c);
}

// Saved before source, layout and the newer options existed.
function legacyConf() {
	const c = clone(config);
	c['20'] = clone(c['10']);
	Object.assign(c['20'], {
		id: 'list 20', name: 'list 20', items: [],
		source: { kind: CST.SOURCE_KIND_GAME, game_id: '509658', game_name: 'ARC Raiders' }
	});
	c.rootList.items.push(sub(20), clone(allOthers));
	return wrap(c);
}

test.beforeEach(async ({ page }) => {
	popupPage = new PopupPage(page);
	await page.addInitScript(() => {
		window.chrome = {
			runtime: {
				id: 'fake-extension-id',
				getURL: (path: string) => `http://localhost:4173/${path}`,
				onMessage: {
					addListener: (callback: (msg: any) => void) => { (window as any).__messageListener = callback; },
					removeListener: () => {},
					hasListener: () => false
				},
				sendMessage: (msg: any) => {
					((window as any).__sentMessages ??= []).push(JSON.parse(JSON.stringify(msg)));
					return Promise.resolve(msg.type === 'SAVE_CHANNELS_LIST' ? { ok: (window as any).__saveOk ?? true } : undefined);
				},
				connect: (...args: any[]) => {
					const info = args.length > 1 ? args[1] : args[0];
					return {
						onMessage: {
							addListener: (callback: (msg: any) => void) => {
								(window as any).__portCallbackMap ??= {};
								(window as any).__portCallbackMap[info.name] = callback;
							}
						},
						onDisconnect: { addListener: () => {} },
						postMessage: () => {}
					};
				}
			}
		} as any;
	});
	await page.goto('assets/twitch-copy.html');
	await page.addScriptTag({ url: 'http://localhost:4173/content_script.js' });
	await page.waitForFunction(() => (window as any).__messageListener);
	await page.evaluate(type => (window as any).__messageListener({ type }), CST.DISPLAY_POPUP);
	await page.waitForSelector('#inner-iframe');
});

async function setup(conf: any) {
	await popupPage.sendDefaultConf(conf, channelsRef);
	await popupPage.sendAuth(CST.AUTH_READY);
	await popupPage.getSaveButton().waitFor();
}

async function save() {
	const before = (await popupPage.getSentMessages(CST.SAVE_CHANNELS_LIST)).length;
	await popupPage.clickSave();
	await expect.poll(async () => (await popupPage.getSentMessages(CST.SAVE_CHANNELS_LIST)).length).toBe(before + 1);
	return (await popupPage.getSentMessages(CST.SAVE_CHANNELS_LIST))[before].data;
}

async function expectClosedWithoutWarning() {
	await popupPage.clickClose();
	await expect.poll(async () => (await popupPage.getSentMessages('HIDE_POPUP')).length).toBe(1);
	await expect(popupPage.getDialog('close-confirm')).toHaveCount(0);
}

async function expectCloseWarning() {
	await popupPage.clickClose();
	await expect(popupPage.getDialog('close-confirm')).toBeVisible();
	expect(await popupPage.getSentMessages('HIDE_POPUP')).toHaveLength(0);
}

test.describe('closing the config popup', () => {
	test('unsaved changes warn, cancel keeps them and confirm closes', async () => {
		await setup(build([chowh1]));
		await popupPage.openListSettings('list-1');
		await popupPage.renameSelectedList('Renamed');

		await expectCloseWarning();
		await popupPage.cancelDialog('close-confirm');
		await expect(popupPage.getDialog('close-confirm')).toHaveCount(0);
		await expect(popupPage.getSelectedListName()).toHaveValue('Renamed');
		expect(await popupPage.getSentMessages('HIDE_POPUP')).toHaveLength(0);

		await expectCloseWarning();
		await popupPage.acceptDialog('close-confirm');
		await expect.poll(async () => (await popupPage.getSentMessages('HIDE_POPUP')).length).toBe(1);
		expect(await popupPage.getSentMessages(CST.SAVE_CHANNELS_LIST)).toHaveLength(0);
	});

	test('no warning when nothing changed', async () => {
		await setup(legacyConf());
		await expectClosedWithoutWarning();
	});

	test('no warning after only opening the settings of several lists', async () => {
		await setup(legacyConf());
		for (const [listId, name] of [['list-10', 'list 10'], ['list-20', 'list 20']]) {
			await popupPage.openListSettings(listId);
			await expect(popupPage.getSelectedListName()).toHaveValue(name);
		}
		await popupPage.openAllOthersSettings();
		await expect(popupPage.getSelectedListName()).toHaveValue('');
		await expectClosedWithoutWarning();
	});

	test('no warning right after a successful save', async () => {
		await setup(build([chowh1]));
		await popupPage.openListSettings('list-1');
		await popupPage.renameSelectedList('Renamed');

		expect((await save())['1'].name).toBe('Renamed');
		await expect(popupPage.getSaveButton()).toHaveText('Saved');
		await expectClosedWithoutWarning();
	});
});

test.describe('switching a list to an automatic rule', () => {
	const items = [chowh1, sub(2), separator];

	async function requestRule() {
		await popupPage.openListSettings('list-1');
		const saved = await save();
		await popupPage.chooseInPanel('List content', 'By game');
		return saved;
	}

	test('cancel changes nothing', async () => {
		await setup(build(items));
		const saved = await requestRule();
		await expect(popupPage.getDialog('clear-list-confirm')).toContainText('every channel, sub-list and separator in “Target”');
		await popupPage.cancelDialog('clear-list-confirm');

		await expect(popupPage.getDialog('clear-list-confirm')).toHaveCount(0);
		expect(await save()).toEqual(saved);
	});

	test('confirm empties that list only', async () => {
		await setup(build(items));
		const expected = await requestRule();
		await popupPage.acceptDialog('clear-list-confirm');

		Object.assign(expected['1'], { items: [], sort: CST.VIEWER_SORT });
		expected['1'].source.kind = CST.SOURCE_KIND_GAME;
		expect(await save()).toEqual(expected);
	});

	test('an empty list is switched without a dialog', async () => {
		await setup(build([]));
		await requestRule();

		await expect(popupPage.getDialog('clear-list-confirm')).toHaveCount(0);
		expect((await save())['1'].source.kind).toBe(CST.SOURCE_KIND_GAME);
	});
});

for (const { layoutName, layout, kept } of [
	{ layoutName: 'Columns', layout: CST.LIST_LAYOUT_SPLIT, kept: [sub(2), separator, allOthers] },
	{ layoutName: 'Tabs', layout: CST.LIST_LAYOUT_TABS, kept: [sub(2), separator] }
]) {
	test.describe(`switching a list to ${layoutName}`, () => {
		const items = [chowh1, bobRoss, ...kept];

		async function requestLayout() {
			await popupPage.openListSettings('list-1');
			const saved = await save();
			await popupPage.chooseInPanel('Layout', layoutName);
			return saved;
		}

		test('cancel changes nothing', async () => {
			await setup(build(items));
			const saved = await requestLayout();
			await expect(popupPage.getDialog('layout-confirm')).toContainText('2 channels will be removed from “Target”');
			await popupPage.cancelDialog('layout-confirm');

			await expect(popupPage.getDialog('layout-confirm')).toHaveCount(0);
			await expect(popupPage.getPanelValue('Layout')).not.toHaveText(layoutName);
			expect(await save()).toEqual(saved);
		});

		test('confirm removes the direct channels and nothing else', async () => {
			await setup(build(items));
			const expected = await requestLayout();
			await popupPage.acceptDialog('layout-confirm');

			expected['1'].items = expected['1'].items.filter((item: any) => ![chowh1.id, bobRoss.id].includes(item.id));
			expected['1'].type.layout = layout;
			const saved = await save();
			expect(saved).toEqual(expected);
			expect(saved['1'].items).toHaveLength(kept.length);
		});

		test('a list without direct channels is switched without a dialog', async () => {
			await setup(build(kept));
			const expected = await requestLayout();

			await expect(popupPage.getDialog('layout-confirm')).toHaveCount(0);
			expected['1'].type.layout = layout;
			expect(await save()).toEqual(expected);
		});
	});
}

test.describe('failed save', () => {
	async function failToSave() {
		await setup(build([chowh1]));
		await popupPage.openListSettings('list-1');
		await popupPage.renameSelectedList('Renamed');
		await popupPage.setSaveReply(false);
		expect((await save())['1'].name).toBe('Renamed');
	}

	test('shows an error instead of "Saved" and closing still warns', async () => {
		await failToSave();

		await expect(popupPage.getSaveError()).toHaveText('Save failed. Your changes are not saved.');
		await expect(popupPage.getSaveButton()).toHaveText('Save');
		await expectCloseWarning();
	});

	test('a later successful save clears the error and the warning', async () => {
		await failToSave();
		await expect(popupPage.getSaveError()).toBeVisible();
		await popupPage.setSaveReply(true);

		expect((await save())['1'].name).toBe('Renamed');
		await expect(popupPage.getSaveButton()).toHaveText('Saved');
		await expect(popupPage.getSaveError()).toHaveCount(0);
		await expectClosedWithoutWarning();
	});
});
