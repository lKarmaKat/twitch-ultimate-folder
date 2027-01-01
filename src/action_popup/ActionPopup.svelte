<script>
  import * as CST from '../constantes.js';
import { api } from '../browserApi.js';
  import { _ } from 'svelte-i18n';
  import { applyLocale, currentLocaleId } from '../i18n/index.js';
  import LanguageSelect from '../svelte/components/LanguageSelect.svelte';
  import { LANGUAGES } from '../i18n/languages.js';

  // 'loading' | 'config'  (replaces the juggling of the `hidden` attribute)
  let view = $state('loading');

  // Current language, seeded from svelte-i18n (already set up by setupI18n).
  let lang = $state(currentLocaleId());
  const languages = LANGUAGES;

  // What the card's first row offers, resolved from the ACTIVE tab: the popup
  // can be opened from a non-Twitch page, where no content script runs.
  let authState = $state(null);
  // The device flow lives in the sidebar, hidden by `:host([collapsed])`. Not
  // saying so would be a dead end: no visible surface left to authorize from.
  let sideNavCollapsed = $state(false);

  // No theme setting anymore: the popup follows Twitch, resolved from the
  // active tab. Read the OS theme now so the first paint is already right.
  let theme = $state(matchMedia('(prefers-color-scheme: dark)').matches);
  let alignment = $state(true);
  let skinModern = $state(true);
  let flyoutSide = $state(CST.FLYOUT_SIDE_AUTO);
  const flyoutSides = CST.FLYOUT_SIDE_TYPE;
  let telemetryEnabled = $state(true);

  const PRIVACY_POLICY_URL = 'https://lkarmakat.github.io/twitch-ultimate-folder/';
  let privacyPolicyUrl = $derived(PRIVACY_POLICY_URL + (lang === 'fr' ? 'privacy-policy' : 'privacy-policy-en'));

  // TODO: replace with the real Ko-fi account (same placeholder as HelpPage).
  const KOFI_URL = 'https://ko-fi.com/karmakat__';

  // --- Init (the body of the old popup.js) ---
  api.runtime.sendMessage({ type: CST.GET_ALIGNMENT }, (response) => {
    if (response?.type === CST.ALIGNMENT) {
      alignment = !response.data;
    }
  });

  api.runtime.sendMessage({ type: CST.GET_SKIN }, (response) => {
    if (response?.type === CST.SKIN) {
      skinModern = response.data;
    }
  });

  api.runtime.sendMessage({ type: CST.GET_FLYOUT_SIDE }, (response) => {
    if (response?.type === CST.FLYOUT_SIDE) {
      flyoutSide = response.data;
    }
  });

  if (__TELEMETRY__) {
    api.storage.local.get(CST.PARAM_TELEMETRY_ENABLED).then((data) => {
      telemetryEnabled = data[CST.PARAM_TELEMETRY_ENABLED] !== false;
    });
  }

  api.runtime.sendMessage({ type: CST.IS_USER_LOGGED_IN }, (response) => {
    authState = response?.state ?? CST.AUTH_NOT_ON_TWITCH;
    sideNavCollapsed = response?.sideNavCollapsed === true;
    // null off Twitch: keep the OS theme.
    if (typeof response?.twitchDark === 'boolean') theme = response.twitchDark;
    view = 'config';
  });

  // --- Actions ---
  function openConfigPopup() {
    api.runtime.sendMessage({ type: CST.DISPLAY_POPUP });
  }

  // Extension page opened in its own tab.
  function openHelp() {
    const url = `${api.runtime.getURL('src/iframe/help.html')}?dark=${theme ? 1 : 0}`;
    api.tabs.create({ url });
  }

  async function onAlignmentChange() {
    // checked => align right (value:false); unchecked => left (value:true)
    const value = !alignment;
    const response = await api.runtime.sendMessage({ type: CST.CHANGE_ALIGNMENT, value });
    alignment = response ? !response.data : false;
  }

  async function onSkinChange() {
    const response = await api.runtime.sendMessage({ type: CST.CHANGE_SKIN, value: skinModern });
    if (response?.type === CST.SKIN) skinModern = response.data;
  }

  function selectAlignment(value) {
    if (alignment === value) return;
    alignment = value;
    onAlignmentChange();
  }

  function selectSkin(value) {
    if (skinModern === value) return;
    skinModern = value;
    onSkinChange();
  }

  async function onFlyoutSideChange(value) {
    const response = await api.runtime.sendMessage({ type: CST.CHANGE_FLYOUT_SIDE, value });
    if (response?.type === CST.FLYOUT_SIDE) flyoutSide = response.data;
  }

  function onTelemetryChange() {
    api.storage.local.set({ [CST.PARAM_TELEMETRY_ENABLED]: telemetryEnabled });
  }

  function onLocaleChange() {
    // Persist, plus live broadcast to the tabs through the background.
    api.runtime.sendMessage({ type: CST.CHANGE_LOCALE, value: lang });
    applyLocale(lang);
  }
