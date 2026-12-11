<script lang="ts">
  import { GlassButton } from '../../../lib/index'
  import Icon from '../Icon.svelte'
</script>

<div class="demo">
  <div aria-hidden="true" class="grid"></div>
  <GlassButton size="xl" tint={0} icon={playIcon} iconPosition="start">Play</GlassButton>
</div>

{#snippet playIcon()}
  <Icon name="play" size={20} />
{/snippet}

<style>
  .demo {
    position: relative;
    isolation: isolate;
    display: flex;
    width: 100%;
    min-height: 14rem;
    align-items: center;
    justify-content: center;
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
</style>
