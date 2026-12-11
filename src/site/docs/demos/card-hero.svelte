<script lang="ts">
  import { GlassCard } from '../../../lib/index'
  import Icon from '../Icon.svelte'

  const colours = ['#0a84ff', '#ff6b3d', '#30d158', '#ff375f', '#ffd60a', '#bf5af2']
  const today = new Date()
  const events = [
    { title: 'Design review', note: '10:00 · Studio', colour: '#0a84ff' },
    { title: 'Team standup', note: '14:30 · Room 4', colour: '#ff6b3d' },
  ]

  const pills = (shift: number) => [...colours, ...colours].map((_, i) => colours[(i + shift) % colours.length])
</script>

<div class="demo">
  <div aria-hidden="true" class="rows">
    <div class="row" style="--glass-marquee-duration: 40s">
      {#each [0, 1] as half}
        <div class="half">
          {#each pills(0) as colour}<span class="pill" style="background: {colour}"></span>{/each}
        </div>
      {/each}
    </div>
    <div class="row reverse" style="--glass-marquee-duration: 48s">
      {#each [0, 1] as half}
        <div class="half">
          {#each pills(3) as colour}<span class="pill" style="background: {colour}"></span>{/each}
        </div>
      {/each}
    </div>
  </div>

  <GlassCard live class="weather">
    <div>
      <p class="city">Istanbul <Icon name="navigation" size={10} class="nav-icon" /></p>
      <p class="temp">16°</p>
    </div>
    <div class="weather-foot">
      <Icon name="cloud" size={17} />
      <p>Cloudy</p>
      <p class="dim">H:19° L:15°</p>
    </div>
  </GlassCard>

  <GlassCard live class="agenda">
    <div class="agenda-head">
      <p class="day">{today.toLocaleDateString(undefined, { weekday: 'long' })}</p>
      <p class="date">{today.getDate()}</p>
    </div>
    <ul>
      {#each events as event}
        <li>
          <span class="bar" style="background: {event.colour}"></span>
          <span>
            <span class="event-title">{event.title}</span>
            <span class="event-note">{event.note}</span>
          </span>
        </li>
      {/each}
    </ul>
  </GlassCard>
</div>

<style>
  .demo {
    position: relative;
    display: flex;
    width: 100%;
    align-items: center;
    justify-content: center;
    gap: 1.25rem;
    padding: 3rem 0;
    container-type: inline-size;
  }

  .rows {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    justify-content: center;
    gap: 0.75rem;
    overflow: hidden;
    -webkit-mask-image: linear-gradient(to right, transparent, #000 10%, #000 90%, transparent);
    mask-image: linear-gradient(to right, transparent, #000 10%, #000 90%, transparent);
  }

  .row {
    display: flex;
    width: max-content;
  }

  .row.reverse {
    animation-direction: reverse;
  }

  .half {
    display: flex;
    gap: 0.75rem;
    padding-right: 0.75rem;
  }

  .pill {
    width: 6rem;
    height: 3rem;
    flex-shrink: 0;
    border-radius: 9999px;
  }

  :global(.weather) {
    display: flex;
    width: 11rem;
    height: 11rem;
    flex-direction: column;
    justify-content: space-between;
    padding: 1rem;
    color: var(--foreground);
  }

  :global(.agenda) {
    display: none;
    width: 16rem;
    height: 11rem;
    flex-direction: column;
    justify-content: space-between;
    padding: 1.25rem;
    color: var(--foreground);
  }

  @container (min-width: 30rem) {
    :global(.agenda) {
      display: flex;
    }
  }

  .city {
    display: flex;
    align-items: center;
    gap: 0.25rem;
    margin: 0;
    font-size: 0.8125rem;
    font-weight: 600;
  }

  :global(.nav-icon) {
    transform: rotate(45deg);
  }

  .temp {
    margin: 0.125rem 0 0;
    font-size: 2.75rem;
    font-weight: 300;
    line-height: 1;
    letter-spacing: -0.04em;
  }

  .weather-foot {
    font-size: 0.75rem;
    font-weight: 600;
    line-height: 1.3;
  }

  .weather-foot p {
    margin: 0;
  }

  .dim {
    opacity: 0.6;
  }

  .agenda-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
  }

  .day {
    margin: 0;
    font-size: 0.875rem;
    font-weight: 600;
  }

  .date {
    margin: 0;
    font-size: 2.125rem;
    font-weight: 600;
    line-height: 1;
    letter-spacing: -0.05em;
    font-variant-numeric: tabular-nums;
  }

  :global(.agenda) ul {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
    margin: 0;
    padding: 0;
    list-style: none;
  }

  :global(.agenda) li {
    display: flex;
    align-items: stretch;
    gap: 0.625rem;
  }

  .bar {
    width: 0.25rem;
    flex-shrink: 0;
    border-radius: 9999px;
  }

  .event-title,
  .event-note {
    display: block;
  }

  .event-title {
    font-size: 0.8125rem;
    font-weight: 600;
    line-height: 1.2;
  }

  .event-note {
    font-size: 0.6875rem;
    font-weight: 500;
    opacity: 0.6;
  }
</style>
