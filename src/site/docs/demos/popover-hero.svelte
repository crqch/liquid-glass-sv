<script lang="ts">
  import { GlassButton, GlassPopover } from '../../../lib/index'
  import Icon from '../Icon.svelte'

  let picked = $state('Nothing picked yet')
</script>

<div class="demo">
  <div aria-hidden="true" class="grid"></div>
  <GlassPopover triggerLabel="Snooze" title="Snooze until" description="The alarm waits for you." opening="morph">
    {#snippet children({ close })}
      <div class="options">
        <GlassButton
          size="sm"
          icon={alarmIcon}
          iconPosition="start"
          onclick={() => {
            picked = 'In an hour'
            close()
          }}
        >
          In an hour
        </GlassButton>
        <GlassButton
          size="sm"
          icon={moonIcon}
          iconPosition="start"
          onclick={() => {
            picked = 'Tonight at 8'
            close()
          }}
        >
          Tonight at 8
        </GlassButton>
        <GlassButton
          size="sm"
          icon={sunriseIcon}
          iconPosition="start"
          onclick={() => {
            picked = 'Tomorrow morning'
            close()
          }}
        >
          Tomorrow morning
        </GlassButton>
      </div>
    {/snippet}
  </GlassPopover>
  <p class="status">{picked}</p>
</div>

{#snippet alarmIcon()}<Icon name="alarm" size={14} />{/snippet}
{#snippet moonIcon()}<Icon name="moon" size={14} />{/snippet}
{#snippet sunriseIcon()}<Icon name="sunrise" size={14} />{/snippet}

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
    gap: 0.5rem;
    margin-top: 0.75rem;
  }

  .status {
    margin: 0;
    font-family: var(--font-mono);
    font-size: var(--text-caption);
    color: var(--muted-foreground);
  }
</style>
