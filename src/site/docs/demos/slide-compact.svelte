<script lang="ts">
  import { GlassSlideToConfirm } from '../../../lib/index'

  let status = $state('Drag a track to confirm')
  const wait = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms))
</script>

<div class="demo">
  <GlassSlideToConfirm
    size="sm"
    hint={false}
    resetAfter={1400}
    onConfirm={async () => {
      status = 'Confirming…'
      await wait(800)
      status = 'Confirmed'
    }}
  >
    Slide to confirm
  </GlassSlideToConfirm>
  <GlassSlideToConfirm
    size="sm"
    fill={false}
    mirror
    resetAfter={1200}
    successLabel="Stopped"
    onConfirm={() => wait(900)}
  >
    Mirror, bare track
  </GlassSlideToConfirm>
  <p class="status">{status}</p>
</div>

<style>
  .demo {
    display: flex;
    width: min(24rem, 100%);
    flex-direction: column;
    gap: 0.75rem;
  }

  .status {
    margin: 0;
    text-align: center;
    font-family: var(--font-mono);
    font-size: var(--text-caption);
    color: var(--muted-foreground);
  }
</style>
