import { expect, test, Page } from '@playwright/test';
import { PopupPage } from '../pages/popup.page';
import { config, channelsRef } from '../const';
import * as CST from '../../src/constantes';

let popupPage: PopupPage;
const clone = (o: any) => JSON.parse(JSON.stringify(o));
const sub = (id: number) => ({ id, type: CST.TYPE_LIST });

function build(names: Record<string, [string, any[]]>, rootItems: any[]) {
	const c = clone(config);
	for (const [id, [name, items]] of Object.entries(names)) {
		c[id] = clone(c['10']);
		Object.assign(c[id], { id: 'list ' + id, name, items: clone(items) });
	}
	c.rootList.items = rootItems;
	return { userId: 0, currentConfig: 'liste principale', configsList: [c] };
}

const nested = () => build({ 1: ['Parent', [sub(2)]], 2: ['Child', []], 3: ['Other', []] }, [sub(1), sub(3)]);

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
	await popup(page).locator('#config-list').waitFor();
}

const outline = (page: Page) => popup(page).locator('#config-outline');
const entry = (page: Page, name: string) => outline(page).locator('.target', { hasText: name });

test('clicking a list in the outline selects it without changing the config', async ({ page }) => {
	await setup(page, nested());

	await entry(page, 'Child').click();

	await expect(popupPage.getSelectedListName()).toHaveValue('Child');
	await expect(popup(page).locator('#config-list #list-2.selected')).toHaveCount(1);
	await expect(outline(page).locator('.row.selected')).toHaveText(/Child/);
	await expect(popupPage.getSaveButton()).toBeVisible();
	await popupPage.clickClose();
	await expect(popupPage.getDialog('close-confirm')).toHaveCount(0);
});

test('a branch of the outline folds and unfolds', async ({ page }) => {
	await setup(page, nested());
	const chevron = outline(page).getByRole('button', { name: 'Parent', exact: true });

	await chevron.click();
	await expect(entry(page, 'Child')).toHaveCount(0);
	await chevron.click();
	await expect(entry(page, 'Child')).toHaveCount(1);
});

test('the outline of an empty config only explains itself', async ({ page }) => {
	await setup(page, build({}, []));

	await expect(outline(page).locator('.empty')).toBeVisible();
	await expect(outline(page).locator('button')).toHaveCount(0);
});

test('the outline is left out of a window too narrow for it', async ({ page }) => {
	await page.setViewportSize({ width: 1833, height: 1000 });
	await setup(page, nested());
	await expect(outline(page)).toHaveCount(0);

	await page.setViewportSize({ width: 1834, height: 1000 });
	await expect(outline(page)).toBeVisible();
});
