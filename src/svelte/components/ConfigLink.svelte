<script>
    let { label, onclick } = $props();
</script>

<button type="button" class="config-link" {onclick}>
    {label}
</button>

<style>
    .config-link {
        padding: 0.35em 0.2em;
        border: none;
        background: none;
        font: inherit;
        font-size: 1em;
        font-weight: 600;
        color: #9147ff;
        cursor: pointer;
        text-decoration: underline;
        text-underline-offset: 0.2em;
        text-decoration-thickness: 1px;
        border-radius: 0.2em;
        transition: color 0.12s ease;
    }

    .config-link:hover {
        color: #a970ff;
        text-decoration-thickness: 2px;
    }

    .config-link:focus-visible {
        outline: 2px solid #9147ff;
        outline-offset: 0.15em;
    }

    @media (prefers-reduced-motion: reduce) {
        .config-link {
            transition: none;
        }
    }
</style>
