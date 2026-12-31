<script>
  import { _, json } from 'svelte-i18n';

  let { active = $bindable(), onopen } = $props();

  const LAYOUTS = ['stack', 'split', 'flyout', 'tabs', 'grid', 'dock'];
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

  let src = $derived(`/assets/webm/tldr/${active}.webm`);
  let steps = $derived($json(`help.tldr.steps.${active}`) ?? []);
</script>

<div class="tldr-tabs" role="tablist" aria-label={$_('help.tldr.title')}>
  {#each LAYOUTS as layout}
    <button
      type="button"
      role="tab"
      id="tldr-tab-{layout}"
      aria-selected={active === layout}
      aria-controls="tldr-tabpanel"
      onclick={() => active = layout}
    >{$_(`help.tldr.tabs.${layout}`)}</button>
  {/each}
</div>

<div id="tldr-tabpanel" role="tabpanel" aria-labelledby="tldr-tab-{active}">
  <button class="tldr-video" type="button" onclick={() => onopen($_(`listLayout.${active}`), src)}>
    {#key src}
      <video {src} autoplay={!reducedMotion} controls={reducedMotion} loop muted playsinline></video>
    {/key}
  </button>
  <ol>
    {#each steps as step}
      <li>{step}</li>
    {/each}
  </ol>
</div>

<style>
  .tldr-tabs {
    display: flex;
    flex-wrap: wrap;
    gap: 0.4em;
    margin-bottom: 1em;
  }
  .tldr-tabs button {
    padding: 0.45em 0.9em;
    border: 1px solid var(--help-border);
    border-radius: 2em;
    background: none;
    color: var(--help-fg);
    font: inherit;
    font-size: 0.85em;
    cursor: pointer;
  }
  .tldr-tabs button:hover {
    background-color: var(--help-hover);
  }
  .tldr-tabs button[aria-selected="true"] {
    border-color: var(--help-accent);
    background-color: var(--help-hover);
    color: var(--help-accent);
    font-weight: 600;
  }
  .tldr-video {
    display: block;
    width: 100%;
    padding: 0;
    border: 1px solid var(--help-border);
    border-radius: 0.5em;
    background-color: var(--help-sidebar-bg);
    overflow: hidden;
    cursor: zoom-in;
  }
  .tldr-video video {
    display: block;
    width: 100%;
    height: auto;
    aspect-ratio: 14 / 9;
  }
  .tldr-tabs button:focus-visible,
  .tldr-video:focus-visible {
    outline: 2px solid var(--help-accent);
    outline-offset: 2px;
  }
  ol {
    margin: 1em 0 0;
    padding-left: 1.4em;
    line-height: 1.6;
  }
  li {
    margin-bottom: 0.4em;
  }
</style>
