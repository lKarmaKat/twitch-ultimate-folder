<style>
    div {
        display: flex;
        flex-direction: row;
        justify-content: center;
        align-items: center;
        width: 100%;
        height: 100%;
        transition: 300ms ease all;
    }
    svg {
        width: 100%;
        height: 100%;
    }
    div.icon-container {
        transform: rotate(calc(var(--icon-open, 1) * 45deg));
    }
</style>

<div class="icon-container">
<svg class="cross" xmlns="http://www.w3.org/2000/svg" version="1.1" viewBox="0 0 16 16" width="16" height="16" stroke-linecap="round" stroke-linejoin="round" stroke-width="1.5">
<path d="M8 3.4v9.2M3.4 8h9.2"/>
</svg>
</div>
