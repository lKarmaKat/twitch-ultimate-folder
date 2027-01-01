<script>
    let { message } = $props();
</script>

<div class="category-empty">
    <span class="icon-plate" aria-hidden="true">
        <!-- Twitch's "live" dot, switched off, as in NoLiveChannels. -->
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6">
            <circle cx="12" cy="12" r="4.5" />
            <path d="M5.6 5.6a9 9 0 0 0 0 12.8M18.4 5.6a9 9 0 0 1 0 12.8" opacity="0.45" stroke-linecap="round" />
        </svg>
    </span>
    <p>{message}</p>
</div>

<style>
    .category-empty {
        display: flex;
        align-items: center;
        gap: 0.6em;
        padding: 0.7em 0.6em;
    }

    .icon-plate {
        flex: none;
        width: 2em;
        height: 2em;
        border-radius: 0.45em;
        display: flex;
        align-items: center;
        justify-content: center;
    }

    .icon-plate svg {
        width: 1.15em;
        height: 1.15em;
    }

    p {
        margin: 0;
        font-size: 0.95em;
        line-height: 1.35;
        text-wrap: balance;
    }
</style>
