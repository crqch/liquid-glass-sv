<script lang="ts">
  import { GlassTabs } from '../../../lib/index'
  import Icon from '../Icon.svelte'

  let side = $state('overview')
  const sideOptions = [
    { value: 'overview', label: 'Overview' },
    { value: 'tokens', label: 'Tokens' },
    { value: 'events', label: 'Events' },
    { value: 'legacy', label: 'Legacy', disabled: true },
  ]

  let axis = $state('day')
  const axisOptions = [
    { value: 'day', label: 'Day' },
    { value: 'week', label: 'Week' },
    { value: 'month', label: 'Month' },
  ]
</script>

<div class="demo">
  <div class="panel">
    <p class="label">Vertical</p>
    <GlassTabs aria-label="Section" orientation="vertical" bind:value={side} options={sideOptions} />
  </div>
  <div class="panel">
    <p class="label">With an icon</p>
    <GlassTabs
      aria-label="Range"
      bind:value={axis}
      options={[
        { value: 'day', label: 'Day' },
        { value: 'week', label: 'Week' },
        { value: 'month', label: 'Month' },
      ]}
    />
    <p class="hint"><Icon name="chevron-right" size={12} /> A disabled option can never become the lens.</p>
  </div>
</div>

<style>
  .demo {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    justify-content: center;
    gap: 2rem;
  }

  .panel {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.75rem;
  }

  .label {
    margin: 0;
    font-family: var(--font-mono);
    font-size: var(--text-caption);
    color: var(--muted-foreground);
  }

  .hint {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    margin: 0;
    font-size: var(--text-caption);
    color: var(--muted-foreground);
  }
</style>
