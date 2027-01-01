<script>
  import ConfigList from './ConfigList.svelte';
  import ConfigPannel from './ConfigPannel.svelte'
  import MainChannelsList from './MainChannelsList.svelte';
  import Display from './Display.svelte';
  import DraggableChannel from './DraggableChannel.svelte';
  import DisplayWrapper from './DisplayWrapper.svelte';
  import FlyoutPopup from './FlyoutPopup.svelte';
  import ConfigTransfer from './ConfigTransfer.svelte';
  import ConfigManager from '../configManager.svelte';
  import PortConnector from '../portConnector.svelte';
  import {  STARTUP_CONF } from '../../constantes.js'
import { api } from '../../browserApi.js';
  import { confirmRequest } from '../event.svelte.js';
  import { _ } from 'svelte-i18n';
  import { applyLocale } from '../../i18n/index.js';
  import { writable, derived, get } from 'svelte/store';
  

  let configManager = new ConfigManager();
  let loading = $derived.by(() => {
    return !(configManager.channelsPickRef.length > 1 && configManager.channelsConfigList && Object.getOwnPropertyNames(configManager.channelsConfigList).length > 0)
  })


  function showDisplayConf() {
    console.log("display", configManager.channelsConfigList);
  }
  function hidePopup() {
    api.runtime.sendMessage({type: 'HIDE_POPUP'});
  }
  function closePopup() {
    if (!configManager.hasUnsavedChanges) {
      hidePopup();
      return;
    }
    confirmRequest.current = {
      id: 'close-confirm',
      message: $_('configPopup.closePrompt'),
      confirmLabel: $_('configPopup.closeWithoutSaving'),
      onConfirm: hidePopup
    };
  }

  // Extension page opened in its own tab: no need for web_accessible_resources,
  // the call already comes from an extension context.
  function openHelp() {
    const url = `${api.runtime.getURL('src/iframe/help.html')}?dark=${darkTheme ? 1 : 0}`;
    api.tabs.create({ url });
  }

  function promptResetConfig(param) {
    confirmRequest.current = {
      id: 'reset-confirm',
      message: $_('configPopup.resetPrompt'),
      confirmLabel: $_('configPopup.reset'),
      onConfirm: () => configManager.resetConfig()
    };

    // let confName = configManager.selectedConfig[param].name;
    // let promptMsg = get(_)('configPopup.resetPrompt', { values: { name: confName } });
    // let promptMsg = $_('configPopup.resetPrompt');
    // let rep = prompt(promptMsg, "oui");
    // if (rep === "oui") {
    //   configManager.resetConfig()
    // }
  }
  function cancelConfirm() {
    confirmRequest.current = null;
  }
  function acceptConfirm() {
    const request = confirmRequest.current;
    confirmRequest.current = null;
    request.onConfirm();
  }
  let justSaved = $state(false);
  let savedTimer;
  let saveFailed = $state(false);

  async function saveConfig() {
    saveFailed = false;
    const ok = await configManager.saveConfig(configManager.selectedConfig);
    clearTimeout(savedTimer);
    justSaved = ok;
    saveFailed = !ok;
    if (!ok) return;
    savedTimer = setTimeout(() => (justSaved = false), 2000);
  }

  // Les chaines unfollow ne figurent plus dans aucune reponse Twitch : leur nom
  // vient du worker. L'effet vit ici et non dans ConfigManager, dont le
  // constructeur peut tourner hors contexte de composant (effect_orphan).
  let unfollowedCount = $derived(configManager.unfollowedIds.length);
  $effect(() => {
    if (unfollowedCount > 0) configManager.resolveUnfollowed();
  });

  // Set by the content script when it builds the iframe: a separate document
  // inherits nothing from Twitch, so the theme arrives in the URL.
  let darkTheme = $state(new URLSearchParams(location.search).get('dark') !== '0');

  let localeCb = (msg) => {
      applyLocale(msg.data);
  }
  let localePort = new PortConnector(localeCb, "locale");

  // Keeping this around just in case
  // function newConfig() {
  //   let newConfigName = "newConfig";
  //   let newConfigIndex = 1;
  //   let configExist;
  //   // do {
  //   //   configExist = $channelsConfig.configsList.find(e => e.rootList.name === newConfigName + newConfigIndex);
  //   //   if (!configExist) {
  //   //     let newConfig = structuredClone(STARTUP_CONF)
  //   //     newConfig.rootList.name = newConfigName + newConfigIndex;
  //   //     channelsConfig.update(e => {
  //   //       e.configsList.push(newConfig);
  //   //       return e;
  //   //     })
  //   //   currentConfig.set(newConfigName + newConfigIndex);
  //   //   }
  //   //   newConfigIndex++;
  //   // } while (configExist);
    
    
  // }

  // function selectConfig(configName) {
  //   currentConfig.set(configName);
  //   console.log(configName);
  // }
  function addRootNodeFromConfigList() {
    console.log("Click registered");
    addRootNode();
  }
  let addRootNode = $state();
  let addRootSeparator = $state();
