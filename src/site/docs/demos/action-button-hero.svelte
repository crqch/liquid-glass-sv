<script lang="ts">
  import { GlassActionButton } from '../../../lib/index'
  import Icon from '../Icon.svelte'

  const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
  const BLUE = ['#0b3fb8', '#0a6cff', '#5aa9ff', '#d6e9ff']

  let run = $state(0)
</script>

<div class="demo">
  <GlassActionButton
    resetKey={run}
    size="lg"
    material="tinted"
    style="background: #0a6cff; color: #fff"
    pendingLabel="Deploying"
    successLabel="Deployed"
    onAction={() => wait(1400)}
    sweep={{ from: 'center', colors: BLUE }}
  >
    Deploy to production
  </GlassActionButton>
  <button type="button" class="start-over" onclick={() => run++}>
    <Icon name="rotate-ccw" size={14} />
    Start over
  </button>
</div>

<style>
  .demo {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1.5rem;
  }

  .start-over {
    display: inline-flex;
    align-items: center;
    gap: 0.4rem;
    border: 0;
    background: transparent;
    padding: 0;
    font-size: var(--text-body-sm);
    color: var(--muted-foreground);
    cursor: pointer;
  }

  .start-over:hover {
    color: var(--foreground);
  }
</style>
