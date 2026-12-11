<script lang="ts">
  import {
    GlassButtonGroup,
    GlassButtonGroupItem,
  } from '../../../lib/index'
  import Icon from '../Icon.svelte'

  let last = $state('Message')
</script>

<div class="demo">
  <div aria-hidden="true" class="grid"></div>
  <GlassButtonGroup aria-label="Message">
    <GlassButtonGroup aria-label="Back" style="background: #171717; color: #fff">
      <GlassButtonGroupItem reveal="Back" onclick={() => (last = 'Back')}>
        <Icon name="arrow-left" size={16} />
      </GlassButtonGroupItem>
    </GlassButtonGroup>
    <GlassButtonGroup aria-label="Message actions">
      <GlassButtonGroupItem reveal="Archive" onclick={() => (last = 'Archive')}>
        <Icon name="archive" size={16} />
      </GlassButtonGroupItem>
      <GlassButtonGroupItem reveal="Report" onclick={() => (last = 'Report')}>
        <Icon name="flag" size={16} />
      </GlassButtonGroupItem>
    </GlassButtonGroup>
    <GlassButtonGroup material="clear" aria-label="Snooze">
      <GlassButtonGroupItem reveal="Snooze" onclick={() => (last = 'Snooze')}>
        <Icon name="clock" size={16} />
      </GlassButtonGroupItem>
    </GlassButtonGroup>
    <GlassButtonGroup aria-label="More">
      <GlassButtonGroupItem aria-label="More" onclick={() => (last = 'More')}>
        <Icon name="dots" size={16} />
      </GlassButtonGroupItem>
    </GlassButtonGroup>
  </GlassButtonGroup>
  <p class="status">{last}</p>
</div>

<style>
  .demo {
    position: relative;
    isolation: isolate;
    display: flex;
    min-height: 12rem;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1.75rem;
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
