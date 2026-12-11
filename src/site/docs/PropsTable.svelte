<script lang="ts">
  import Inline from './Inline.svelte'
  import type { PropRow } from './content'

  let { rows }: { rows: PropRow[] } = $props()
</script>

<div class="props-wrap">
  <table>
    <thead>
      <tr>
        <th class="col-name">Prop</th>
        <th class="col-type">Type</th>
        <th>Default</th>
      </tr>
    </thead>
    <tbody>
      {#each rows as row}
        <tr>
          <td>
            <code class="prop-name">{row.name}</code>
            <p class="prop-desc"><Inline text={row.description} /></p>
          </td>
          <td><code class="prop-type">{row.type}</code></td>
          <td><code class="prop-default">{row.default ?? '—'}</code></td>
        </tr>
      {/each}
    </tbody>
  </table>
</div>

<style>
  .props-wrap {
    overflow-x: auto;
    border-radius: 12px;
    border: 1px solid var(--border);
  }

  table {
    width: 100%;
    min-width: 34rem;
    border-collapse: collapse;
    text-align: left;
    font-size: var(--text-body-sm);
  }

  thead {
    background: var(--muted);
  }

  th {
    padding: 0.6rem 0.9rem;
    font-size: var(--text-caption);
    font-weight: 500;
    color: var(--muted-foreground);
    white-space: nowrap;
  }

  .col-name {
    width: 38%;
  }

  .col-type {
    width: 30%;
  }

  tbody tr + tr {
    border-top: 1px solid var(--border);
  }

  td {
    padding: 0.75rem 0.9rem;
    vertical-align: top;
    color: var(--muted-foreground);
  }

  .prop-name {
    font-family: var(--font-mono);
    font-size: var(--text-ui);
    font-weight: 500;
    color: var(--foreground);
  }

  .prop-desc {
    margin: 0.3rem 0 0;
    line-height: 1.5;
  }

  .prop-type,
  .prop-default {
    font-family: var(--font-mono);
    font-size: var(--text-caption);
    overflow-wrap: anywhere;
  }

  .prop-type {
    color: var(--tok-tag);
  }

  .prop-default {
    color: var(--muted-foreground);
  }
</style>
