<script>
    import DraggableChannel from './DraggableChannel.svelte';
    import { parentFinalizeEvent, draggedEntry } from "../event.svelte.js";
    import { _ } from 'svelte-i18n';
    import { derived, writable, get } from 'svelte/store';
    import * as CST from '../../constantes.js'
    
    import { dndzone, TRIGGERS, SHADOW_ITEM_MARKER_PROPERTY_NAME, DRAGGED_ELEMENT_ID } from "svelte-dnd-action";

    let { items } = $props();

    let searchString = $state('');

    let itemsWithIds = $derived.by(() => {
      if (!items) return [];
      return items.map(item => ({
        ...item,
        id: item.channel_id + Math.round(Math.random() * 100000)
      }));
    });


    let filtered = $derived.by(() => {
      if (!itemsWithIds || itemsWithIds.length < 1) {
        return writable([{
          id: -1,
          channel_name: get(_)('mainList.noChannels')
        }])
      }
      let a = itemsWithIds;
      let set = new Set(itemsWithIds);
      if (searchString.length > 0) {
        a = itemsWithIds.filter(x => {
          if (x.channel_name.toLowerCase().includes(searchString.toLowerCase()))
          return x.channel_name.toLowerCase().includes(searchString.toLowerCase());
        })
      }
      return a;
    }
    );
  
    function holdPressedEntry(e) {
        const index = [...e.currentTarget.children].findIndex(child => child.contains(e.target));
        draggedEntry.current = filtered[index] ?? draggedEntry.current;
    }

    let shouldIgnoreDndEvents = false;
    let count = 0;
    function handleDndConsider(e) {
        count++;
        const {trigger, id} = e.detail.info;
        if (trigger === TRIGGERS.DRAG_STARTED) {
            draggedEntry.current = filtered.find(item => item.id === id) ?? draggedEntry.current;
            const idx = filtered.findIndex(item => item.id === id);
            const newId = id + Math.round(Math.random()*100000);
						// the line below was added in order to be compatible with version svelte-dnd-action 0.7.4 and above 
					  e.detail.items = e.detail.items.filter(item => !item[SHADOW_ITEM_MARKER_PROPERTY_NAME]);
            e.detail.items.splice(idx, 0, {...filtered[idx], id: newId});
            // items = e.detail.items;
            filtered = e.detail.items;
            shouldIgnoreDndEvents = true;
        }
        else if (!shouldIgnoreDndEvents) {
          filtered = e.detail.items;
        }
    }
    function handleDndFinalize(e) {
      parentFinalizeEvent.current = e.detail;
      draggedEntry.current = null;

        if (!shouldIgnoreDndEvents) {
          filtered = e.detail.items;
        }
        else {
            filtered = e.detail.items;
            shouldIgnoreDndEvents = false;
        }
    }
    const flipDurationMs = 0;

function show() {
  console.log("list", $items);
}
</script>

<style>
    .channels-list-root {
        display: flex;
        flex-direction: column;
        height: 100%;
        max-height: 100%;
    }
    .list-header {
        flex: 0 0 auto;
    }
    .results {
        position: relative;
        display: flex;
        flex-direction: column;
        flex: 1 1 auto;
        min-height: 0;
    }
    .no-results {
        position: absolute;
        inset: 0;
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 0.7em;
        padding: 0 1em;
        text-align: center;
        color: var(--empty-hint-text, inherit);
        pointer-events: none;
    }
    .no-results svg {
        stroke: var(--empty-hint-arrow, currentColor);
    }
    .no-results p {
        margin: 0;
        font-family: Roobert, Tajawal, Inter, "Helvetica Neue", Helvetica, Arial, sans-serif;
        font-size: 1.1em;
        line-height: 1.4;
        text-wrap: balance;
    }
    section {
      flex: 1 1 auto;
      min-height: 0;
      overflow-y: auto;
      /* max-height: 95%; */
    }
    input[type=text] {
        font-size: 1em;
        background: transparent;
        box-sizing: border-box;
        width: 100%;
        height: 30px;
        margin-bottom: 6px;
        padding: 0 28px 0 10px;
        border: 1px solid var(--field-border);
        border-radius: 6px;
        background: var(--search-bg);
    }
    input[type="text"]:focus {
        outline: none;
        border-color: #9147ff;
    }
    .search-wrapper {
        position: relative;
        display: flex;
        align-items: center;
    }
    .clear-search-btn {
        position: absolute;
        top: 7px;
        right: 0.4em;
        display: flex;
        align-items: center;
        justify-content: center;
        background: transparent;
        border: none;
        padding: 0.2em;
        cursor: pointer;
        color: var(--empty-hint-text);
        opacity: 0.8;
    }
    .clear-search-btn:hover {
        opacity: 1;
    }
    :global(section#main-channels-list a) {
      /* border: 1px solid red !important; */
        padding: 0.357em 0em 0.357em 0em;
    }

</style>



<div class="channels-list-root">
  <div class="list-header">
    <div class="search-wrapper">
      <input type="text" name="listFilter" id="listFilter" placeholder={$_('mainList.searchPlaceholder')} bind:value={searchString} />
      {#if searchString.length > 0}
        <button type="button" class="clear-search-btn" aria-label={$_('mainList.clearSearch')} onclick={() => searchString = ''}>
          <svg viewBox="0 0 16 16" width="12" height="12">
            <path d="M2 2 L14 14 M14 2 L2 14" stroke="currentColor" stroke-width="2" stroke-linecap="round" />
          </svg>
        </button>
      {/if}
    </div>
  </div>
  <div class="results">
  <!-- svelte-ignore a11y_click_events_have_key_events -->
  <!-- svelte-ignore a11y_no_static_element_interactions -->
  <section onclick={show} onmousedowncapture={holdPressedEntry} ontouchstartcapture={holdPressedEntry} id="main-channels-list" class="channels" use:dndzone={{items: filtered, flipDurationMs, dropFromOthersDisabled: true}} onconsider={handleDndConsider} onfinalize={handleDndFinalize}>
              {#each filtered as item(item.id)}
              <DraggableChannel
              channelId={item.channel_id}
              channelName={item.channel_id === CST.ALL_OTHER_CHANNELS ? $_('display.allOtherChannels') : item.channel_name}
              channelProfilePic={item.profile_image_url}
              viewerCount={item.viewer_count}
              gameName={item.game_name}
              isLive={item.isLive}
              greyIfOffline={false}
              showOffline={false}/>
              {/each}
  </section>
    {#if searchString.length > 0 && filtered.length === 0}
      <div class="no-results" role="status">
        <svg viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true">
          <circle cx="11" cy="11" r="6.5" />
          <path d="M16 16l4.5 4.5M8.8 8.8l4.4 4.4M13.2 8.8l-4.4 4.4" />
        </svg>
        <p>{$_('mainList.noResults')}</p>
      </div>
    {/if}
  </div>
</div>

