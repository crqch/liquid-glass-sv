<script lang="ts">
  import { GlassButton, glassToast } from '../../../lib/index'
  import Icon from '../Icon.svelte'

  const NEWS = [
    { title: 'Event created', description: 'Friday, June 12 at 10:00', action: 'Undo' },
    { title: 'Message sent', description: 'To the whole design team', action: 'Undo' },
    { title: 'Hollis joined the board', description: 'They can edit the launch plan', action: 'Open' },
    { title: 'Invoice sent', description: 'Inès Moreau · $240.00', action: 'View' },
  ]
  let count = 0

  function notify() {
    const news = NEWS[count++ % NEWS.length]
    glassToast(news.title, { description: news.description, action: { label: news.action } })
  }
</script>

<div class="demo">
  <div aria-hidden="true" class="grid"></div>
  <GlassButton size="lg" icon={bellIcon} iconPosition="start" onclick={notify}>Notify</GlassButton>
</div>

{#snippet bellIcon()}<Icon name="notification" size={16} />{/snippet}

<style>
  .demo {
    position: relative;
    isolation: isolate;
    display: flex;
    min-height: 12rem;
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
