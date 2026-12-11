<script lang="ts">
  import { GlassPopover, GlassPopoverClose } from '../../../lib/index'
  import Icon from '../Icon.svelte'

  const times = [
    { label: 'In an hour', icon: alarmIcon },
    { label: 'Tonight at 8', icon: moonIcon },
    { label: 'Tomorrow morning', icon: sunriseIcon },
  ]

  let picked = $state<string | null>(null)
</script>

<div class="demo">
  <div aria-hidden="true" class="grid"></div>
  <GlassPopover
    triggerLabel={picked ?? 'Remind me'}
    triggerIcon={alarmIcon}
    title="Remind me"
    description="We will send one notification, then leave you alone."
    opening="morph"
  >
    {#snippet children()}
      <div class="options">
        {#each times as time (time.label)}
          <GlassPopoverClose onclick={() => (picked = time.label)}>
            {@render time.icon()}
            {time.label}
          </GlassPopoverClose>
        {/each}
      </div>
    {/snippet}
  </GlassPopover>
</div>

{#snippet alarmIcon()}<Icon name="alarm" size={16} />{/snippet}
{#snippet moonIcon()}<Icon name="moon" size={16} />{/snippet}
{#snippet sunriseIcon()}<Icon name="sunrise" size={16} />{/snippet}

<style>
  .demo {
    position: relative;
    isolation: isolate;
    display: flex;
    min-height: 16rem;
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

  .options {
    display: flex;
    flex-direction: column;
    align-items: stretch;
    gap: 0.375rem;
  }

  .options :global(.lg-popover-close) {
    justify-content: flex-start;
    padding: 0 1rem;
  }
</style>
