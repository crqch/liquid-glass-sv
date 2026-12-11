<script lang="ts">
  import { GlassBadge } from '../../../lib/index'

  const month = new Intl.DateTimeFormat('en-US', { month: 'long' }).format(new Date())
</script>

<div class="demo">
  <div class="card">
    <p class="month">{month}</p>
    <p class="copy">Sliders, switches and checkboxes, now in liquid glass.</p>
    <GlassBadge style="position: absolute; top: -0.65rem; right: -0.65rem; background: #ea580c; color: #fff">New</GlassBadge>
  </div>
</div>

<style>
  .demo {
    display: flex;
    width: 100%;
    align-items: center;
    justify-content: center;
  }

  .card {
    position: relative;
    width: min(20rem, 100%);
    border-radius: 28px;
    border: 1px solid color-mix(in srgb, var(--foreground) 15%, transparent);
    padding: 1.5rem;
    background: var(--stage);
  }

  .month {
    margin: 0;
    font-family: var(--font-display);
    font-size: 1.5rem;
    color: var(--foreground);
  }

  .copy {
    margin: 0.5rem 0 0;
    font-size: var(--text-body-sm);
    line-height: 1.6;
    color: var(--muted-foreground);
  }
</style>
