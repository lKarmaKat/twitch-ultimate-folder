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
    import { effectiveLayout, layoutRefusal, allowsDirectChannels, countDirectChannels, removeDirectChannels } from '../layoutRules';
    import { refusalText } from '../refusalText.js';

    let { configManager } = $props();
    let listeId = $derived(configChangeEvent.current);
    let listConfig = $state();
    let allOtherItem = $state();
    const sortOptions = CST.SORT_STRATEGY.filter(s => s.id !== CST.CUSTOM_SORT);
    const headerOptions = CST.ALL_OTHER_HEADER_TYPE;
    const behaviorTypeOptions = CST.TYPE_OPTIONS.filter(o => o.group === 'behavior');
    const styleTypeOptions = CST.TYPE_OPTIONS.filter(o => o.group === 'style');
    const layoutOptions = CST.LIST_LAYOUT_OPTIONS;
    let layout = $derived(effectiveLayout(listConfig));
    let showsColumns = $derived(layout === CST.LIST_LAYOUT_GRID);
    let showsRail = $derived(!CST.LIST_LAYOUTS_WITHOUT_RAIL.includes(layout));
    let showsHeadless = $derived(
        listConfig?.type.layout === CST.LIST_LAYOUT_DOCK
        || listConfig?.type.layout === CST.LIST_LAYOUT_STACK
        || listConfig?.type.layout === CST.LIST_LAYOUT_GRID
        || listConfig?.type.layout === CST.LIST_LAYOUT_SPLIT
    );
    // pillHeader/hasBar/chevron only style the list-header, which a headless list never renders.
    let hidesHeaderStyle = $derived(
        (listConfig?.type.layout === CST.LIST_LAYOUT_DOCK
            || listConfig?.type.layout === CST.LIST_LAYOUT_GRID
            || listConfig?.type.layout === CST.LIST_LAYOUT_SPLIT)
        && listConfig?.type[CST.TYPE_HEADLESS]
    );
    function applyLayout(list, next) {
        list.type.layout = next;
        if (next === CST.LIST_LAYOUT_DOCK) list.type[CST.TYPE_HEADLESS] = true;
        else if (next === CST.LIST_LAYOUT_STACK) list.type[CST.TYPE_HEADLESS] = false;
    }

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

