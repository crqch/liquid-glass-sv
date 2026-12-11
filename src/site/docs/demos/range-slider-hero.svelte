<script lang="ts">
  import { GlassRangeSlider } from '../../../lib/index'

  let brightness = $state(40)
</script>

<div class="demo">
  <GlassRangeSlider
    bind:value={brightness}
    label="Brightness"
    size="lg"
    startIcon="moon"
    endIcon="sun"
    showValue
  />
</div>

<style>
  .demo {
    width: min(22rem, 100%);
  }
</style>
