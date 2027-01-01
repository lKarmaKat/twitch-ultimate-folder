<script lang="ts">
  const PATHS = {
    plus: 'M12 5v14M5 12h14',
    separator: 'M3 12h18M8 6h8M8 18h8',
    trash: 'M4 7h16M9 7V4h6v3M18 7l-1 13H7L6 7',
    settings: 'M4 7h10M18 7h2M4 17h4M12 17h8M16 4v6M10 14v6'
  };

  let { name }: { name: keyof typeof PATHS } = $props();
</script>

<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
  <path d={PATHS[name]} />
</svg>

<style>
  svg {
    width: 16px;
    height: 16px;
    flex-shrink: 0;
  }
</style>
