<script lang="ts">
  import { onMount } from 'svelte'
  import { GlassSlideToConfirm } from '../../../lib/index'
  import Icon from '../Icon.svelte'

  const clock = () => new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' })
  let time = $state('')

  onMount(() => {
    time = clock()
    const id = setInterval(() => (time = clock()), 1000)
    return () => clearInterval(id)
  })
</script>

<div class="demo">
  <div class="clock">
    <p class="eyebrow"><Icon name="alarm" size={18} /> <span><span class="thin">Time to</span> <span class="display">wake up</span></span></p>
    <p class="time" class:invisible={!time}>{time || '00:00'}</p>
  </div>
  <div class="controls">
    <button type="button" class="snooze press">Snooze</button>
    <GlassSlideToConfirm
      size="xl"
      fill={false}
      mirror
      successLabel="Stopped"
      resetAfter={2600}
      onConfirm={() => {}}
      icon={squareIcon}
    >
      Slide to stop
    </GlassSlideToConfirm>
  </div>
</div>

{#snippet squareIcon()}
  <span class="square"></span>
{/snippet}

<style>
  .demo {
    display: flex;
    width: 100%;
    max-width: 36rem;
    flex-wrap: wrap;
    align-items: center;
    justify-content: center;
    gap: 2rem;
    container-type: inline-size;
  }

  .clock {
    display: flex;
    flex-direction: column;
    align-items: center;
    text-align: center;
  }

  @container (min-width: 30rem) {
    .demo {
      flex-wrap: nowrap;
      justify-content: space-between;
    }

    .clock {
      align-items: flex-start;
      text-align: left;
    }
  }

  .eyebrow {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin: 0;
    font-size: 1.0625rem;
    color: var(--muted-foreground);
  }

  .thin {
    font-weight: 300;
  }

  .display {
    font-family: var(--font-display);
    color: var(--foreground);
  }

  .time {
    margin: 0.25rem 0 0;
    font-size: clamp(3.25rem, 10vw, 4.5rem);
    font-weight: 600;
    line-height: 1;
    letter-spacing: -0.04em;
    font-variant-numeric: tabular-nums;
    color: var(--foreground);
  }

  .invisible {
    visibility: hidden;
  }

  .controls {
    display: flex;
    width: 100%;
    max-width: 18rem;
    flex-direction: column;
    gap: 0.75rem;
  }

  @container (max-width: 30rem) {
    .controls {
      max-width: 100%;
    }

    .snooze {
      height: 3.5rem;
      font-size: 1.0625rem;
    }
  }

  .snooze {
    height: 5rem;
    border: 0;
    border-radius: 9999px;
    background: #f97316;
    font-size: 1.25rem;
    font-weight: 600;
    color: #fff;
    cursor: pointer;
  }

  .snooze:active {
    scale: 0.97;
  }

  .square {
    display: block;
    width: 1.75rem;
    height: 1.75rem;
    border-radius: 6px;
    background: currentColor;
  }
</style>
