<script lang="ts">
  import { GlassCounter, GlassTabs } from '../../../lib/index'

  const distance: Record<string, number> = { day: 8.4, week: 52.1, month: 214, year: 2480 }
  let range = $state('week')

  const options = [
    { value: 'day', label: 'Day' },
    { value: 'week', label: 'Week' },
    { value: 'month', label: 'Month' },
    { value: 'year', label: 'Year' },
  ]
</script>

<div class="demo">
  <div class="figure">
    <p class="value">
      <GlassCounter value={distance[range]} locales="en-US" />
      <span class="unit">km</span>
    </p>
    <p class="caption">Distance this {range}</p>
  </div>
  <GlassTabs aria-label="Range" size="lg" bind:value={range} {options} />
</div>

<style>
  .demo {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 2rem;
  }

  .figure {
    text-align: center;
  }

  .value {
    margin: 0;
    font-size: clamp(2.75rem, 8vw, 3.75rem);
    font-weight: 600;
    line-height: 1;
    letter-spacing: -0.04em;
    font-variant-numeric: tabular-nums;
    color: var(--foreground);
  }

  .unit {
    margin-left: 0.35rem;
    font-size: 1.5rem;
    font-weight: 500;
    letter-spacing: -0.02em;
    color: var(--muted-foreground);
  }

  .caption {
    margin: 0.5rem 0 0;
    font-size: var(--text-body-sm);
    color: var(--muted-foreground);
  }
</style>