</script>

<div class="app" class:dark={theme}>
  {#if view === 'loading'}
    <div class="loader">
      <div class="loading-wrapper">
        <div class="loading-overlay"></div>
      </div>
    </div>
  {:else}
    <div class="config-container">
      <div class="popup">
        <div class="card">
          {#if authState === CST.AUTH_NEED_AUTH}
            <!-- Authorization now happens in the sidebar, so the header carries
                 the state instead of a settings row. Same shield and layout as
                 NeedToConnect, so both surfaces echo each other. -->
            <div class="state-header">
              <button
                class="help-btn"
                onclick={openHelp}
                title={$_('help.openHelp')}
                aria-label={$_('help.openHelp')}>?</button>

              <span class="icon-plate" aria-hidden="true">
                <svg viewBox="0 0 24 24">
                  <path d="M12 1L3 5v6c0 5.25 3.75 10.15 9 11.25C17.25 21.15 21 16.25 21 11V5L12 1z" />
                </svg>
              </span>

              <!-- Key shared with the sidebar: same state, same words, one
                   single string to translate. -->
              <p class="state-title">{$_('status.needConnect')}</p>
              <p class="state-message">
                {sideNavCollapsed ? $_('actionPopup.expandSideNav') : $_('actionPopup.seeSidebar')}
              </p>
            </div>
          {:else}
            <div class="card-header">
              <h1>{$_('actionPopup.preferences')}</h1>
              <button
                class="help-btn"
                onclick={openHelp}
                title={$_('help.openHelp')}
                aria-label={$_('help.openHelp')}>?</button>
            </div>

            <!-- Only this row depends on the account. Theme, alignment and
                 language are browser-profile preferences, usable off Twitch. -->
            <div class="row">
              <div class="row-info">
                {#if authState === CST.AUTH_READY}
                  <button class="btn btn-primary" onclick={openConfigPopup}>{$_('actionPopup.openConfig')}</button>
                {:else if authState === CST.AUTH_NO_SESSION}
                  <div class="row-notice">{$_('actionPopup.noSession')}</div>
                {:else}
                  <div class="row-notice">{$_('actionPopup.notOnTwitch')}</div>
                {/if}
              </div>
            </div>
          {/if}

          <div class="row stacked">
            <div class="row-info">
              <div class="row-label">{$_('actionPopup.alignment')}</div>
              <div class="row-sub">{$_('actionPopup.alignmentSub')}</div>
            </div>
            <div class="seg" role="radiogroup" aria-label={$_('actionPopup.alignment')} style="--seg-count:2; --seg-index:{alignment ? 1 : 0};">
              <span class="seg-thumb"></span>
              <button type="button" role="radio" aria-checked={!alignment} class:on={!alignment} onclick={() => selectAlignment(false)}>{$_('actionPopup.left')}</button>
              <button type="button" role="radio" aria-checked={alignment} class:on={alignment} onclick={() => selectAlignment(true)}>{$_('actionPopup.right')}</button>
            </div>
          </div>

          <div class="row stacked">
            <div class="row-info">
              <div class="row-label">{$_('actionPopup.flyoutSide')}</div>
              <div class="row-sub">{$_('actionPopup.flyoutSideSub')}</div>
            </div>
            <div class="seg" role="radiogroup" aria-label={$_('actionPopup.flyoutSide')} style="--seg-count:3; --seg-index:{flyoutSide};">
              <span class="seg-thumb"></span>
              {#each flyoutSides as side (side.id)}
                <button
                  type="button"
                  role="radio"
                  aria-checked={flyoutSide === side.id}
                  class:on={flyoutSide === side.id}
                  onclick={() => onFlyoutSideChange(side.id)}>{$_(side.name)}</button>
              {/each}
            </div>
          </div>

          <div class="row stacked">
            <div class="row-info">
              <div class="row-label">{$_('actionPopup.skin')}</div>
              <div class="row-sub">{$_('actionPopup.skinSub')}</div>
            </div>
            <div class="seg" role="radiogroup" aria-label={$_('actionPopup.skin')} style="--seg-count:2; --seg-index:{skinModern ? 1 : 0};">
              <span class="seg-thumb"></span>
              <button type="button" role="radio" aria-checked={!skinModern} class:on={!skinModern} onclick={() => selectSkin(false)}>{$_('actionPopup.skinNative')}</button>
              <button type="button" role="radio" aria-checked={skinModern} class:on={skinModern} onclick={() => selectSkin(true)}>{$_('actionPopup.skinModern')}</button>
            </div>
          </div>

          <div class="row">
            <div class="row-info">
              <div class="row-label">{$_('actionPopup.language')}</div>
            </div>
            <div class="lang-wrap">
              <LanguageSelect bind:value={lang} options={languages} onchange={onLocaleChange} dark={theme}/>
            </div>
          </div>

          {#if __TELEMETRY__}
            <label class="row" for="telemetry">
              <div class="row-info">
                <div class="row-label">{$_('actionPopup.telemetry')}</div>
                <div class="row-sub">
                  {$_('actionPopup.telemetrySub')}
                  <a class="row-link" href={privacyPolicyUrl} target="_blank" rel="noopener noreferrer">{$_('actionPopup.telemetryDetails')}</a>
                </div>
              </div>
              <input type="checkbox" class="tgl" id="telemetry" bind:checked={telemetryEnabled} onchange={onTelemetryChange}>
              <span class="sw">
                <span class="track"></span>
                <span class="lbl-on">{$_('actionPopup.on')}</span>
                <span class="lbl-off">{$_('actionPopup.off')}</span>
                <span class="thumb"></span>
              </span>
            </label>
          {/if}
        </div>

        <!-- Outside the card, so it shows in the authorization state too. Same
             string as the help page's support link: one translation, two
             surfaces. -->
        <a class="kofi" href={KOFI_URL} target="_blank" rel="noopener noreferrer">
          <span class="kofi-ico" aria-hidden="true">☕</span>{$_('help.support.link')}
        </a>
      </div>
    </div>
  {/if}
</div>

<style>
  @font-face {
    font-family: 'Inter';
    src: url('../../assets/font/inter-v20-latin-regular.woff2') format('woff2');
    font-weight: 400;
    font-style: normal;
    font-display: swap;
  }

  *,
  *::before,
  *::after {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
  }

  :global(body) {
    font-family: Inter, Roobert, 'Segoe UI', Helvetica, Arial, sans-serif;
    width: 320px;
    margin: 0;
  }

  .app {
    width: 320px;
    background: #f7f7f8;
  }

  /* ——— Config popup ——— */
  .popup {
    width: 320px;
    background: #f7f7f8;
    display: flex;
    flex-direction: column;
  }

  .card {
    margin: 10px 10px 6px;
    background: #ffffff;
    border-radius: 8px;
    /* overflow: hidden; */
  }

  .card-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding: 10px 16px 8px;
    border-bottom: 0.5px solid rgba(0, 0, 0, 0.1);
  }

  .help-btn {
    flex-shrink: 0;
    width: 20px;
    height: 20px;
    padding: 0;
    border: none;
    border-radius: 50%;
    background: #9147ff;
    color: #fff;
    font-size: 12px;
    font-weight: 700;
    line-height: 1;
    cursor: pointer;
  }

  .help-btn:hover {
    background: #772ce8;
  }

  .card-header h1 {
    font-size: 16px;
    font-weight: 600;
    color: #0e0e10;
    letter-spacing: -0.01em;
  }

  /* ——— State header (authorization required) ———
     Replaces .card-header: the message is the popup's title, not a row in it.
     The help button leaves the flow so the column stays centred. */
  .state-header {
    position: relative;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    padding: 10px 16px;
    text-align: center;
    border-bottom: 0.5px solid rgba(0, 0, 0, 0.1);
  }

  .state-header .help-btn {
    position: absolute;
    top: 12px;
    right: 12px;
  }

  .icon-plate {
    display: flex;
    align-items: center;
    justify-content: center;
    width: 28px;
    height: 28px;
    border-radius: 6px;
    /* Translucent purple: readable on both backgrounds, nothing to vary. */
    background: rgba(145, 71, 255, 0.16);
  }

  .icon-plate svg {
    width: 16px;
    height: 16px;
    fill: #772ce8;
  }

  .state-title {
    margin: 0;
    font-size: 15px;
    font-weight: 650;
    color: #0e0e10;
    letter-spacing: -0.01em;
  }

  .state-message {
    margin: 0;
    max-width: 240px;
    font-size: 13px;
    line-height: 1.3;
    color: #53535f;
    text-wrap: balance;
  }

  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 14px;
    gap: 12px;
    cursor: pointer;
    transition: background 0.15s;
  }

  .row:active {
    background: #f7f7f8;
  }

  .row:not(:last-child) {
    border-bottom: 0.5px solid rgba(0, 0, 0, 0.08);
  }

  .row-info {
    flex: 1;
  }

  .row-label {
    font-size: 14px;
    line-height: 18px;
    font-weight: 400;
    color: #0e0e10;
  }

  .row-sub {
    font-size: 12px;
    color: #53535f;
    margin-top: 1px;
    line-height: 15px;
  }

  .row-link {
    color: #772ce8;
    text-decoration: none;
  }

  .row-link:hover {
    text-decoration: underline;
  }

  /* Waiting message (off Twitch / logged out): takes the button's place
     without looking clickable. */
  .row-notice {
    font-size: 13px;
    line-height: 1.4;
    color: #53535f;
    text-wrap: balance;
  }

  .row.stacked {
    flex-wrap: wrap;
    gap: 6px;
    cursor: default;
  }

  .row.stacked:active {
    background: transparent;
  }

  .row.stacked .row-info {
    flex-basis: 100%;
  }

  .lang-wrap {
    width: 140px;
    flex-shrink: 0;
    font-size: 13px;
  }

  /* ——— Toggle ——— */
  input[type="checkbox"].tgl {
    display: none;
  }

  .sw {
    position: relative;
    width: 64px;
    height: 30px;
    flex-shrink: 0;
    cursor: pointer;
  }

  .sw .track {
    position: absolute;
    inset: 0;
    border-radius: 30px;
    background: #d3d3d9;
    transition: background 0.25s ease;
  }

  .sw .lbl-off {
    position: absolute;
    right: 8px;
    top: 50%;
    transform: translateY(-50%);
    font-size: 10px;
    font-weight: 600;
    color: #53535f;
    letter-spacing: 0.03em;
    pointer-events: none;
    transition: opacity 0.2s;
    z-index: 1;
  }

  .sw .lbl-on {
    position: absolute;
    left: 8px;
    top: 50%;
    transform: translateY(-50%);
    font-size: 10px;
    font-weight: 600;
    color: #0e0e10;
    letter-spacing: 0.03em;
    pointer-events: none;
    opacity: 0;
    transition: opacity 0.2s;
    z-index: 1;
  }

  .sw .thumb {
    position: absolute;
    top: 3px;
    left: 3px;
    width: 24px;
    height: 24px;
    border-radius: 50%;
    background: #ffffff;
    box-shadow: 0 2px 5px rgba(0, 0, 0, 0.22), 0 0.5px 1px rgba(0, 0, 0, 0.1);
    transition: transform 0.25s cubic-bezier(0.4, 0, 0.2, 1);
    z-index: 2;
  }

  input[type="checkbox"].tgl:checked + .sw .track {
    background: #9147ff;
  }

  input[type="checkbox"].tgl:checked + .sw .thumb {
    transform: translateX(34px);
  }

  input[type="checkbox"].tgl:checked + .sw .lbl-off {
    opacity: 0;
  }

  input[type="checkbox"].tgl:checked + .sw .lbl-on {
    opacity: 1;
  }

  /* ——— Segmented control (3 states, same track and thumb as the toggle) ——— */
  .seg {
    position: relative;
    display: flex;
    flex-shrink: 0;
    width: 100%;
    height: 30px;
    padding: 3px;
    border-radius: 6px;
    background: #efeff1;
  }

  .seg .seg-thumb {
    position: absolute;
    top: 3px;
    left: 3px;
    width: calc((100% - 6px) / var(--seg-count));
    height: 24px;
    border-radius: 4px;
    background: #ffffff;
    box-shadow: 0 2px 5px rgba(0, 0, 0, 0.22), 0 0.5px 1px rgba(0, 0, 0, 0.1);
    transform: translateX(calc(var(--seg-index) * 100%));
    transition: transform 0.25s cubic-bezier(0.4, 0, 0.2, 1);
  }

  .seg button {
    position: relative;
    z-index: 1;
    flex: 1;
    min-width: 0;
    padding: 0 2px;
    border: none;
    background: none;
    cursor: pointer;
    font-family: inherit;
    font-size: 12px;
    font-weight: 600;
    color: #53535f;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    transition: color 0.2s;
  }

  .seg button.on {
    color: #0e0e10;
  }

  .btn {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    gap: 6px;
    width: 100%;
    height: 32px;
    padding: 0 14px;
    border-radius: 6px;
    border: none;
    font-family: inherit;
    font-size: 13px;
    font-weight: 600;
    cursor: pointer;
    transition: background-color 0.15s, transform 0.1s;
    white-space: nowrap;
    background: #9147ff;
    color: #fff;
  }

  .btn:active {
    transform: scale(0.97);
    opacity: 0.85;
  }

  .btn:disabled {
    opacity: 0.55;
    cursor: default;
  }

  .btn-primary:hover {
    background: #772ce8;
  }

  /* ——— Ko-fi (echoes the help page's support link) ——— */
  .kofi {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
    margin: 0 10px 8px;
    padding: 6px 12px;
    border-radius: 8px;
    background: #ffffff;
    color: #772ce8;
    font-size: 13px;
    font-weight: 500;
    text-decoration: none;
    transition: background 0.15s;
  }

  .kofi:hover {
    background: #efeff1;
  }

  .kofi-ico {
    font-size: 16px;
    line-height: 1;
  }

  /* ——— Loader ——— */
  .loader {
    min-height: 170px; /* diagonal of the 120px spinner, stable across its rotation */
  }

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
      conic-gradient(#0000 10%, #000),
      linear-gradient(#000 0 0) content-box;
    -webkit-mask: var(--_m);
    mask: var(--_m);
    -webkit-mask-composite: source-out;
    mask-composite: subtract;
    animation: l3 1s infinite linear;
  }

  @keyframes l3 {
    to {
      transform: rotate(1turn);
    }
  }

  /* ——— Dark theme (follows Twitch, matching the config popup) ——— */
  :global(body):has(.app.dark),
  .app.dark {
    background: #0e0e10;
  }

  .app.dark .popup {
    background: #0e0e10;
  }

  .app.dark .card {
    background: #18181b;
  }

  .app.dark .card-header {
    border-bottom-color: rgba(255, 255, 255, 0.1);
  }

  .app.dark .card-header h1 {
    color: #efeff1;
  }

  .app.dark .state-header {
    border-bottom-color: rgba(255, 255, 255, 0.1);
  }

  .app.dark .icon-plate svg {
    fill: #bf94ff;
  }

  .app.dark .state-title {
    color: #efeff1;
  }

  .app.dark .state-message {
    color: #adadb8;
  }

  .app.dark .row:active {
    background: #26262c;
  }

  .app.dark .row:not(:last-child) {
    border-bottom-color: rgba(255, 255, 255, 0.08);
  }

  .app.dark .row-label {
    color: #efeff1;
  }

  .app.dark .row-sub {
    color: #adadb8;
  }

  .app.dark .row-notice {
    color: #adadb8;
  }

  .app.dark .row-link {
    color: #bf94ff;
  }

  .app.dark .sw .track {
    background: #26262c;
  }

  .app.dark .seg {
    background: #26262c;
  }

  .app.dark .seg .seg-thumb {
    background: #53535f;
  }

  .app.dark .seg button,
  .app.dark .sw .lbl-off {
    color: #adadb8;
  }

  .app.dark .seg button.on {
    color: #efeff1;
  }

  .app.dark .kofi {
    background: #18181b;
    color: #bf94ff;
  }

  .app.dark .kofi:hover {
    background: #26262c;
  }
</style>
