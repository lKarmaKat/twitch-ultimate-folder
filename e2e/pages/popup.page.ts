import { Frame, FrameLocator, Locator, Page } from '@playwright/test'
import { PopupHelper } from '../helpers/popup.helper'
import * as CST from '../../src/constantes'

export class PopupPage {
    private popupHelper: PopupHelper
    private page: Page
    private popupFrame: FrameLocator;  // Frame de l'iframe

    constructor(page: Page) {
        this.popupHelper = new PopupHelper(page);
        this.page = page;
        this.popupFrame = page.frameLocator('#iframe-rem iframe');  // Accès à l'iframe
    }
    

    async getLoaderInnerHTML() {
        return await this.popupFrame.locator('.loading-wrapper').first().innerHTML();
    }

    async getMainChannelListElementCount() {
        return await (await this.getMainChannelListElement()).count();
    }
    
    async getMainChannelListElement() {
        return  this.popupFrame.locator('#main-channels-list a');
    }

    async getConfigChannelListElementCount() {
        return await this.popupFrame.locator('#config-list a').count();
    }

    async getConfigChannelList() {
        return  this.popupFrame.locator('#config-list');
    }

    async getNeedToConnect() {
        // 500 ms suffisaient sur Chromium mais pas sur WebKit, ou le rendu de
        // l'iframe part apres coup.
        return await this.popupFrame.locator('#need-connect').waitFor({ timeout: 5000 });
    }

    async getAuthorizeButton() {
        return this.popupFrame.locator('#authorize-btn');
    }

    async getDeviceCode() {
        return this.popupFrame.locator('#device-code');
    }

    async getListInConfigChannelList(listId: string) {
        let configList = await this.getConfigChannelList();
        return  configList.locator(`#${listId}`);
    }

    async countNumberDirectSubLists(listId: string) {
        let list = await this.getListInConfigChannelList(listId)
        return await list.count();
    }

    async countNumberDirectElementInList(listId: string) {
        let list = await this.getListInConfigChannelList(listId)
        let c = await list.locator(':scope > .list-body > section > div.channel, :scope > .list-body > section > div.nested-list').count()
        return c;
    }

    async clickAddList(listId: string) {
        let list = await this.getListInConfigChannelList(listId)
        await list.getByRole('button').getByText('+').click();
    }

    async clickRemoveList(listId: string) {
        let listHeader = (await this.getListInConfigChannelList(listId)).locator('.list-header')
        await listHeader.getByRole('button').getByText('x').click();
    }

    async confirmDelete() {
        await this.popupFrame.locator('#delete-confirm-yes').click();
    }

    async clickResetConfig() {
        await this.popupFrame.locator('#reset-btn').click();
    }

    async confirmReset() {
        await this.popupFrame.locator('#reset-confirm-yes').click();
    }

    async cancelReset() {
        await this.popupFrame.locator('#reset-confirm-no').click();
    }

    async clickAddRootList() {
        await this.popupFrame.locator('#add-root-list').click();
    }
    async clickRemoveChannel(channelId: string) {
        await this.popupFrame.locator(channelId).click();
    }

    async clickAddBtn(btnLoc: Locator) {
        let btn = await btnLoc.getByRole('button').filter({ hasText: '+'})
        btn.click();
    }

    async getDisplayConfigListElementCount() {
        return await (await this.getDisplayConfigListElements()).count();
    }

    async getDisplayConfigListElements() {
        return await this.popupFrame.locator('#display-container.display-wrapper a')
    }

    async getFirstCard(locator: Locator) {
        return locator.locator('.channel').first();
    }

    async moveTo(x: number, y: number) {
        await this.page.mouse.move(
        x,
        y, { steps: 20 })
    }

    async dragElementToList(channelName: string, destListId: string, pos: number) {
        let dragEl = (await this.getMainChannelListElement()).filter({ hasText: channelName })
        let { x, y } = await this.popupHelper.getElementMidCoord(dragEl);

        await dragEl.hover();
        await this.page.mouse.down();
        await this.moveTo(x, y)

        await this.moveTo(x+20, y+20)
        
        let c = await this.popupHelper.getListApproachCoord(destListId, pos);

        await this.moveTo(c.x, c.y)

        let v = await this.popupHelper.getListDropCoord(destListId, pos);
        await this.page.mouse.move(
			v.x,
			v.y, { steps: 50 })
            
        await this.page.mouse.up();
        await dragEl.waitFor({ state: 'visible' })
        await this.page.waitForTimeout(500)
        // console.log(await dragEl.innerText())
    }

    async openListSettings(listId: string) {
        await this.popupFrame.locator(`#config-list #${listId} > .list-header .list-title`).click();
    }

    async openAllOthersSettings() {
        await this.popupFrame.locator('#config-list .other-channels-side-menu .svg-container').click();
    }

    async renameSelectedList(name: string) {
        await this.popupFrame.locator('#liste-name').fill(name);
    }

    getSelectedListName() {
        return this.popupFrame.locator('#liste-name');
    }

    private getPanelRow(label: string) {
        return this.popupFrame.locator('.pannel-container .row').filter({ hasText: label });
    }

    async chooseInPanel(label: string, option: string) {
        const row = this.getPanelRow(label);
        await row.locator('.trigger').click();
        await row.locator('.item', { hasText: option }).click();
    }

