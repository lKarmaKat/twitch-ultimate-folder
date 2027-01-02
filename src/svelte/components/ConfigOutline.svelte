<script>
  import * as CST from '../../constantes.js';
  import { _ } from 'svelte-i18n';
  import { tick } from 'svelte';
  import { SvelteSet } from 'svelte/reactivity';
  import { configChangeEvent, allOthersChannelSelectedEvent } from '../event.svelte.js';
  import { effectiveLayout, isAutomaticList } from '../layoutRules';
  import { countChannels } from '../listVisibility';
  import LayoutStackIcon from './icons/LayoutStackIcon.svelte';
  import LayoutSplitIcon from './icons/LayoutSplitIcon.svelte';
  import LayoutFlyoutIcon from './icons/LayoutFlyoutIcon.svelte';
  import LayoutTabsIcon from './icons/LayoutTabsIcon.svelte';
  import LayoutGridIcon from './icons/LayoutGridIcon.svelte';
  import LayoutDockIcon from './icons/LayoutDockIcon.svelte';

  let { configManager } = $props();

  const LAYOUT_ICONS = {
    [CST.LIST_LAYOUT_STACK]: LayoutStackIcon,
    [CST.LIST_LAYOUT_SPLIT]: LayoutSplitIcon,
    [CST.LIST_LAYOUT_FLYOUT]: LayoutFlyoutIcon,
    [CST.LIST_LAYOUT_TABS]: LayoutTabsIcon,
    [CST.LIST_LAYOUT_GRID]: LayoutGridIcon,
    [CST.LIST_LAYOUT_DOCK]: LayoutDockIcon,
  };

  const collapsed = new SvelteSet();

  let rootItems = $derived(configManager.selectedConfig?.rootList?.items ?? []);

  function hasOutlineChildren(list) {
    return (list.items ?? []).some((item) => item.type === CST.TYPE_LIST);
  }

  function toggle(listId) {
    if (!collapsed.delete(listId)) collapsed.add(listId);
  }

  async function goTo(listId, allOthers = false) {
    configChangeEvent.current = listId;
    allOthersChannelSelectedEvent.current = allOthers;
    await tick();
    const list = document.getElementById(`list-${listId}`);
    const target = allOthers ? list?.querySelector(`#remove-${CST.ALL_OTHER_CHANNELS}`)?.closest('.channel') : list;
    const scroller = document.getElementById('config-list');
    if (!target || !scroller) return;
    const offset = target.getBoundingClientRect().top - scroller.getBoundingClientRect().top;
    scroller.scrollBy({ top: offset - 8, behavior: 'smooth' });
  }

  function isSelected(listId) {
    return configChangeEvent.current === listId && !allOthersChannelSelectedEvent.current;
  }

  function themeColor(list) {
    return CST.THEME_COLOR.find((color) => color.id === list.style?.theme)?.color;
  }
</script>

