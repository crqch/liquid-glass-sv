<script lang="ts">
  import { GlassAccordion, type GlassAccordionItem } from '../../../lib/index'

  const items: GlassAccordionItem[] = [
    { value: 'shahada', title: 'Shahada', content: 'The testimony that there is no god but Allah, and that Muhammad is His messenger.' },
    { value: 'salah', title: 'Salah', content: 'Five prayers a day, at dawn, noon, afternoon, sunset and night, facing the Kaaba.' },
    { value: 'zakat', title: 'Zakat', content: 'One fortieth of the savings held for a year, given to those in need.' },
    { value: 'sawm', title: 'Sawm', content: 'The fast of Ramadan: no food or drink from dawn until sunset, for a month.' },
    { value: 'hajj', title: 'Hajj', content: 'The pilgrimage to Mecca, once in a lifetime for those who are able to make it.' },
  ]

  let open = $state<string | string[] | null>('shahada')
</script>

<div class="demo">
  <GlassAccordion {items} bind:value={open} collapsible />
</div>

<style>
  .demo {
    display: flex;
    width: min(30rem, 100%);
    min-height: 22rem;
    align-items: center;
    justify-content: center;
  }
</style>
