<script lang="ts">
  import { GlassMenu, type GlassMenuItem } from '../../../lib/index'

  let log = $state('Pick an action')
  const items: GlassMenuItem[] = [
    { id: 'duplicate', label: 'Duplicate layer', shortcut: '⌘D', onSelect: () => (log = 'Duplicated') },
    { id: 'copy', label: 'Copy optics', shortcut: '⌘C', onSelect: () => (log = 'Copied optics') },
    { separator: true },
    { id: 'delete', label: 'Delete', destructive: true, onSelect: () => (log = 'Deleted') },
  ]
</script>

<div class="demo">
  <div aria-hidden="true" class="grid"></div>
  <GlassMenu triggerLabel="Actions" {items} opening="grow" />
  <p class="status">{log}</p>
</div>

<style>
  .demo {
    position: relative;
    isolation: isolate;
    display: flex;
    min-height: 14rem;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 2.5rem;
  }

  .grid {
    position: absolute;
    top: 50%;
    left: 50%;
    z-index: -1;
    width: 32rem;
    height: 17rem;
    max-width: 90cqw;
    translate: -50% -50%;
    background-image:
      linear-gradient(to right, color-mix(in srgb, var(--foreground) 10%, transparent) 1px, transparent 1px),
      linear-gradient(to bottom, color-mix(in srgb, var(--foreground) 10%, transparent) 1px, transparent 1px);
    background-size: 2.5rem 2.5rem;
    -webkit-mask-image: radial-gradient(ellipse at center, #000 0%, #000 30%, transparent 72%);
    mask-image: radial-gradient(ellipse at center, #000 0%, #000 30%, transparent 72%);
  }

  .status {
    margin: 0;
    font-family: var(--font-mono);
    font-size: var(--text-caption);
    color: var(--muted-foreground);
  }
</style>