</script>

<svelte:head>
  {#if darkTheme}
	<link rel="stylesheet" href="/assets/sombre.css">
	<link rel="stylesheet" href="/assets/dark_channel.css">
	{:else}
	<link rel="stylesheet" href="/assets/clair.css">
	<link rel="stylesheet" href="/assets/dark_channel.css">
	{/if}
</svelte:head>

<div class="overlay-side">
  <div class="popup" class:loading>
    <div class="header">
      <div class="left">{$_('configPopup.title')}</div>
      <div class="right">
        <button onclick={() => openHelp()} class="close-btn" title={$_('help.openHelp')} aria-label={$_('help.openHelp')}>?</button>
        <button onclick={() => closePopup()} class="close-btn cross">X</button>
      </div>
    </div>
    <div class="main">
      {#if confirmRequest.current}
        {@const request = confirmRequest.current}
        <div
          class="reset-confirm-overlay"
          role="presentation"
          onclick={cancelConfirm}
          onkeydown={(e) => e.key === 'Escape' && cancelConfirm()}>
          <div
            class="confirm-modal"
            id={request.id}
            role="dialog"
            aria-modal="true"
            aria-labelledby="{request.id}-title"
            tabindex="-1"
            onclick={(e) => e.stopPropagation()}
            onkeydown={(e) => e.stopPropagation()}
          >
            <div class="confirm-modal-header">
              <button
                id="{request.id}-close"
                class="close-btn cross"
                aria-label={$_('configPopup.cancel')}
                onclick={cancelConfirm}
              >X</button>
            </div>

            <p id="{request.id}-title" class="confirm-text">{request.message}</p>

            <div class="confirm-actions">
              <button id="{request.id}-yes" class="reset-btn bottom-btn" onclick={acceptConfirm}>
                {request.confirmLabel}
              </button>
              <button id="{request.id}-no" class="save-btn bottom-btn" onclick={cancelConfirm}>
                {$_('configPopup.cancel')}
              </button>
            </div>
          </div>
        </div>
      {/if}
      {#if loading}
      <div class="loading-wrapper">
        <div class="loading-overlay"></div>
      </div>
      {:else}
        <!-- <div class="flex-config">
          <div class="left">
          </div>
          <div class="right">
            {#if configManager.channelsConfigList.length > 0}
            <div class="configs-container">
              <button onclick={newConfig}>
                +
              </button>
              {#each configManager.channelsConfigList as conf(conf.rootList.name)}
                <button onclick={() => { selectConfig(conf.rootList.name) }}>
                  {conf.rootList.name}
                </button>
              {/each}
            </div>
            {:else}
              <p>No configs {configManager.channelsConfigList?.length}</p>
            {/if}
          </div>
        </div> -->
        <div class="content-column">
          <div class="flex-container">
            <div class="channels-ref-container col">
              <h2 class="section-name">{$_('configPopup.channelsList')}</h2>
              <div class="channels-container">
                {#if configManager.channelsPickRef.length > 0}
                <MainChannelsList items={configManager.channelsPickRef}/>
                {/if}
              </div>
            </div>
            {#if configManager.channelsPickRef.length}
            <div class="config-list-container col">
              <div class="header-row-flex">
                <h2 class="section-name">{$_('configPopup.configList')}</h2>
                <button 
                  id="add-root-list"
                  class="root-list-btn help-badge"
                  onclick={addRootNodeFromConfigList}
                  data-tooltip={$_('configPopup.addNewListToRoot')}><strong>+</strong></button>
                <button
                  id="add-root-separator"
                  class="root-list-btn help-badge"
                  onclick={() => addRootSeparator()}
                  data-tooltip={$_('configPopup.addSeparatorToRoot')}><strong>—</strong></button>
              </div>
              <div id="config-list" class="channels-container">
                <ConfigList listId="rootList"
                configManager={configManager}
                requestDeleteToParent={promptResetConfig}
                bind:addRootNode={addRootNode}
                bind:addRootSeparator={addRootSeparator}/>
              </div>
            </div>
            {/if}
            <div class="config-pannel-container col">
              <div class="section-name" aria-hidden="true">&nbsp;</div>
              <div class="pannel-scroll">
                <ConfigPannel configManager={configManager} />
              </div>
            </div>
            <!-- {#if !loading} -->
            {#if configManager.channelsPickRef.length && Object.getOwnPropertyNames(configManager.channelsConfigList).length > 0}
            <div class="display-column col">
              <h2 class="section-name">{$_('configPopup.display')}</h2>
              <div id="display-container" class="display-container">
                <DisplayWrapper configManager={configManager} />
              </div>
            </div>
            <FlyoutPopup configManager={configManager} />
            {/if}
          </div>
          {#if configManager.channelsPickRef.length}
          <div class="footer-bar">
            <ConfigTransfer configManager={configManager} darkTheme={darkTheme} />
            <div class="footer-right">
            {#if saveFailed}
              <span id="save-error" class="save-error" class:dark={darkTheme} role="alert">{$_('configPopup.saveError')}</span>
            {/if}
            {#if unfollowedCount > 0}
            <button
              id="clean-config-btn"
              class="clean-btn bottom-btn"
              onclick={() => configManager.cleanUnfollowedFromConfig()}
              title={$_('configPopup.cleanConfigTooltip', { values: { count: unfollowedCount } })}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M3 21h6l11-11a2.83 2.83 0 0 0-4-4L5 17v4z"/>
                <line x1="14" y1="6" x2="18" y2="10"/>
              </svg>
              {$_('configPopup.cleanConfig')}
            </button>
            {/if}
            <button id="reset-btn" class="reset-btn bottom-btn" onclick={() => promptResetConfig()}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                <path d="M3 6h18"/>
                <path d="M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>
                <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
                <line x1="10" y1="11" x2="10" y2="17"/>
                <line x1="14" y1="11" x2="14" y2="17"/>
              </svg>
              {$_('configPopup.reset')}
            </button>
            <button id="save-btn" class="save-btn bottom-btn" class:saved={justSaved} onclick={() => saveConfig()}>
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
                {#if justSaved}
                  <polyline points="20 6 9 17 4 12"/>
                {:else}
                  <path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/>
                  <path d="M17 21v-8H7v8M7 3v5h8"/>
                {/if}
              </svg>
              <span aria-live="polite">{justSaved ? $_('configPopup.saved') : $_('configPopup.save')}</span>
            </button>
            </div>
          </div>
          {/if}
        </div>
        <!-- For debug purpose -->
        <!-- <button id="showC" onclick={showDisplayConf}>Show display conf</button> -->
      {/if}
    </div>
  </div>
</div>


<style>
  .loading-wrapper {
    width: 100%;
    max-width: 100%;
    height: 100%;
    max-height: 100%;
    display: flex;
    justify-content: center;
    align-items: center;
  }
  .loading-overlay {
    width: 120px;
    padding: 16px;
    aspect-ratio: 1;
    border-radius: 50%;
    background: #a970ff;
    --_m: 
      conic-gradient(#0000 10%,#000),
      linear-gradient(#000 0 0) content-box;
    -webkit-mask: var(--_m);
            mask: var(--_m);
    -webkit-mask-composite: source-out;
            mask-composite: subtract;
    animation: l3 1s infinite linear;
  }
  @keyframes l3 {to{transform: rotate(1turn)}}
  .allOthers {
    width: 100%;
    height: 30px;
    border: 1px solid grey;
  }
  .header {
    /* color: rgb(191, 148, 255); */
    /* background-color: rgb(24, 24, 27); */
    width: 100%;
    height: 2.5em;
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    padding: .8em;
  }

  div.overlay-side {
    position: fixed;
    display: block;
    width: 100%;
    height: 100%;
    padding: 10px;
    background-color: rgba(20, 20, 20, 0.5);
  }
  div.popup {
    position: fixed;
    display: flex;
    flex-direction: column;
    font-family: sans-serif;
    border-radius: 8px;
    box-shadow: 0 2px 8px rgba(0,0,0,0.15);
    /* background-color: rgb(57, 57, 65); */
    /* background-color: rgba(30, 41, 40, 1); */
    width: fit-content;
    max-width: calc(100% - 24px);
    height: calc(100% - 24px);
    inset: 0;
    margin: auto;
  }
  div.popup.loading {
    width: min(100% - 24px, 1548px);
  }
  .config-list-container {
    display: flex;
    flex-direction: column;
    max-height: 100%;
  }
  #config-list {
    flex: 1 1 auto;
    min-height: 0;
  }

  div.display-column {
    display: flex;
    flex-direction: column;
    max-height: 100%;
  }
  div.display-container {
    min-height: 0;
    overflow-y: scroll;
    flex: 1 1 auto;
  }
  div.display-container > :global(#display-container) {
    width: 24rem;
  }
  .col {
    display: flex;
    flex-direction: column;
    min-height: 0;
    min-width: 0;
  }
  div.channels-container,
  .pannel-scroll {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    max-height: 100%;
  }
  .pannel-scroll {
    overflow-y: auto;
    overflow-x: hidden;
  }
  /* One lighter surface per column, the section title stays outside of it */
  div.channels-container,
  .pannel-scroll,
  div.display-container {
    background-color: var(--panel-surface);
    border: 1px solid var(--panel-border);
    border-radius: 0.75em;
    box-shadow: var(--panel-shadow);
    padding: 0.75em;
  }
  div.display-container {
    padding-inline: 0;
  }
  .main {
    display: flex;
    flex-direction: column;
    justify-content: start;
    flex: 1 1 auto;
    min-height: 0;
    padding: 0.5em 0.75em 0;
    /* border: 1px solid red; */
  }
  .content-column {
    display: flex;
    flex-direction: column;
    height: 100%;
  }
  div.flex-container {
    display: grid;
    --shared-width: calc(100vw - 334px);
    grid-template-columns:
      clamp(200px, var(--shared-width) * 0.274, 290px)
      clamp(220px, var(--shared-width) * 0.315, 335px)
      minmax(260px, 620px)
      max-content;
    grid-template-rows: minmax(0, 1fr);
    gap: 0.75em;
    flex: 1 1 auto;
    min-height: 0;
  }
  @media (max-width: 1000px) {
    div.flex-container {
      grid-template-columns:
        clamp(150px, var(--shared-width) * 0.274, 290px)
        clamp(180px, var(--shared-width) * 0.315, 335px)
        minmax(220px, 620px)
        max-content;
      overflow-x: auto;
    }
  }
  .footer-bar {
    display: flex;
    /* import/export on the left, reset/save on the right */
    justify-content: space-between;
    align-items: center;
    flex: 0 0 auto;
    padding: 0.6em 0;
  }
  .footer-right {
    display: flex;
  }
  .flex-config {
    display: flex;
    flex-direction: row;
    justify-content: space-between;
  }
  .close-btn,
  .bottom-btn {
    display: inline-flex;
    align-items: center;
    gap: 0.5em;
    width: auto;
    padding: 0.6em 1.5em;
    font-weight: 600;
    font-size: 0.95em;
    color: #fff;
    border: none;
    border-radius: 0.625em;
    /* box-shadow: 0 3px 12px rgba(122, 61, 255, 0.45); */
    cursor: pointer;
    transition: box-shadow 0.15s ease, transform 0.1s ease;
  }
  .root-list-btn {
    flex: none;
    padding: 1.1em 1.9em;
    border: none;
    border-radius: 0.625em;
  }
  .root-list-btn,
  .close-btn,
  .save-btn {
    background: linear-gradient(135deg, #772ce8, #5c16c5);
  }
  .close-btn {
    padding: 0.4em 0.8em;
    margin: 0.5em .4em .5em 0;
  }
  .save-error {
    align-self: center;
    margin-right: 1em;
    color: #b02525;
    font-size: 0.9em;
  }
  .save-error.dark {
    color: #ff8b8b;
  }
  .save-btn.saved {
    background: #157a40;
  }
  .reset-btn {
    background: linear-gradient(135deg, #75282d, #ee4242);;
    /* background: linear-gradient(135deg, #6d013c, #ee4242); */
    margin-right: 1em;
  }
  /* Ambre : c'est un correctif, pas la suppression definitive qu'annonce Reset */
  .clean-btn {
    background: linear-gradient(135deg, #8a5a13, #e0a53a);
    margin-right: 1em;
  }
  .clean-btn svg {
    width: 1.05em;
    height: 1.05em;
  }
  .clean-btn:hover,
  .reset-btn:hover,
  .save-btn:hover {
    /* box-shadow: 0 5px 18px rgba(122, 61, 255, 0.6); */
    transform: translateY(-1px);
  }
  .clean-btn:active,
  .reset-btn:active,
  .save-btn:active {
    transform: translateY(1px);
    /* box-shadow: 0 2px 6px rgba(122, 61, 255, 0.5); */
  }
  .reset-btn svg,
  .save-btn svg {
    width: 1.05em;
    height: 1.05em;
  }

  .main .section-name {
    flex: 0 0 auto;
    min-width: 0;
    margin-bottom: .5rem;
    line-height: 3.2rem;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }

  .header-row-flex {
    display: flex;
    flex-direction: row;
    justify-content: space-between;
    align-items: center;
    gap: 0.5em;
    height: 3.2rem;
    margin-bottom: .5rem;
  }
  .header-row-flex .section-name {
    flex: 1 1 auto;
    margin-bottom: 0;
  }

  .reset-confirm-overlay {
    position: fixed;
    inset: 0;
    z-index: 1001;
    display: flex;
    align-items: center;
    justify-content: center;
    background-color: rgba(0, 0, 0, 0.5); /* dims the popup, same in light/dark */
  }
  .confirm-modal {
    min-width: 300px;
    max-width: min(90%, 34em);
    overflow-wrap: anywhere;
    padding: 0.5em 1.5em 1.4em;
    border-radius: 0.75em;
    box-shadow: 0 12px 32px rgba(0, 0, 0, 0.45);
    font-family: sans-serif;
  }
  .confirm-modal-header {
    display: flex;
    justify-content: flex-end;
  }
  .confirm-text {
    margin: 0.25em 0 1.5em;
    text-align: center;
    line-height: 1.4;
  }
  .confirm-actions {
    display: flex;
    justify-content: flex-end;
    gap: 0.75em;
  }
  .confirm-actions .reset-btn {
    margin-right: 0; /* cancels the existing margin-right:1em */
  }

</style>
