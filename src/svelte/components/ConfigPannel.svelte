<script>
	import { configChangeEvent, allOthersChannelSelectedEvent } from "../event.svelte.js";
    import * as CST from '../../constantes.js'
    import { _ } from 'svelte-i18n';
    import { writable } from 'svelte/store';
    import ConfigManager from "../configManager.svelte.js";
    import IconSelect from "./IconSelect.svelte";
    import BarColorSelect from "./BarColorSelect.svelte";
    import CounterTypeSelect from "./CounterTypeSelect.svelte";
    import SortSelect from "./SortSelect.svelte";
    import SourceRuleEditor from "./SourceRuleEditor.svelte";
    import { applyListDefaults } from '../configSnapshot.js';
    import { confirmRequest } from '../event.svelte.js';
    import { effectiveLayout, layoutRefusal, allowsDirectChannels, countDirectChannels, removeDirectChannels, applyLayout, offlineMode } from '../layoutRules';
    import { getPanelVisibility, isLastOpener } from '../panelRules';
    import { refusalText } from '../refusalText.js';

    let { configManager } = $props();
    let listeId = $derived(configChangeEvent.current);
    let listConfig = $state();
    let allOtherItem = $state();
    const sortOptions = CST.SORT_STRATEGY.filter(s => s.id !== CST.CUSTOM_SORT);
    const headerOptions = CST.ALL_OTHER_HEADER_TYPE;
    const layoutOptions = CST.LIST_LAYOUT_OPTIONS;
    const toggle = (options, key) => options.find(o => o.key === key);
    const [startup, hover, click, alwaysShow] = CST.BEHAVIOUR;
    let layout = $derived(effectiveLayout(listConfig));
    let shows = $derived(listConfig && configManager.selectedConfig[listeId]
        ? getPanelVisibility(configManager.selectedConfig, listeId)
        : null);

    function requestLayout(next) {
        const listId = listeId;
        if (layoutRefusal(configManager.selectedConfig, listId, next)) return;
        const count = countDirectChannels(listConfig);
        if (!count || allowsDirectChannels({ ...listConfig, type: { ...listConfig.type, layout: next } })) {
            applyLayout(listConfig, next);
            return;
        }
        confirmRequest.current = {
            id: 'layout-confirm',
            message: $_('configPopup.removeChannelsPrompt', { values: { name: listConfig.name, count } }),
            confirmLabel: $_('configPopup.removeChannels'),
            onConfirm: () => {
                const list = configManager.selectedConfig?.[listId];
                if (!list) return;
                applyListDefaults(list);
                removeDirectChannels(list);
                applyLayout(list, next);
            }
        };
    }

    // A rule-driven list refills itself: custom sort (drag order) has nothing to act on.
    let isSmartList = $derived((listConfig?.source?.kind ?? CST.SOURCE_KIND_MANUAL) !== CST.SOURCE_KIND_MANUAL);
    let sortSelectOptions = $derived(isSmartList ? sortOptions : CST.SORT_STRATEGY);
    let hasConfigurableItem = $derived(
        Object.values(configManager.selectedConfig ?? {}).some(list =>
            (list.items ?? []).some(item => item.type === CST.TYPE_LIST || item.channel_id === CST.ALL_OTHER_CHANNELS)
        )
    );
    $effect(() => {
        if (listeId) {
            listConfig = configManager.selectedConfig[listeId];
            applyListDefaults(listConfig);
            allOtherItem = listConfig?.items?.find(i => i.channel_id === CST.ALL_OTHER_CHANNELS);
        } else {
            listConfig = null;
            allOtherItem = null;
        }
    })

    // let otherChannelsConfig = $state();
    // $effect(() => {
        
    // })

</script>

