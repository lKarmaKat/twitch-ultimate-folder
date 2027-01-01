import { expect, test, Page } from '@playwright/test';
import { PopupPage } from '../pages/popup.page';
import { config, channelsRef } from '../const';
import * as CST from '../../src/constantes';

let popupPage: PopupPage;
const clone = (o: any) => JSON.parse(JSON.stringify(o));

const chowh1 = { id: 'i1', channel_id: '117168642' };
const bobRoss = { id: 'i2', channel_id: '105458682' };
const sub = (id: number) => ({ id, type: CST.TYPE_LIST });

function build(lists: Record<string, [number, any[]]>, rootItems: any[]) {
	const c = clone(config);
	for (const [id, [layout, items]] of Object.entries(lists)) {
		c[id] = clone(c['10']);
		Object.assign(c[id], { id: 'list ' + id, name: 'list ' + id, items: clone(items), behavior: { 0: true, 1: false, 2: true } });
		c[id].type.layout = layout;
	}
	c.rootList.items = rootItems;
	return { userId: 0, currentConfig: 'liste principale', configsList: [c] };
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
				sendMessage: () => Promise.resolve(),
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

function popup(page: Page) {
	return page.frameLocator('#iframe-rem iframe');
}

async function setup(page: Page, conf: any) {
	await popupPage.sendDefaultConf(conf, channelsRef);
	await popupPage.sendAuth(CST.AUTH_READY);
	await popup(page).locator('#display-container.display-wrapper').waitFor();
}

test('the layout menu follows the selected list', async ({ page }) => {
	await setup(page, build({
		1: [CST.LIST_LAYOUT_SPLIT, [sub(2)]],
		2: [CST.LIST_LAYOUT_STACK, []],
		3: [CST.LIST_LAYOUT_STACK, []]
	}, [sub(1), sub(3)]));

	const select = (id: number) => popup(page).locator(`#config-list #list-${id} > .list-header .list-title`).click();
	const grid = popup(page).locator('.pannel-container .row').filter({ hasText: 'Layout' })
		.locator('.item', { hasText: 'Grid' });

	await select(2);
	await expect(grid).toBeDisabled();
	await select(3);
	await expect(grid).toBeEnabled();
	await select(2);
	await expect(grid).toBeDisabled();
});

const savedColumns = (rootExtra: any[]) => build({
	1: [CST.LIST_LAYOUT_SPLIT, [sub(2)]],
	2: [CST.LIST_LAYOUT_SPLIT, [sub(3), bobRoss]],
	3: [CST.LIST_LAYOUT_STACK, [chowh1]]
}, [sub(1), ...rootExtra]);

const columns = (page: Page) => popup(page).locator('#display-container.display-wrapper .split-body').first();

test('saved columns keep their channels without an "All other channels" element', async ({ page }) => {
	await setup(page, savedColumns([]));
	await expect(columns(page).locator('.card', { hasText: 'BobRoss' })).toBeVisible();
	await expect(columns(page).locator('.split-col-count').first()).toHaveText('2');
});

test('saved columns leave their channels to "All other channels" when there is one', async ({ page }) => {
	await setup(page, savedColumns([{ id: 'others', channel_id: CST.ALL_OTHER_CHANNELS }]));
	await expect(columns(page).locator('.card', { hasText: 'BobRoss' })).toHaveCount(0);
	await expect(popup(page).locator('#display-container.display-wrapper .card', { hasText: 'BobRoss' })).toHaveCount(1);
});

test('releasing over a zone that refuses the channel puts it back where it was', async ({ page }) => {
	await setup(page, build({
		1: [CST.LIST_LAYOUT_TABS, [sub(2)]],
		2: [CST.LIST_LAYOUT_STACK, [bobRoss]]
	}, [sub(1), chowh1]));

	const rootEntries = popup(page).locator('#config-list #list-rootList > .list-body > section > div');
	const channel = (await rootEntries.nth(1).locator('a').boundingBox())!;
	const refusing = (await popup(page).locator('#config-list #list-2 > .list-header').boundingBox())!;

	await page.mouse.move(channel.x + 40, channel.y + channel.height / 2);
	await page.mouse.down();
	await page.mouse.move(refusing.x + 40, refusing.y + refusing.height / 2, { steps: 40 });
	await expect(popup(page).locator('#config-list section.parked [data-is-dnd-shadow-item-internal]')).toHaveCSS('height', '0px');
	await page.mouse.up();

	await expect(rootEntries).toHaveCount(2);
	await expect(rootEntries.nth(1).locator('a')).toBeVisible();
	await expect(popup(page).locator('#config-list #list-1 div.channel a')).toHaveCount(1);
});
