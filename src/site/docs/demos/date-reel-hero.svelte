<script lang="ts">
  import { GlassButton, GlassDateReel } from '../../../lib/index'

  const pad = (n: number) => String(n).padStart(2, '0')
  const iso = (date: Date) =>
    `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`

  const at = (days: number, hours = 9) => {
    const date = new Date()
    date.setDate(date.getDate() + days)
    date.setHours(hours, 0, 0, 0)
    return iso(date)
  }
  const nextMonday = () => (8 - new Date().getDay()) % 7 || 7

  let value = $state<string | null>(at(1))
  const when = $derived(value ? new Date(value) : null)
</script>

<div class="demo">
  <GlassDateReel bind:value defaultValue={at(1)} minuteStep={5} aria-label="Send at" />
  <div class="buttons">
    <GlassButton
      size="sm"
      material="tinted"
      style="background: #f97316; color: #fff"
      onclick={() => (value = at(0, Math.min(23, new Date().getHours() + 1)))}
    >
      In an hour
    </GlassButton>
    <GlassButton size="sm" onclick={() => (value = at(1))}>Tomorrow, 9:00</GlassButton>
    <GlassButton
      size="sm"
      material="tinted"
      style="background: #7c3aed; color: #fff"
      onclick={() => (value = at(nextMonday()))}
    >
      Monday, 9:00
    </GlassButton>
  </div>
  <p class="when" aria-live="polite">
    {when
      ? when.toLocaleString(undefined, {
          weekday: 'long',
          month: 'long',
          day: 'numeric',
          hour: 'numeric',
          minute: '2-digit',
        })
      : ''}
  </p>
</div>

<style>
  .demo {
    display: flex;
    width: 100%;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 1.25rem;
  }

  .buttons {
    display: flex;
    flex-wrap: wrap;
    justify-content: center;
    gap: 0.5rem;
  }

  .when {
    height: 1.25rem;
    margin: 0;
    text-align: center;
    font-size: var(--text-body-sm);
    color: var(--muted-foreground);
    font-variant-numeric: tabular-nums;
  }
</style>