<div class="pannel-container">
    {#if allOthersChannelSelectedEvent.current}
        {#if allOtherItem}
            <div class="pannel-header">
                <p>{$_('display.allOtherChannels')}</p>
            </div>
            <div class="pannel-body">
                <div class="bloc">
                    <div class="row">
                        <p>{$_('configPannel.headerMode')}</p>
                        <span class="help-badge" data-tooltip={$_('configPannel.headerModeHelp')}>?</span>
                        <SortSelect
                            bind:value={allOtherItem.type}
                            options={headerOptions}/>
                    </div>
                    {#if allOtherItem.type === CST.ALL_OTHER_HEADER_SORTABLE}
                        <div class="row">
                            <p>{$_('configPannel.headerSize')}</p>
                            <span class="help-badge" data-tooltip={$_('configPannel.headerSizeHelp')}>?</span>
                            <SortSelect
                                bind:value={allOtherItem.height}
                                options={CST.HEADER_HEIGHT_TYPE}/>
                        </div>
                        {#if allOtherItem.height !== CST.HEADER_HEIGHT_SMALL}
                            <div class="row">
                                <p>{$_('configPannel.listHeaderIcon')}</p>
                                <span class="help-badge" data-tooltip={$_('configPannel.listIconHelp')}>?</span>
                                <IconSelect
                                    bind:value={allOtherItem.iconType}/>
                            </div>
                        {/if}
                    {/if}
                    <div class="row">
                        <p>{$_('configPannel.sortMode')}</p>
                        <span class="help-badge" data-tooltip={$_('configPannel.sortStrategy')}>?</span>
                        <SortSelect
                            bind:value={allOtherItem.sort}
                            options={sortOptions}/>
                    </div>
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
        {#if listConfig.behavior}
            <div class="pannel-body">
                <div class="bloc">
                    <SourceRuleEditor listConfig={listConfig} configManager={configManager}/>
                </div>
                <div class="bloc">
                    <p>{$_('configPannel.behavior')}</p>
                    <div class="grid">
                        {#each CST.BEHAVIOUR as item}
                            <div class="behavior-item">
                                <input
                                    type="checkbox"
                                    id={item.id}
                                    bind:checked={listConfig.behavior[item.id]}/>
                                <label for={item.id}>{$_(item.label)}</label>
                                <span
                                    class="help-badge"
                                    data-tooltip={$_(item.tooltip)}>?</span>
                            </div>
                        {/each}
                        {#each behaviorTypeOptions as item}
                            <div class="behavior-item">
                                <input
                                    type="checkbox"
                                    id={item.key}
                                    bind:checked={listConfig.type[item.key]}/>
                                <label for={item.key}>{$_(item.label)}</label>
                                <span
                                    class="help-badge"
                                    data-tooltip={$_(item.tooltip)}>?</span>
                            </div>
                        {/each}
                    </div>
                    <div class="row">
                        <p>{$_('configPannel.sortMode')}</p>
                        <span class="help-badge" data-tooltip={$_('configPannel.sortStrategy')}>?</span>
                        <SortSelect
                            bind:value={listConfig.sort}
                            options={sortSelectOptions}/>
                    </div>
                </div>
                <div class="bloc">
                    <p>{$_('configPannel.style')}</p>
                    <div class="row">
                        <p>{$_('configPannel.listLayout')}</p>
                        <span class="help-badge" data-tooltip={$_('configPannel.listLayoutHelp')}>?</span>
                        <SortSelect
                            value={layout}
                            options={layoutOptions}
                            disabledReason={(id) => refusalText($_, layoutRefusal(configManager.selectedConfig, listeId, id))}
                            onselect={requestLayout}/>
                    </div>
                    <div class="row">
                        <p>{$_('configPannel.listHeaderBarColor')}</p>
                        <span
                            class="help-badge"
                            data-tooltip={$_('configPannel.listHeaderBarColorHelp')}>?</span>
                        <BarColorSelect
                            bind:value={listConfig.style.theme}/>
                    </div>
                    {#if showsColumns}
                        <div class="row">
                            <p>{$_('configPannel.listColumns')}</p>
                            <input type="number" min="2" max="6" bind:value={listConfig.type.columns} />
                        </div>
                    {/if}
                    <div class="row">
                        <p>{$_('configPannel.maxItems')}</p>
                        <span class="help-badge" data-tooltip={$_('configPannel.maxItemsHelp')}>?</span>
                        <input type="number" min="0" bind:value={listConfig.type.maxItems} />
                    </div>
                    <div class="grid">
                        {#if showsHeadless}
                            {@const headlessItem = CST.TYPE_OPTIONS.find(o => o.key === CST.TYPE_HEADLESS)}
                            <div class="behavior-item">
                                <input
                                    type="checkbox"
                                    id={headlessItem.key}
                                    bind:checked={listConfig.type[headlessItem.key]}/>
                                <label for={headlessItem.key}>{$_(headlessItem.label)}</label>
                                <span
                                    class="help-badge"
                                    data-tooltip={$_(headlessItem.tooltip)}>?</span>
                            </div>
                        {/if}
                        {#each CST.STYLE_OPTIONS as item}
                            {#if (item.key !== CST.STYLE_INDENT_RAIL || showsRail)
                                && (item.key !== CST.STYLE_DOCK_LIVE_HALO || listConfig.type.layout === CST.LIST_LAYOUT_DOCK)
                                && (item.key !== CST.STYLE_PILL_HEADER || !hidesHeaderStyle)
                                && (item.key !== CST.STYLE_HAS_BAR || !hidesHeaderStyle)}
                                <div class="behavior-item">
                                    <input
                                        type="checkbox"
                                        id={item.key}
                                        bind:checked={listConfig.style[item.group][item.key]}/>
                                    <label for={item.key}>{$_(item.label)}</label>
                                    <span
                                        class="help-badge"
                                        data-tooltip={$_(item.tooltip)}>?</span>
                                </div>
                            {/if}
                        {/each}
                        {#each styleTypeOptions as item}
                            {#if item.key !== CST.TYPE_HEADLESS && (item.key !== CST.TYPE_CHEVRON || !hidesHeaderStyle)}
                                <div class="behavior-item">
                                    <input
                                        type="checkbox"
                                        id={item.key}
                                        bind:checked={listConfig.type[item.key]}/>
                                    <label for={item.key}>{$_(item.label)}</label>
                                    <span
                                        class="help-badge"
                                        data-tooltip={$_(item.tooltip)}>?</span>
                                </div>
                            {/if}
                        {/each}
                    </div>
                    <div class="row">
                        <p>{$_('configPannel.headerSize')}</p>
                        <span
                            class="help-badge"
                            data-tooltip={$_('configPannel.headerSizeHelp')}>?</span>
                        <SortSelect
                            bind:value={listConfig.type.height}
                            options={CST.HEADER_HEIGHT_TYPE}/>
                    </div>
                    {#if listConfig.type.height !== CST.HEADER_HEIGHT_SMALL}
                        <div class="row">
                            <p>{$_('configPannel.listHeaderIcon')}</p>
                            <span
                                class="help-badge"
                                data-tooltip={$_('configPannel.listIconHelp')}>?</span>
                            <IconSelect
                                bind:value={listConfig.type.iconType}/>
                        </div>
                    {/if}
                    <div class="row">
                        <p>{$_('configPannel.listHeaderBadge')}</p>
                        <span
                            class="help-badge"
                            data-tooltip={$_('configPannel.listCounterBadgeHelp')}>?</span>
                        <CounterTypeSelect
                            bind:value={listConfig.type.viewerCountType}/>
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
        display: flex;
        flex-direction: row;
        padding: 0.3em 1em;
        border-radius: .3em;
        min-width: 0;
    }
    .pannel-header input {
        flex: 1 1 auto;
        /* Without this the input keeps its intrinsic width (size=20) and overflows */
        min-width: 0;
        /* width: 100%; */
        width: auto;
    }
    .bloc {
        margin: 0.5em 0em;
        padding: 0.5em 1em;
        border: 1px solid grey;
        border-radius: .5em;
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
        margin: 1em 0;
        flex-wrap: wrap;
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