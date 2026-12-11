<script lang="ts">
  import { GlassCheckbox } from '../../../lib/index'

  let remember = $state(true)
</script>

<div class="demo">
  <GlassCheckbox bind:checked={remember} label="Remember this device" />
  <GlassCheckbox checked={false} label="Circle" shape="circle" />
</div>

<style>
  .demo {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }
</style>
