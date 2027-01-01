<script>
    import { followTrigger } from '../followTrigger';
    import { _ } from 'svelte-i18n';

    // value = sort strategy id, options = [{id, type, name}], onchange = callback
    // onselect, when given, replaces the assignment: the caller decides whether value changes.
    let { value = $bindable(), options = [], onchange, onselect, disabledReason } = $props();

    const uid = $props.id();
    let selected = $derived(options.find(o => o.id === value));

    let triggerEl = $state();
    let menuStyle = $state("");

    function choose(id) {
        if (value === id) return;
        if (onselect) return onselect(id);
        value = id;
        onchange?.();
    }

    function positionMenu(e) {
        if (e.newState !== 'open') return;
        placeMenu();
    }

    function placeMenu() {
        const r = triggerEl.getBoundingClientRect();
        menuStyle = `top:${r.bottom + 2}px; left:${r.left}px; width:${r.width}px;`;
    }
</script>

<div class="custom-select sort-select">
    <button type="button" class="trigger" bind:this={triggerEl} popovertarget="menu-{uid}">
        <span class="label">{selected ? $_(selected.name) : $_('sortSelect.placeholder')}</span>
        <span class="caret">▲</span>
    </button>

    <ul class="menu" popover id="menu-{uid}" style={menuStyle} onbeforetoggle={positionMenu} use:followTrigger={{ trigger: () => triggerEl, place: placeMenu }}>
        {#each options as opt}
            {@const reason = value === opt.id ? null : disabledReason?.(opt.id)}
            <li>
                <button type="button" class="item" class:active={value === opt.id} disabled={!!reason}
                    popovertarget="menu-{uid}" popovertargetaction="hide"
                    onclick={() => choose(opt.id)}>
                    <span class="option">
                        <span class="label">{$_(opt.name)}</span>
                        {#if reason}<span class="reason">{reason}</span>{/if}
                    </span>
                </button>
            </li>
        {/each}
    </ul>
</div>

<style>
    .sort-select {
        position: relative;
        width: 100%;
        font-size: 1em;
    }
    .trigger {
        display: flex;
        align-items: center;
        gap: 0.5em;
        width: 100%;
        padding: 0.35em 0.6em;
        background: transparent;
        border: 1px solid grey;
        border-radius: 0.4em;
        cursor: pointer;
        text-align: left;
    }
    .caret {
        margin-left: auto;
        transition: transform 0.15s ease;
        rotate: 180deg;
        color: grey;
    }
    .sort-select:has(.menu:popover-open) .caret { transform: rotate(180deg); }

    .menu {
        position: fixed;
        max-height: 240px;
        overflow-y: auto;
        margin: 0;
        padding: 0.25em;
        list-style: none;
        border: 1px solid grey;
        border-radius: 0.4em;
        background: inherit;
        color: inherit;
        box-shadow: 0 4px 12px rgba(0, 0, 0, 0.4);
    }
    .item {
        display: flex;
        align-items: center;
        gap: 0.5em;
        width: 100%;
        padding: 0.4em 0.5em;
        background: transparent;
        border: none;
        border-radius: 0.3em;
        cursor: pointer;
        text-align: left;
        color: inherit;
    }
    .item:hover:enabled { background: rgba(145, 71, 255, 0.25); }
    .item:disabled { cursor: not-allowed; }
    .item:disabled .label { opacity: 0.5; }
    .option {
        display: flex;
        flex-direction: column;
        min-width: 0;
    }
    .reason {
        font-size: 0.8em;
        line-height: 1.3;
        opacity: 0.8;
    }
    .item.active { background: rgba(145, 71, 255, 0.45); }

    .label {
        white-space: nowrap;
        overflow: hidden;
        text-overflow: ellipsis;
    }
</style>