    getPanelValue(label: string) {
        return this.getPanelRow(label).locator('.trigger .label');
    }

    getDialog(dialogId: string) {
        return this.popupFrame.locator(`#${dialogId}`);
    }

    async acceptDialog(dialogId: string) {
        await this.popupFrame.locator(`#${dialogId}-yes`).click();
    }

    async cancelDialog(dialogId: string) {
        await this.popupFrame.locator(`#${dialogId}-no`).click();
    }

    async clickClose() {
        await this.popupFrame.locator('.popup > .header .close-btn.cross').click();
    }

    async clickSave() {
        await this.popupFrame.locator('#save-btn').click();
    }

    getSaveButton() {
        return this.popupFrame.locator('#save-btn');
    }

    getSaveError() {
        return this.popupFrame.locator('#save-error');
    }

    async setSaveReply(ok: boolean) {
        const fr = await this.frameWithPort('eventbus');
        await fr.evaluate(ok => { (window as any).__saveOk = ok; }, ok);
    }

    async getSentMessages(type: string): Promise<any[]> {
        const fr = await this.frameWithPort('eventbus');
        return fr.evaluate(type => ((window as any).__sentMessages ?? []).filter((m: any) => m.type === type), type);
    }

    /**
     * L'iframe existe dès que le content script l'insère, mais son bundle Svelte
     * n'a pas encore ouvert ses ports : attendre le callback du mock plutôt que
     * de tirer dessus tout de suite, sinon la course se solde par un
     * `__portCallbackMap` undefined selon la vitesse du navigateur.
     */
    private async frameWithPort(portName: string) {
        // La balise <iframe> est dans le DOM avant que son frame ne soit
        // rattaché : page.frame() peut donc encore renvoyer null juste après le
        // waitForSelector('#inner-iframe') du beforeEach.
        let fr: Frame | null = null;
        const deadline = Date.now() + 10_000;
        while (!fr && Date.now() < deadline) {
            fr = this.page.frame({ name: 'inner-iframe' })
            if (!fr) await this.page.waitForTimeout(50)
        }
        if (!fr) throw new Error('Frame not found')
        await fr.waitForFunction(
            (name) => typeof (window as any).__portCallbackMap?.[name] === 'function',
            portName
        )
        return fr;
    }

    async sendDefaultConf(conf: any, channelsRef: any) {
        let fr = await this.frameWithPort('eventbus')
        await fr.evaluate(({conf, channelsRef, GET_STREAMS_REF, GET_CURRENT_CONFIGURATION}) => {
            // const iframe = (document.querySelector('#iframe-rem') as any).shadowRoot.querySelector('#iframe') as any;
            const callback = (window as any).__portCallbackMap['eventbus'];
            if (!callback) throw new Error('Port callback not found in iframe');

            let deepClone = (obj: any) => JSON.parse(JSON.stringify(obj));

            callback({
                type: GET_CURRENT_CONFIGURATION,
                data: conf
            });
            callback({
                type: GET_STREAMS_REF,
                data: deepClone(channelsRef)
            });
        }, {conf, channelsRef, GET_STREAMS_REF: CST.GET_STREAMS_REF, GET_CURRENT_CONFIGURATION: CST.GET_CURRENT_CONFIGURATION})
    }

    async updateRef(channelsRef: any) {
        let fr = await this.frameWithPort('eventbus')
        await fr.evaluate(({channelsRef, GET_STREAMS_REF}) => {
            // const iframe = (document.querySelector('#iframe-rem') as any).shadowRoot.querySelector('#iframe') as any;
            const callback = (window as any).__portCallbackMap['eventbus'];
            if (!callback) throw new Error('Port callback not found in iframe');

            let deepClone = (obj: any) => JSON.parse(JSON.stringify(obj));
            callback({
                type: GET_STREAMS_REF,
                data: deepClone(channelsRef)
            });
        }, {channelsRef, GET_STREAMS_REF: CST.GET_STREAMS_REF})
    }

    /**
     * Pousse un état d'auth sur le port `auth`. Ce n'est plus un booléen : la
     * sidebar doit distinguer « pas de session Twitch » (ne rien afficher) de
     * « session connue mais extension pas encore autorisée » (NeedToConnect).
     * Valeurs attendues : CST.AUTH_NO_SESSION | AUTH_NEED_AUTH | AUTH_READY.
     */
    async sendAuth(authState: string) {
        await this.sendOnAuthPort(CST.AUTH_STATE, authState);
    }

    /**
     * Code d'activation poussé sur le port `auth`. Le background le diffuse à
     * TOUS les onglets Twitch, pas seulement à celui d'où part le clic : c'est
     * pourquoi il voyage sur son propre message plutôt qu'en réponse.
     */
    async sendDeviceCode(userCode: string, verificationUri = 'https://www.twitch.tv/activate') {
        await this.sendOnAuthPort(CST.AUTH_DEVICE_CODE, {
            user_code: userCode,
            verification_uri: verificationUri
        });
    }

    private async sendOnAuthPort(type: string, data: any) {
        let fr = await this.frameWithPort('auth')
        await fr.evaluate(({ type, data }) => {
            const callback = (window as any).__portCallbackMap?.['auth'];
            if (!callback) throw new Error('Auth port callback not found in iframe');
            callback({ type, data });
        }, { type, data })
    }
}