{#snippet checkbox(id, target, key, option, locked = false)}
    <div class="behavior-item" title={locked ? $_('behaviour.keepOneOpener') : undefined}>
        <input type="checkbox" {id} disabled={locked} bind:checked={target[key]}/>
        <label for={id}>{$_(option.label)}</label>
        <span class="help-badge" data-tooltip={$_(option.tooltip)}>?</span>
    </div>
{/snippet}

{#snippet behaviour(option)}
    {@render checkbox(option.id, listConfig.behavior, option.id, option, isLastOpener(listConfig.behavior, option.id))}
{/snippet}

{#snippet typeOption(key)}
    {@render checkbox(key, listConfig.type, key, toggle(CST.TYPE_OPTIONS, key))}
{/snippet}

{#snippet styleOption(key)}
    {@const option = toggle(CST.STYLE_OPTIONS, key)}
    {@render checkbox(key, listConfig.style[option.group], key, option)}
{/snippet}

{#snippet selectRow(label, help, control)}
    <div class="row">
        <p>{$_(label)}</p>
        <span class="help-badge" data-tooltip={$_(help)}>?</span>
        {@render control()}
    </div>
{/snippet}

<div class="pannel-container">
    {#if allOthersChannelSelectedEvent.current}
        {#if allOtherItem}
            <div class="pannel-header">
                <p>{$_('configPannel.listName')} : </p>
                <input type="text"
                name="liste-name"
                id="liste-name"
                bind:value={allOtherItem.name} placeholder={$_('display.allOtherChannels')} />
            </div>
            <div class="pannel-body">
                <div class="bloc">
                    <p class="bloc-title">{$_('configPannel.groupContent')}</p>
                    {#snippet allOthersSort()}
                        <SortSelect bind:value={allOtherItem.sort} options={sortOptions}/>
                    {/snippet}
                    {@render selectRow('configPannel.sortMode', 'configPannel.sortStrategy', allOthersSort)}
                </div>
                <div class="bloc">
                    <p class="bloc-title">{$_('configPannel.groupHeader')}</p>
                    {#snippet allOthersHeader()}
                        <SortSelect bind:value={allOtherItem.type} options={headerOptions}/>
                    {/snippet}
                    {@render selectRow('configPannel.headerMode', 'configPannel.headerModeHelp', allOthersHeader)}
                    {#if allOtherItem.type === CST.ALL_OTHER_HEADER_SORTABLE}
                        {#snippet allOthersSize()}
                            <SortSelect bind:value={allOtherItem.height} options={CST.HEADER_HEIGHT_TYPE}/>
                        {/snippet}
                        {@render selectRow('configPannel.headerSize', 'configPannel.headerSizeHelp', allOthersSize)}
                        {#if allOtherItem.height !== CST.HEADER_HEIGHT_SMALL}
                            {#snippet allOthersIcon()}
                                <IconSelect bind:value={allOtherItem.iconType}/>
                            {/snippet}
                            {@render selectRow('configPannel.listHeaderIcon', 'configPannel.listIconHelp', allOthersIcon)}
                        {/if}
                    {/if}
                </div>
            </div>
        {/if}
    {:else if listConfig}
        <div class="pannel-header">
            <!-- svelte-ignore missing-declaration -->
            <p>{$_('configPannel.listName')} : </p>
            <input type="text"
            name="liste-name"
            id="liste-name"
            bind:value={listConfig.name} placeholder={$_('configPannel.listNamePlaceholder')} />
        </div>
        {#if listConfig.behavior && shows}
            <div class="pannel-body">
                <div class="bloc">
                    <p class="bloc-title">{$_('configPannel.groupLayout')}</p>
                    {#snippet layoutSelect()}
                        <SortSelect
                            value={layout}
                            options={layoutOptions}
                            disabledReason={(id) => refusalText($_, layoutRefusal(configManager.selectedConfig, listeId, id))}
                            onselect={requestLayout}/>
                    {/snippet}
                    {@render selectRow('configPannel.listLayout', 'configPannel.listLayoutHelp', layoutSelect)}
                    {#if shows.columns}
                        <div class="row">
                            <p>{$_('configPannel.listColumns')}</p>
                            <input type="number" min="2" max="6" bind:value={listConfig.type.columns} />
                        </div>
                    {/if}
                    {#if shows.liveHalo}
                        <div class="grid">
                            {@render styleOption(CST.STYLE_DOCK_LIVE_HALO)}
                        </div>
                    {/if}
                </div>
                <div class="bloc">
                    <p class="bloc-title">{$_('configPannel.groupContent')}</p>
                    <SourceRuleEditor listConfig={listConfig} configManager={configManager} showsAutoRotate={shows.autoRotate}/>
                    {#if shows.sort}
                        {#snippet sortSelect()}
                            <SortSelect bind:value={listConfig.sort} options={sortSelectOptions}/>
                        {/snippet}
                        {@render selectRow('configPannel.sortMode', 'configPannel.sortStrategy', sortSelect)}
                    {/if}
                    {#if shows.offline}
                        {#snippet offlineSelect()}
                            <SortSelect
                                value={offlineMode(listConfig)}
                                options={CST.OFFLINE_OPTIONS}
                                disabledReason={(id) => id === CST.OFFLINE_MIXED && listConfig.sort === CST.VIEWER_SORT ? $_('offlineMode.noMixedByViewers') : null}
                                onselect={(id) => listConfig.type[CST.TYPE_OFFLINE] = id}/>
                        {/snippet}
                        {@render selectRow('configPannel.offlineChannels', 'configPannel.offlineChannelsHelp', offlineSelect)}
                    {/if}
                    {#if shows.maxItems}
                        <div class="row">
                            <p>{$_('configPannel.maxItems')}</p>
                            <span class="help-badge" data-tooltip={$_('configPannel.maxItemsHelp')}>?</span>
                            <input type="number" min="0" bind:value={listConfig.type.maxItems} />
                        </div>
                    {/if}
                </div>
                {#if shows.expansion || shows.exclusive || shows.alwaysShow}
                    <div class="bloc">
                        <p class="bloc-title">{$_('configPannel.groupOpening')}</p>
                        <div class="grid">
                            {#if shows.expansion}
                                {@render behaviour(startup)}
                                {@render behaviour(hover)}
                                {@render behaviour(click)}
                            {/if}
                            {#if shows.exclusive}
                                {@render typeOption(CST.TYPE_EXCLUSIVE)}
                            {/if}
                            {#if shows.alwaysShow}
                                {@render behaviour(alwaysShow)}
                            {/if}
                        </div>
                    </div>
                {/if}
                <div class="bloc">
                    <p class="bloc-title">{$_('configPannel.groupHeader')}</p>
                    {#if shows.shownIn}
                        <p class="shown-in">{$_(shows.shownIn.layout === CST.LIST_LAYOUT_TABS ? 'configPannel.shownAsTab' : 'configPannel.shownAsColumn', { values: { name: shows.shownIn.name } })}</p>
                    {/if}
                    {#if shows.headless}
                        <div class="grid">
                            {@render typeOption(CST.TYPE_HEADLESS)}
                        </div>
                    {/if}
                    {#if shows.height}
                        {#snippet heightSelect()}
                            <SortSelect bind:value={listConfig.type.height} options={CST.HEADER_HEIGHT_TYPE}/>
                        {/snippet}
                        {@render selectRow('configPannel.headerSize', 'configPannel.headerSizeHelp', heightSelect)}
                    {/if}
                    {#if shows.icon}
                        {#snippet iconSelect()}
                            <IconSelect bind:value={listConfig.type.iconType}/>
                        {/snippet}
                        {@render selectRow('configPannel.listHeaderIcon', 'configPannel.listIconHelp', iconSelect)}
                    {/if}
                    {#if shows.badge}
                        {#snippet badgeSelect()}
                            <CounterTypeSelect bind:value={listConfig.type.viewerCountType}/>
                        {/snippet}
                        {@render selectRow('configPannel.listHeaderBadge', 'configPannel.listCounterBadgeHelp', badgeSelect)}
                    {/if}
                    <div class="grid">
                        {#if shows.chevron}
                            {@render typeOption(CST.TYPE_CHEVRON)}
                        {/if}
                        {#if shows.rounded}
                            {@render styleOption(CST.STYLE_PILL_HEADER)}
                        {/if}
                    </div>
                </div>
                <div class="bloc">
                    <p class="bloc-title">{$_('configPannel.groupColor')}</p>
                    {#snippet colorSelect()}
                        <BarColorSelect bind:value={listConfig.style.theme}/>
                    {/snippet}
                    {@render selectRow('configPannel.listHeaderBarColor', 'configPannel.listHeaderBarColorHelp', colorSelect)}
                    <div class="grid">
                        {#if shows.bar}
                            {@render styleOption(CST.STYLE_HAS_BAR)}
                        {/if}
                        {#if shows.rail}
                            {@render styleOption(CST.STYLE_INDENT_RAIL)}
                        {/if}
                    </div>
                </div>
            </div>
        {/if}
    {:else}
        <div class="select-channel-flex">
            <p class="hint-text">
                {hasConfigurableItem
                    ? $_('configPannel.selectListPrompt')
                    : $_('configPannel.emptyConfigPrompt')}
            </p>
        </div>
    {/if}
</div>


<style>
    :global(.pannel-container .row),
    :global(.pannel-container .behavior-item) {
        position: relative;
    }
    :global(.pannel-container span.help-badge) {
        position: static;
    }
    :global(.pannel-container span.help-badge::after) {
        left: 0;
        right: 0;
        bottom: calc(100% + 6px);
        width: auto;
        max-width: 340px;
        transform: none;
    }
    .select-channel-flex {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        padding: 0;
        height: 100%;
    }
    .select-channel-flex .hint-text {
        margin: 0;
        padding: 0 1em;
        font-size: 1.3em;
        line-height: 1.4;
        text-align: center;
        color: var(--empty-hint-text, inherit);
    }
    .pannel-container {
        box-sizing: border-box;
        width: 100%;
        height: 100%;
        padding: 0.3em 0em 0.3em 0em;
    }
    .pannel-header {
        padding: 2px 4px 12px;
        min-width: 0;
    }
    .pannel-header p,
    .bloc-title {
        font-size: 11px;
        font-weight: 600;
        letter-spacing: 0.07em;
        text-transform: uppercase;
        color: var(--section-fg);
    }
    .pannel-header p {
        margin: 0 0 6px;
    }
    .pannel-header input[type=text] {
        box-sizing: border-box;
        width: 100%;
        height: 32px;
        padding: 0 10px;
        border: 1px solid var(--field-border);
        border-radius: 4px;
        background: var(--field-bg);
        font: 600 15px Inter, Roobert, "Helvetica Neue", Helvetica, Arial, sans-serif;
    }
    .bloc {
        margin: 0;
        padding: 12px 4px;
        border-top: 1px solid var(--panel-line);
    }
    .bloc-title {
        margin: 0 0 8px;
    }
    .shown-in {
        opacity: 0.8;
    }
    .pannel-body {
        display: flex;
        flex-direction: column;
    }
    p {
        font-size: 1em;
        /* To keep the alignment when the p becomes an input */
        padding-bottom: 1px; 
    }
    input[type=text] {
        font-size: 1em;
        background: transparent;
        border: none;
        border-bottom: 1px solid #000000;
    }
    input[type="text"]:focus {
        outline: none;
    }
    input[type="number"] {
        font: inherit;
        width: 4em;
        background: transparent;
        border: 1px solid grey;
        border-radius: 0.3em;
        padding: 0.2em 0.4em;
    }
    .behavior-item,
    .row {
        display: flex;
        align-items: center;
        gap: 0.4em;
    }
    .row {
        margin: 10px 0 0;
        flex-wrap: wrap;
    }
    .bloc-title + .row {
        margin-top: 0;
    }

/* The "?" badge */
/* .help-badge {
    position: relative;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 16px;
    height: 16px;
    border-radius: 50%;
    color: #fff;
    font-size: 0.7em;
    font-weight: 700;
    cursor: help;
    user-select: none;
    flex-shrink: 0;
}

.help-badge::after {
    content: attr(data-tooltip);
    position: absolute;
    bottom: calc(100% + 6px);
    left: 50%;
    transform: translateX(5%) translateY(40%);
    width: max-content;
    max-width: 200px;
    padding: 0.4em 0.6em;
    border-radius: 0.4em;
    background: #1f1f23;
    color: #efeff1;
    font-size: 1.6em;
    font-weight: 400;
    line-height: 1.3;
    text-align: center;
    white-space: normal;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.12s ease, transform 0.12s ease;
    z-index: 10;
} */

/* Small arrow */
/* .help-badge::before {
    content: "";
    position: absolute;
    bottom: calc(100% + 1px);
    left: 50%;
    transform: translateX(-50%) translateY(4px);
    border: 5px solid transparent;
    border-top-color: #1f1f23;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.12s ease, transform 0.12s ease;
    z-index: 10;
} */
/* .help-badge:hover::after,
.help-badge:hover::before {
    opacity: 1;
    transform: translateX(5%) translateY(50%);
} */
</style>