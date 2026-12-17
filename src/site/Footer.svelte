<script lang="ts">
  let {
    components,
    onNavigate,
  }: {
    components: readonly { slug: string; name: string }[]
    onNavigate: (to: string) => void
  } = $props()

  const LOGO_MARK = [
    'M202.593 223.504C203.895 225.187 204.922 226.595 204.209 228.878C202.867 233.202 196.717 238.741 193.792 242.397C189.069 248.306 182.233 258.1 176.11 262.193C167.348 268.05 154.964 265.187 148.572 257.261C146.528 254.732 145.486 251.756 144.343 248.806C127.235 254.037 114.101 247.323 110.892 229.215C92.2688 232.982 80.0912 223.665 78.9807 204.768C74.4496 205.912 69.7061 207.296 65.2636 208.769C67.9357 212.089 71.1235 215.1 73.7131 218.545C82.345 230.028 87.6861 244.108 89.5855 258.284C90.2584 263.34 91.0083 276.565 88.9753 281.013C88.1052 282.909 86.0215 284.082 83.9418 283.726C82.1192 283.412 80.4061 282.028 79.9171 280.212C79.1387 277.32 80.3508 271.632 80.4922 268.44C80.7905 261.581 79.6404 254.089 77.5521 247.56C74.0501 236.627 68.5471 226.924 60.9848 218.286C57.3911 214.182 50.6327 211.019 50.187 205.33C50.7875 204.208 51.0149 203.061 52.1957 202.319C54.9949 200.551 59.2379 200.494 62.3761 199.471C81.8535 193.132 104.453 188.849 113.081 167.286C115.474 161.307 116.191 154.461 113.518 148.514C108.497 149.329 103.55 150.956 98.6052 152.305C89.8348 154.698 81.0435 157.096 72.2537 159.399C63.3544 161.728 54.4483 164.081 45.5616 166.474C40.7496 167.769 35.671 168.788 31.0482 170.653C25.5672 172.866 20.538 176.226 16.1974 180.219C2.1089 193.18 1.87439 209.106 0.934965 226.744C0.288059 238.831 -0.5686 250.835 0.522132 262.936C2.89553 289.312 17.259 314.765 39.195 329.825C80.4568 358.148 135.082 350.52 166.141 311.051C185.749 286.13 199.408 257.547 211.241 228.325C214.103 221.263 218.174 213.546 218.53 205.809C218.838 199.118 216.066 192.076 210.745 187.91C205.175 183.551 197.139 183.114 191.145 186.922C189.443 188.001 187.914 189.543 186.695 191.14C182.409 196.745 154.453 238.126 153.758 241.902C152.883 246.686 154.851 251.424 159.083 253.948C162.91 256.229 167.827 256.005 171.574 253.642C175.379 251.246 188.811 233.421 192.683 228.732C194.017 227.118 195.502 224.368 197.386 223.382C199.374 222.351 200.654 222.842 202.593 223.504Z',
    'M45.9546 156.265C51.2772 154.957 94.4794 143.751 95.8833 142.609C97.516 141.272 108.817 119.766 110.789 116.184C122.569 94.8136 134.738 73.6466 146.518 52.2762C151.515 43.2189 157.086 34.3868 161.757 25.1626C162.684 23.3311 163.2 21.3961 163.406 19.3567C164.218 11.3188 159.036 3.55412 151.466 0.945143C145.323 -1.17668 137.98 0.326579 133.324 4.92651C128.633 9.55849 124.393 19.1674 120.989 25.0792C112.552 39.7319 103.969 54.3076 95.7315 69.0677C84.6444 88.9289 72.9793 108.485 61.7411 128.267C56.5419 137.419 49.8861 146.637 45.9546 156.265Z',
    'M140.496 239.86C141.918 239.003 143.312 238.239 144.402 236.941C148.369 232.209 151.543 226.524 154.958 221.382C161.087 212.149 167.342 203.004 173.433 193.745C178.009 186.79 187.061 176.266 189.588 168.807C194.007 155.763 182.83 144.568 169.804 146.654C166.317 147.677 163.111 149.246 160.782 152.148C158.599 154.876 157.111 158.395 155.462 161.462C151.921 168.045 148.209 174.536 144.669 181.123C139.278 191.154 133.705 201.126 128.095 211.041C125.668 215.322 121.812 220.382 120.921 225.273C119.965 230.517 122.316 236.264 126.886 239.082C131.263 241.778 135.857 241.681 140.496 239.86Z',
    'M109.132 139.489C111.321 139.056 113.568 138.308 115.852 138.775C126.611 140.981 125.816 158.509 123.588 166.468C122.116 171.721 119.608 176.597 116.378 180.978C109.282 190.619 99.7088 195.64 89.5894 201.354C87.178 209.724 91.4348 219.561 101.104 220.505C105.536 220.938 110.111 219.823 113.345 216.598C116.572 213.383 118.433 208.53 120.614 204.579C124.744 197.099 128.942 189.656 133.009 182.14C137.242 174.316 141.631 166.566 145.928 158.778C152.986 145.994 161.622 134.04 149.819 120.868C145.775 116.354 138.998 114 133.011 114.549C123.615 115.416 118.914 121.619 114.517 129.255C112.596 132.592 110.569 136.015 109.132 139.489Z',
  ]
</script>