{#snippet branch(listId, depth)}
  {#each configManager.selectedConfig[listId]?.items ?? [] as item (item.id)}
    {#if item.type === CST.TYPE_LIST}
      {@const list = configManager.selectedConfig[item.id]}
      {#if list}
        {@const LayoutIcon = LAYOUT_ICONS[effectiveLayout(list)] ?? LayoutStackIcon}
        {@const live = countChannels(configManager, item.id).live}
        <li>
          <div class="row" class:selected={isSelected(item.id)}>
            {#if hasOutlineChildren(list)}
              <button type="button" class="chevron" class:open={!collapsed.has(item.id)}
                aria-expanded={!collapsed.has(item.id)} aria-label={list.name} onclick={() => toggle(item.id)}>
                <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3l5 5-5 5" /></svg>
              </button>
            {:else}
              <span class="chevron"></span>
            {/if}
            <button type="button" class="target" onclick={() => goTo(item.id)}>
              <span class="icon" style:color={themeColor(list)}><LayoutIcon /></span>
              <span class="name">{list.name}</span>
              {#if isAutomaticList(list)}
                <svg class="bolt" viewBox="0 0 16 16" aria-hidden="true"><path d="M9 1 3 9h4l-1 6 7-9H9z" /></svg>
              {/if}
              <span class="live" class:none={!live}><i></i>{live}</span>
            </button>
          </div>
          {#if hasOutlineChildren(list) && !collapsed.has(item.id)}
            <ul class="nested">{@render branch(item.id, depth + 1)}</ul>
          {/if}
        </li>
      {/if}
    {:else if item.type === CST.TYPE_SEPARATOR}
      <li class="separator">
        {#if item.name}<span>{item.name}</span>{/if}
      </li>
    {:else if item.channel_id === CST.ALL_OTHER_CHANNELS}
      <li>
        <div class="row" class:selected={configChangeEvent.current === listId && allOthersChannelSelectedEvent.current}>
          <span class="chevron"></span>
          <button type="button" class="target others" onclick={() => goTo(listId, true)}>
            <span class="name">{item.name?.trim() || $_('display.allOtherChannels')}</span>
          </button>
        </div>
      </li>
    {/if}
  {/each}
{/snippet}

<nav id="config-outline" aria-label={$_('configOutline.title')}>
  {#if rootItems.length}
    <p class="hint">{$_('configOutline.hint')}</p>
    <ul>{@render branch('rootList', 0)}</ul>
  {:else}
    <p class="empty">{$_('configOutline.empty')}</p>
  {/if}
</nav>

<style>
  nav {
    flex: 1 1 auto;
    min-height: 0;
    overflow-y: auto;
    padding: 0 2px;
    font-size: 13px;
    color: var(--btn-text);
  }
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .nested {
    margin-left: 7px;
    padding-left: 7px;
    border-left: 1px solid var(--panel-line);
  }
  .hint {
    margin: 0 0 10px;
    font-size: 11px;
    color: var(--section-fg);
  }
  .empty {
    margin: 0;
    padding: 24px 10px;
    text-align: center;
    line-height: 1.5;
    color: var(--section-fg);
  }
  .row {
    display: flex;
    align-items: center;
    gap: 2px;
    height: 28px;
    border-radius: 4px;
  }
  .row:hover {
    background: var(--btn-soft);
  }
  button {
    margin: 0;
    padding: 0;
    border: none;
    background: none;
    color: inherit;
    font: inherit;
    cursor: pointer;
  }
  .chevron {
    display: flex;
    flex: none;
    align-items: center;
    justify-content: center;
    width: 14px;
    height: 100%;
    color: var(--section-fg);
  }
  .chevron svg {
    width: 10px;
    height: 10px;
    fill: none;
    stroke: currentColor;
    stroke-width: 2;
  }
  .chevron.open svg {
    transform: rotate(90deg);
  }
  .target {
    display: flex;
    flex: 1 1 auto;
    align-items: center;
    gap: 6px;
    min-width: 0;
    height: 100%;
    padding-right: 6px;
    text-align: left;
  }
  .target:hover .name {
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .icon {
    display: flex;
    flex: none;
    width: 14px;
    height: 14px;
    color: var(--outline-accent);
  }
  .icon :global(svg) {
    margin: 0;
    fill: currentColor;
  }
  .name {
    flex: 1 1 auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .row.selected {
    background: var(--selected-header-bg);
    font-weight: 600;
  }
  .others {
    padding-left: 20px;
    color: var(--section-fg);
  }
  .bolt {
    flex: none;
    width: 11px;
    height: 11px;
    fill: #e0a100;
  }
  .live {
    display: inline-flex;
    flex: none;
    align-items: center;
    justify-content: flex-end;
    gap: 4px;
    min-width: 22px;
    font-size: 11px;
    font-variant-numeric: tabular-nums;
  }
  .live i {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: #eb0400;
  }
  .live.none {
    color: var(--section-fg);
  }
  .live.none i {
    background: var(--panel-line);
  }
  .separator {
    display: flex;
    align-items: center;
    gap: 8px;
    height: 22px;
    padding-left: 2px;
    font-size: 10px;
    font-weight: 600;
    letter-spacing: 0.08em;
    text-transform: uppercase;
    color: var(--section-fg);
  }
  .separator::after {
    content: "";
    flex: 1;
    border-top: 1px solid var(--panel-line);
  }
</style>