<footer class="site-footer frame-section">
  <div class="site-column footer-grid">
    <i aria-hidden="true" class="rivet rivet-tl"></i>
    <i aria-hidden="true" class="rivet rivet-tr"></i>

    <div class="footer-brand">
      <button type="button" class="footer-logo press" onclick={() => onNavigate('/')} aria-label="Liquid Glass UI">
        <svg viewBox="0 0 219 347" fill="currentColor" aria-hidden="true" class="footer-mark">
          {#each LOGO_MARK as d}
            <path {d} fill-rule="evenodd" clip-rule="evenodd" />
          {/each}
        </svg>
        <span class="footer-title">Liquid Glass</span>
      </button>
      <p class="footer-sub">Svelte components drawn in WebGL2.</p>
      <span class="ver-pill">
        <span aria-hidden="true" class="ver-dot"></span>
        <span class="ver-mono">v0.2.0-alpha.0</span>
        <span aria-hidden="true" class="ver-sep">·</span>
        <span>Svelte 5</span>
      </span>
    </div>

    <div class="footer-col">
      <p class="footer-head">Start</p>
      <button type="button" class="footer-link" onclick={() => onNavigate('/')}>Home</button>
      <button type="button" class="footer-link" onclick={() => onNavigate('/docs')}>Documentation</button>
      <button type="button" class="footer-link" onclick={() => onNavigate('/docs/installation')}>Installation</button>
      <button type="button" class="footer-link" onclick={() => onNavigate('/docs/ai')}>For AI agents</button>
    </div>

    <div class="footer-col footer-col-wide">
      <p class="footer-head">Components</p>
      <div class="footer-comp-grid">
        {#each components as comp}
          <button
            type="button"
            class="footer-link"
            onclick={() => onNavigate(`/docs/${comp.slug}`)}
          >
            {comp.name}
          </button>
        {/each}
      </div>
    </div>

    <div class="footer-col">
      <p class="footer-head">Resources</p>
      <a href="/llms.txt" class="footer-link">llms.txt</a>
      <a href="https://github.com/crqch/liquid-glass-sv/releases" target="_blank" rel="noreferrer" class="footer-link">Changelog</a>
      <a href="https://github.com/crqch/liquid-glass-sv" target="_blank" rel="noreferrer" class="footer-link">GitHub</a>
    </div>
  </div>

  <div class="frame-section">
    <div class="site-column footer-bottom">
      <i aria-hidden="true" class="rivet rivet-tl"></i>
      <i aria-hidden="true" class="rivet rivet-tr"></i>
      <p>MIT licensed. Ported to Svelte by <a href="https://crqch.dev" target="_blank" rel="noreferrer" class="footer-author">Michał Kosior</a></p>
      <p class="footer-stack">Svelte · WebGL2 · Runes</p>
    </div>
  </div>
</footer>

<style>
  .site-footer {
    width: 100%;
  }

  .footer-grid {
    display: grid;
    grid-template-columns: 1fr;
    gap: 2.5rem;
    padding: 3.5rem 1.5rem 2.5rem;
  }

  @media (min-width: 768px) {
    .footer-grid {
      grid-template-columns: 1.25fr 0.65fr 1.8fr 0.65fr;
      padding: 3.5rem 2.5rem 2.5rem;
    }
  }

  .footer-brand {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.9rem;
  }

  .footer-logo {
    display: inline-flex;
    align-items: center;
    gap: 0.65rem;
    border: none;
    background: none;
    padding: 0;
    cursor: pointer;
    color: var(--foreground);
  }

  .footer-mark {
    height: 2.25rem;
    width: auto;
  }

  .footer-title {
    font-family: var(--font-display);
    font-size: 1.25rem;
    letter-spacing: -0.01em;
  }

  .footer-sub {
    margin: 0;
    max-width: 28ch;
    font-size: var(--text-ui);
    line-height: 1.6;
    color: var(--muted-foreground);
  }

  .ver-pill {
    display: inline-flex;
    align-items: center;
    gap: 0.45rem;
    height: 1.75rem;
    padding: 0 0.75rem 0 0.625rem;
    border-radius: 9999px;
    border: 1px solid var(--border);
    background: var(--muted);
    font-size: var(--text-caption);
    color: var(--foreground);
  }

  .ver-dot {
    width: 6px;
    height: 6px;
    border-radius: 9999px;
    background: var(--kind-new);
  }

  .ver-mono {
    font-family: var(--font-mono);
  }

  .ver-sep {
    color: var(--faint);
  }

  .footer-col {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.5rem;
  }

  .footer-head {
    margin: 0 0 0.35rem;
    font-size: var(--text-caption);
    font-weight: 500;
    color: var(--foreground);
  }

  .footer-comp-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 0.45rem 1.5rem;
    width: 100%;
  }

  @media (min-width: 1024px) {
    .footer-comp-grid {
      grid-template-columns: repeat(3, minmax(0, 1fr));
    }
  }

  .footer-link {
    border: none;
    background: none;
    padding: 0;
    text-align: left;
    text-decoration: none;
    font-size: var(--text-ui);
    color: var(--muted-foreground);
    cursor: pointer;
    transition: color 150ms var(--ease-out);
  }

  .footer-link:hover {
    color: var(--foreground);
  }

  .footer-bottom {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 0.75rem;
    padding: 1.25rem 1.5rem;
    font-size: var(--text-caption);
    color: var(--faint);
  }

  @media (min-width: 640px) {
    .footer-bottom {
      padding: 1.25rem 2.5rem;
    }
  }

  .footer-bottom p {
    margin: 0;
  }

  .footer-author {
    font-weight: 500;
    color: var(--muted-foreground);
    text-decoration: none;
    transition: color 150ms var(--ease-out);
  }

  .footer-author:hover {
    color: var(--foreground);
  }

  .footer-stack {
    font-family: var(--font-mono);
  }
</style>
