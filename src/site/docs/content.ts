/**
 * The documentation content. Plain data, no components: the site renders it, and the live
 * demos are the files in `./demos` (the code shown under a preview IS that file).
 *
 * Adapted from bilalgursen/liquid-glass's docs for the Svelte 5 port: the prose says Svelte,
 * the props are the props this kit exports, and the install commands install the package.
 */

export type PropRow = { name: string; type: string; default?: string; description: string }

export type Block =
  | { type: 'p'; text: string }
  | { type: 'h'; text: string }
  | { type: 'list'; items: string[] }
  | { type: 'note'; text: string }
  | { type: 'demo'; id: string; title?: string }
  | { type: 'code'; code: string; title?: string }
  | { type: 'install' }
  | { type: 'props'; rows: PropRow[] }
  | { type: 'when'; use: string[]; avoid: string[] }
  | { type: 'index' }

export type DocGroup = 'start' | 'components'

export type DocPage = {
  slug: string
  group: DocGroup
  title: string
  /** Components: the export you import (`GlassButton`). */
  name?: string
  description: string
  /** The one verb that names what it does (Press, Merge, Travel, Flow, Drag). */
  verb?: string
  /** One line: the single thing this component does that the others don't. */
  signature?: string
  /** Shown first on the page and used as the card preview. */
  hero?: string
  /** Components with a `tempo` prop: the hero preview offers Default / Quick. */
  tempo?: boolean
  blocks: Block[]
}

export const GROUPS: { id: DocGroup; title: string }[] = [
  { id: 'start', title: 'Get started' },
  { id: 'components', title: 'Components' },
]

export const VERSION = '0.2.0-alpha.0'

const h = (text: string): Block => ({ type: 'h', text })
const p = (text: string): Block => ({ type: 'p', text })

const EVERY_PAGE: DocPage[] = [
  // ── Get started ────────────────────────────────────────────────────────────
  {
    slug: 'introduction',
    group: 'start',
    title: 'Introduction',
    description: 'Glass components for Svelte 5. Install the package, or copy a file, and get exactly what the demo shows.',
    blocks: [
      p(
        'Liquid Glass UI is a set of Svelte 5 components drawn in WebGL2. Each does one thing the others don\'t. The kit is a package: `bun add @crqch/liquid-glass-svelte` installs every component, the engine and the styles.',
      ),
      { type: 'index' },
      h('How it works'),
      {
        type: 'list',
        items: [
          '**One engine.** One WebGL2 context draws every glass surface on the page, in plain TypeScript files with no graphics library; only Range Slider, Switch and Checkbox keep a renderer of their own, a second context in the same plain WebGL2.',
          '**Your DOM.** The glass is a canvas behind your own elements, so any router, any styling and your own markup keep working.',
          '**Free at rest.** The render loop runs only while a spring moves and stops completely when nothing does.',
        ],
      },
      h('Browser support'),
      p(
        'The glass needs WebGL2, which current desktop and mobile browsers have. Without it, or before the first frame, every component keeps its plain CSS look: never a blank box. With reduced motion the springs stand still and the badge text stops.',
      ),
      h('The one rule'),
      p(
        'The look lives in the exact shader constants and spring values. Customise through props and class names, never by editing the engine. Every prop that changes the optics takes a number taken straight from the original React kit.',
      ),
    ],
  },
  {
    slug: 'installation',
    group: 'start',
    title: 'Installation',
    description: 'Add the package, import the stylesheet once, and use every glass control like any Svelte component.',
    blocks: [
      h('Requirements'),
      {
        type: 'list',
        items: [
          'Svelte 5 (runes: `$state`, `$props`, `$effect`).',
          'Vite, SvelteKit or any bundler that can import a `.svelte` package.',
          'A browser with WebGL2 for the glass; without it the CSS fallback stays.',
        ],
      },
      h('With the package'),
      { type: 'install' },
      {
        type: 'note',
        text: 'The current release is the experimental `0.2.0-alpha.0`. The plain install command resolves it from npm\'s `latest` tag, so no dist-tag is needed; pin `@0.2.0-alpha.0` for a fixed build.',
      },
      p(
        'Import the stylesheet once in your root layout or entry file. It carries the engine contracts, the CSS fallbacks and the keyframes the components use.',
      ),
      {
        type: 'code',
        title: 'main.ts',
        code: `import '@crqch/liquid-glass-svelte/glass.css'
import { mount } from 'svelte'
import App from './App.svelte'

mount(App, { target: document.getElementById('app')! })`,
      },
      h('Quick example'),
      {
        type: 'code',
        title: 'toolbar.svelte',
        code: `<script lang="ts">
  import { GlassButton, GlassTabs } from '@crqch/liquid-glass-svelte'
  let view = $state('week')
</script>

<GlassTabs
  aria-label="View"
  bind:value={view}
  options={[
    { value: 'week', label: 'Week' },
    { value: 'month', label: 'Month' },
  ]}
/>
<GlassButton material="tinted" style="background: #0ea5e9; color: #fff">
  Save
</GlassButton>`,
      },
      h('By hand'),
      p(
        'The whole kit is in `src/lib/glass/` in the repository. Copy that folder into your project and import the components from your own path. Keep the files byte-for-byte: the look lives in the engine\'s constants.',
      ),
      h('Dark mode'),
      p(
        'The glass reads its colours from your CSS: the nearest opaque background and the element\'s own colours. Set `data-theme="dark"` on the document to use the kit\'s dark fallbacks, or let `prefers-color-scheme` decide. Clear glass picks its text colour from the tone it ends up on, so labels stay readable on light and dark backdrops alike.',
      ),
      h('Server-side rendering'),
      p(
        'The engine only initialises in `$effect`, which does not run on the server, so importing and rendering the components in SvelteKit is safe. The CSS fallback is what the first paint shows.',
      ),
    ],
  },
  {
    slug: 'layout',
    group: 'start',
    title: 'Building a screen',
    description: 'The rules for a whole screen of glass: where it goes, one height per row, icons, gaps, and a list to check before you finish.',
    blocks: [
      p(
        'Each component page shows one glass on its own. A real screen holds many at once, and the layout is yours: panels, grid and spacing are your own plain markup. The heights and the 8 px between glass buttons are the kit\'s and always hold.',
      ),
      h('Glass on the controls, plain panels'),
      p(
        'Buttons, a toolbar, tabs, a slider and a menu are glass. The panels that hold them (a sidebar, an inspector, a timeline) are plain elements with your own background and border. `GlassCard` is a small card of content over colour or motion, never a layout box. Keep `GlassActionButton` to one per screen, for the action the screen exists for.',
      ),
      h('Give clear glass something to bend'),
      p(
        'Clear glass shows what is behind it: colour, an image, text, shapes. Over a flat, empty panel it reads as a grey pill; there, use `material="tinted"` with a background colour. The backdrop is painted from your DOM: background colours, linear and radial gradients, images, text and inline SVG. The glass does not see shadows, `::before`/`::after`, conic gradients, rotation or CSS filters.',
      ),
      h('One height per row'),
      {
        type: 'list',
        items: [
          'A 40 px row: `GlassButton`, `GlassActionButton`, `GlassButtonGroup` and `GlassTabs` at `md` (their default), `GlassSlideToConfirm` at `sm`.',
          'A 48 px row: the same four at `lg`, `GlassSlideToConfirm` at `md`, and `GlassSelect` and `GlassSearch`, which are 48 px and take no `size`.',
          'A compact 32 px row: `GlassButton`, `GlassActionButton` and `GlassButtonGroup` at `sm`. `GlassTabs` at `sm` is 36 px.',
          '`GlassSwitch` (22, 28, 36 px) and `GlassCheckbox` (18, 22, 28 px) sit centred in the row.',
        ],
      },
      h('Icons for actions, words for choices'),
      p(
        'The kit ships no icons: install an icon set before you build a toolbar. Transport and editing actions (play, skip, undo, redo, split, zoom) are icons, each with an `aria-label`. Choices the user reads (tabs, options, the main call to action) stay words. `GlassButton` takes its icon as a snippet; the component sizes it, so never set its size.',
      ),
      h('Group with space, on one scale'),
      {
        type: 'list',
        items: [
          'Without a scale of your own, start here: 8 px between the controls of a row, 12 px between rows, 16 px of padding inside a panel, 12 px between panels.',
          'Two glass buttons closer than 6 px begin to melt into one body. Keep separate buttons 8 px or more apart; actions that belong together go into one `GlassButtonGroup`.',
          'Every label, value and control of a panel sits on the panel\'s two edges: the label on the leading edge, the value on the trailing one.',
        ],
      },
      h('Before you finish'),
      {
        type: 'list',
        items: [
          'Two values of `size` in one row, or a height set by hand on a glass control → one `size` for the row: 40 or 48 px.',
          'Two separate buttons under 8 px apart → a `GlassButtonGroup`, or more space.',
          '`GlassCard` around a sidebar, an inspector or the whole page → a plain panel.',
          'Clear glass over a panel of one flat colour → `material="tinted"` and a background colour.',
          'A panel shorter than its column → let it fill the column and scroll inside itself.',
        ],
      },
    ],
  },
  {
    slug: 'ai',
    group: 'start',
    title: 'For AI agents',
    description: 'Machine-readable docs, so assistants install the real components instead of re-inventing them.',
    blocks: [
      p(
        'The site publishes `llms.txt` at the root: a compact index of every component, its exports and the install command. Point your assistant at it before it writes any glass.',
      ),
      h('What the file contains'),
      {
        type: 'list',
        items: [
          '`/llms.txt` — the package, the install command, and one line for every component and utility.',
          'This docs site — every page has the live demo, the usage snippet and the props table an agent needs.',
          '`src/lib/glass/` in the repository — the exact source the docs describe.',
        ],
      },
      h('A prompt that works'),
      {
        type: 'code',
        title: 'prompt',
        code: `Add a glass "Deploy" button that shows Deploying… then Deployed ✓.
Use Liquid Glass UI for Svelte (https://glass.crqch.dev/llms.txt):
install @crqch/liquid-glass-svelte, import its glass.css, use GlassActionButton
as documented, and change the look only through props and CSS classes.`,
      },
      p(
        'The kit\'s props are the API. An assistant that needs a different size, colour or optic should pass the prop that already exists, not rewrite the engine.',
      ),
    ],
  },

  // ── Components ─────────────────────────────────────────────────────────────
  {
    slug: 'button',
    group: 'components',
    title: 'Button',
    name: 'GlassButton',
    description: 'A button made of glass. Clear glass bends the page behind it; tinted glass takes your background colour.',
    verb: 'Press',
    signature: 'Swells under the pointer, bends the page behind it.',
    hero: 'button-hero',
    tempo: true,
    blocks: [
      {
        type: 'when',
        use: [
          'One action: a call to action, a toolbar button, a link that looks like a button.',
          'Clear glass over imagery or colour, where the bend shows.',
        ],
        avoid: [
          'An async action whose result should show on the button: use GlassActionButton.',
          'Choosing between options: use GlassTabs.',
          'Every button of a dense form: keep the glass for the action that matters.',
        ],
      },
      { type: 'install' },
      {
        type: 'note',
        text: 'Return a promise from `onclick` and the button stays pending until it settles: it ignores further presses and says so to screen readers. The pending state is announced in a live region.',
      },
      h('Usage'),
      {
        type: 'code',
        title: 'page.svelte',
        code: `<script lang="ts">
  import { GlassButton } from '@crqch/liquid-glass-svelte'
</script>

<GlassButton>Get started</GlassButton>
<GlassButton material="tinted" style="background: #0ea5e9; color: #fff">
  Save
</GlassButton>
<GlassButton href="/docs">Read the docs</GlassButton>`,
      },
      h('Examples'),
      {
        type: 'demo',
        id: 'button-props',
        title: 'Every prop, side by side',
      },
      p(
        'One row per prop, its values next to each other: `material` (clear glass and three colours of tinted glass), `tint` in five steps from 0 to 1 over flat colour, the four of `size`, `icon` with `iconPosition`, and `pull`. The buttons of a row sit 10 px apart: hold one and pull it towards its neighbour, and the two melt into one body.',
      ),
      p(
        'Tinted glass takes the host element\'s own background colour (a `style` or a class) and adds light and shadow. A border colour on the host becomes the glass rim.',
      ),
      p(
        'A pointer that holds the button and drags away pulls it after itself. The button follows a little way through a rubber band, stretches along the pull and thins across it, and swings back like gel when you let go. On by default; `pull={false}` keeps the button in its place.',
      ),
      h('API reference'),
      {
        type: 'props',
        rows: [
          { name: 'children', type: 'Snippet', description: 'The label, and the button\'s accessible name.' },
          { name: 'material', type: "'clear' | 'tinted'", default: "'clear'", description: 'Clear bends the page; tinted uses the background colour.' },
          { name: 'size', type: "'sm' | 'md' | 'lg' | 'xl'", default: "'md'", description: 'Height 32, 40, 48 or 64 px.' },
          { name: 'icon', type: 'Snippet', description: 'An icon element. The component sizes it.' },
          { name: 'iconPosition', type: "'start' | 'end'", default: "'end'", description: 'Which side the icon sits on.' },
          { name: 'tint', type: 'number', default: '0.6', description: 'Clear glass only: how much tint covers the backdrop (0–1).' },
          { name: 'pull', type: 'boolean', default: 'true', description: 'Hold and drag: the button follows the pointer a little way, stretches and swings back.' },
          { name: 'tempo', type: "'default' | 'quick'", default: 'page tempo', description: '`quick` changes labels in 250 ms instead of about 400.' },
          { name: 'href', type: 'string', description: 'Render a link instead of a button.' },
          { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables the button.' },
          { name: 'onclick', type: '(event: MouseEvent) => unknown', description: 'Return a promise to stay pending until it settles.' },
        ],
      },
      h('Accessibility'),
      {
        type: 'list',
        items: [
          'A real `<button>` (or a real `<a>` with `href`): focus, Enter and Space work as usual.',
          'The glass canvas is `aria-hidden`; only your label is announced.',
          'Icon-only buttons need an `aria-label`.',
        ],
      },
    ],
  },
  {
    slug: 'action-button',
    group: 'components',
    title: 'Action Button',
    name: 'GlassActionButton',
    description: 'A button for one async action. Its arrow floats apart as a glass droplet; press it and the droplet melts into the body, and stays.',
    verb: 'Merge',
    signature: 'The arrow is a droplet: press it and it melts in for good.',
    hero: 'action-button-hero',
    blocks: [
      {
        type: 'when',
        use: [
          'One async commit whose result belongs on the button: Deploy, Publish, Add to cart, Subscribe.',
          'Actions that stay done: the merged "Deployed ✓" is the new state of the page.',
        ],
        avoid: [
          'Plain links and instant actions: use GlassButton.',
          'Toggling back and forth between two states: use GlassTabs.',
          'More than one per screen: the droplet is the kit\'s one gooey effect, keep it special.',
        ],
      },
      { type: 'install' },
      h('Usage'),
      {
        type: 'code',
        title: 'publish.svelte',
        code: `<script lang="ts">
  import { GlassActionButton } from '@crqch/liquid-glass-svelte'

  const deploy = () => new Promise((done) => setTimeout(done, 1400))
</script>

<GlassActionButton
  material="tinted"
  style="background: #0a6cff; color: #fff"
  pendingLabel="Deploying"
  successLabel="Deployed"
  onAction={deploy}
>
  Deploy to production
</GlassActionButton>`,
      },
      h('The flow'),
      {
        type: 'list',
        items: [
          '**Idle.** The arrow floats apart from the body as a separate glass droplet.',
          '**Press.** The droplet stretches back on a gooey bridge and melts into the body.',
          '**Pending.** One body; the label morphs to `pendingLabel` and a spinner turns where the arrow was, until the promise from `onAction` settles.',
          '**Success.** Still one body: `successLabel` and a check that draws itself in. It stays merged, unless you set `resetAfter`.',
          '**Error.** If `onAction` throws, the droplet splits off again, `errorLabel` takes the label\'s place until the next press, and `onActionError` gets the error.',
          '**Start over.** Change `resetKey` and the droplet splits off again from any state.',
        ],
      },
      p(
        'Give `sweep` to the one action that changes the whole screen. The page leans in towards where the wave will come from while the action runs; on success a band of colour crosses the screen, with whatever `sweep.change` did behind it. The button goes in with the page as it leans, instead of floating over it: `tune: { sink: 0 }` keeps it where it is.',
      ),
      h('API reference'),
      {
        type: 'props',
        rows: [
          { name: 'children', type: 'Snippet', description: 'The idle label, and the button\'s accessible name.' },
          { name: 'onAction', type: '() => unknown', description: 'Required. Runs on press; return a promise to stay pending until it settles.' },
          { name: 'onActionError', type: '(error) => void', description: 'Called when `onAction` throws; the button returns to idle.' },
          { name: 'pendingLabel', type: 'string | Snippet', default: 'children', description: 'Label while `onAction` runs.' },
          { name: 'successLabel', type: 'string | Snippet', default: 'children', description: 'Label after it succeeds.' },
          { name: 'errorLabel', type: 'string | Snippet', default: 'children', description: 'Replaces the idle label after a failure, until the next press.' },
          { name: 'resetAfter', type: 'number', default: '0', description: 'Milliseconds before splitting off again after a success. `0` stays merged.' },
          { name: 'resetKey', type: 'unknown', description: 'Change it to return to idle; a running action\'s result is dropped.' },
          { name: 'sweep', type: 'boolean | GlassActionSweep', default: 'false', description: 'Turn the page on a success, with the wave behind it.' },
          { name: 'material / size / tint', type: "'clear' | 'tinted' · 'sm' | 'md' | 'lg'", default: "'clear' · 'md'", description: 'As on GlassButton.' },
        ],
      },
      h('Accessibility'),
      {
        type: 'list',
        items: [
          'A real `<button>`; Enter and Space run the action.',
          'Pending sets `aria-busy`; pending or done sets `aria-disabled` instead of `disabled`, so focus stays on the button.',
          'A `role="status"` region announces the pending and success labels.',
          'With reduced motion the droplet and labels switch without animation, and `sweep` plays nothing.',
        ],
      },
    ],
  },
  {
    slug: 'tabs',
    group: 'components',
    title: 'Tabs',
    name: 'GlassTabs',
    description: 'A segmented control whose selection travels as a glass lens.',
    verb: 'Travel',
    signature: 'The selection is a lens that bends the labels it passes.',
    hero: 'tabs-hero',
    blocks: [
      {
        type: 'when',
        use: [
          'Two to five choices the user reads, where the current one should be obvious at a glance.',
          'A filter, a range or a view switch that changes what is on the page.',
        ],
        avoid: [
          'An action: use GlassButton.',
          'A long list of options: use GlassSelect or GlassMenu.',
        ],
      },
      { type: 'install' },
      {
        type: 'note',
        text: 'Tabs is an ARIA tablist with a roving tab stop: the arrow keys move the selection, Home and End go to the ends. `bind:value` keeps the selection in your state, or use `onValueChange`. The selected pill\'s background colour becomes the lens colour; set it with `style` or `highlightClass`.',
      },
      h('Usage'),
      {
        type: 'code',
        title: 'range.svelte',
        code: `<script lang="ts">
  import { GlassTabs } from '@crqch/liquid-glass-svelte'
  let range = $state('week')
</script>

<GlassTabs
  aria-label="Range"
  size="lg"
  bind:value={range}
  options={[
    { value: 'day', label: 'Day' },
    { value: 'week', label: 'Week' },
    { value: 'month', label: 'Month' },
  ]}
/>`,
      },
      h('Examples'),
      {
        type: 'demo',
        id: 'tabs-vertical',
        title: 'Vertical, and with icons',
      },
      p(
        '`orientation="vertical"` stacks the tabs; icons sit beside their labels. A disabled option is skipped by the arrow keys and can never become the lens.',
      ),
      h('API reference'),
      {
        type: 'props',
        rows: [
          { name: 'options', type: 'GlassTabOption[]', description: 'Required. `{ value, label, icon?, disabled? }` for each tab.' },
          { name: 'value', type: 'string | null', description: 'The selected value; supports `bind:value`.' },
          { name: 'onValueChange', type: '(value) => void', description: 'Called when the selection changes.' },
          { name: 'aria-label', type: 'string', description: 'The tablist\'s accessible name.' },
          { name: 'orientation', type: "'horizontal' | 'vertical'", default: "'horizontal'", description: 'Side by side or stacked.' },
          { name: 'size', type: "'sm' | 'md' | 'lg'", default: "'md'", description: '28, 32 or 40 px pill; the tablist is a little taller.' },
          { name: 'material', type: "'clear' | 'tinted'", default: "'clear'", description: 'The glass under the selected pill.' },
          { name: 'tint', type: 'number', description: 'Clear glass only: how much tint covers the backdrop (0–1).' },
          { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables the whole control.' },
          { name: 'name', type: 'string', description: 'Submits the selected value under this name with the form around it.' },
        ],
      },
      h('Accessibility'),
      {
        type: 'list',
        items: [
          'One tab stop for the whole list; arrow keys move between tabs, Home and End jump to the ends.',
          'Each tab is a real `<button role="tab">` with `aria-selected`; the panels get `aria-labelledby`.',
          'The lens is decorative and hidden from assistive technology.',
        ],
      },
    ],
  },
  {
    slug: 'badge',
    group: 'components',
    title: 'Badge',
    name: 'GlassBadge',
    description: 'A small glass badge with its text flowing through the lens.',
    verb: 'Flow',
    signature: 'One short word, moving through the glass forever.',
    hero: 'badge-hero',
    blocks: [
      {
        type: 'when',
        use: [
          'One short word that fits the glass whole: New, Beta, Sale, Live (about six letters).',
          'A status on a card or an image, where a plain pill would disappear.',
        ],
        avoid: [
          'A sentence, a status with a space, or a name: use a plain element of your own.',
          'A button: the badge is not interactive.',
        ],
      },
      { type: 'install' },
      h('Usage'),
      {
        type: 'code',
        title: 'card.svelte',
        code: `<script lang="ts">
  import { GlassBadge } from '@crqch/liquid-glass-svelte'
</script>

<GlassBadge style="background: #ea580c; color: #fff">New</GlassBadge>`,
      },
      h('API reference'),
      {
        type: 'props',
        rows: [
          { name: 'children', type: 'Snippet', description: 'The word. About six letters; the text flows through the lens.' },
          { name: 'text', type: 'string', description: 'Alternative to children.' },
          { name: 'tint', type: 'number', default: '0.82', description: 'Opacity of the tint over the backdrop (0–1).' },
          { name: 'dotColor', type: 'string', default: 'currentColor', description: 'Colour of the dot between the loops.' },
          { name: 'speed', type: 'number', default: '0.4', description: 'Loops per second at rest; hover makes it faster.' },
        ],
      },
      h('Accessibility'),
      p(
        'The badge is decorative glass around one word: keep it out of the tab order and out of buttons. The word is read once by the page, not once per loop.',
      ),
    ],
  },
  {
    slug: 'slide-to-confirm',
    group: 'components',
    title: 'Slide to Confirm',
    name: 'GlassSlideToConfirm',
    description: 'A slide-to-confirm track. Drag its glass thumb to the end to run one deliberate action; let go early and it springs back.',
    verb: 'Drag',
    signature: 'One deliberate action, behind a thumb you have to pull.',
    hero: 'slide-hero',
    blocks: [
      {
        type: 'when',
        use: [
          'One action that cannot be undone by accident: pay, send, delete, stop.',
          'A phone-sized confirmation in place of a dialog.',
        ],
        avoid: [
          'Everyday actions: the drag is slower than a press on purpose.',
          'A form: use a button and a confirmation step.',
        ],
      },
      { type: 'install' },
      {
        type: 'note',
        text: '`onConfirm` runs once the thumb reaches the end. Return a promise and the thumb stays pending until it settles; if it rejects, the track springs back and `onConfirmError` gets the error. `resetAfter` opens the track again after a success.',
      },
      h('Usage'),
      {
        type: 'code',
        title: 'delete.svelte',
        code: `<script lang="ts">
  import { GlassSlideToConfirm } from '@crqch/liquid-glass-svelte'
</script>

<GlassSlideToConfirm
  size="xl"
  pendingLabel="Deleting"
  successLabel="Deleted"
  resetAfter={2200}
  onConfirm={() => deleteProject()}
>
  Slide to delete
</GlassSlideToConfirm>`,
      },
      h('Examples'),
      {
        type: 'demo',
        id: 'slide-compact',
        title: 'Compact, and mirrored in the track',
      },
      p(
        '`size="sm"` fits a 40 px row. `mirror` makes the held thumb\'s rim pick up the colour of a neighbour: here the orange button above it. `fill={false}` leaves the track bare, so the thumb pulls no colour behind it.',
      ),
      h('API reference'),
      {
        type: 'props',
        rows: [
          { name: 'children / text', type: 'Snippet | string', description: 'The instruction, written in the track and used as the slider\'s name.' },
          { name: 'onConfirm', type: '() => unknown', description: 'Required. Runs once the thumb reaches the end.' },
          { name: 'pendingLabel', type: 'string', description: 'Written beside the spinner while the promise runs.' },
          { name: 'successLabel', type: 'string', description: 'Written beside the check once it succeeds.' },
          { name: 'errorLabel', type: 'string', description: 'Replaces the instruction after a failure, until the next slide.' },
          { name: 'threshold', type: 'number', default: '0.85', description: 'Share of the track the thumb must pass before letting go confirms.' },
          { name: 'resetAfter', type: 'number', default: '0', description: 'Milliseconds after a success before the track opens again.' },
          { name: 'fill', type: 'boolean', default: 'true', description: '`false` leaves the track bare; the thumb pulls no fill behind it.' },
          { name: 'mirror', type: 'boolean', default: 'false', description: 'The held thumb\'s rim mirrors the page around the track.' },
          { name: 'hint / shimmer', type: 'boolean', default: 'true', description: 'Nudge the thumb until touched; let a band of light cross the label.' },
          { name: 'size', type: "'sm' | 'md' | 'lg' | 'xl'", default: "'md'", description: '40, 48, 56 or 96 px tall.' },
          { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables the track.' },
        ],
      },
      h('Accessibility'),
      {
        type: 'list',
        items: [
          'A real `role="slider"`: the thumb is focusable and the arrow keys move it; End confirms.',
          'The label is the slider\'s accessible name, and pending and success are announced.',
          'Keyboard users never have to drag: End reaches the end in one press.',
        ],
      },
    ],
  },
  {
    slug: 'card',
    group: 'components',
    title: 'Card',
    name: 'GlassCard',
    description: 'A card made of frosted glass. Your content sits on it; its face blurs and tints whatever lies behind, and its rim pulls it towards the centre.',
    verb: 'Hold',
    signature: 'A frosted pane that holds content while the rim bends what slides behind.',
    hero: 'card-hero',
    blocks: [
      {
        type: 'when',
        use: [
          'A small piece of content over colour or motion: a weather tile, a dashboard stat, a media card.',
          'A frosted surface that must keep its text readable over a busy backdrop.',
        ],
        avoid: [
          'A layout box: sidebars, inspectors and the page itself are plain panels.',
          'A full-screen overlay: use GlassDialog.',
        ],
      },
      { type: 'install' },
      h('Usage'),
      {
        type: 'code',
        title: 'card.svelte',
        code: `<script lang="ts">
  import { GlassCard } from '@crqch/liquid-glass-svelte'
</script>

<GlassCard live tint={0.7} blur={4}>
  <div style="padding: 1.25rem">
    <p style="margin: 0; font-size: 1.5rem; font-weight: 600">16°</p>
    <p style="margin: 0.25rem 0 0; opacity: 0.65">Cloudy · Istanbul</p>
  </div>
</GlassCard>`,
      },
      p(
        'Set `live` when something behind the card moves: the card repaints the backdrop every frame. A still card is cheaper and reads the page once, which is all it needs.',
      ),
      h('API reference'),
      {
        type: 'props',
        rows: [
          { name: 'children', type: 'Snippet', description: 'The content. The card is the glass; padding and layout are yours.' },
          { name: 'material', type: "'clear' | 'tinted'", default: "'clear'", description: '`clear` frosts and bends what is behind; `tinted` takes the card\'s own background colour.' },
          { name: 'tint', type: 'number', default: '0.85 / 0.62', description: 'Clear glass only: how much tint covers the backdrop (0–1).' },
          { name: 'blur', type: 'number', default: '3', description: 'How much the backdrop is frosted, in px like CSS `blur()`.' },
          { name: 'live', type: 'boolean', default: 'false', description: 'Repaint the backdrop every frame, for content that moves behind the card.' },
          { name: 'optics', type: 'GlassOptics', description: 'Tint colour, rim line, frost mix, bend, light and shadow.' },
          { name: 'class', type: 'string', description: 'Classes on the host. The card takes its corner radius from the host.' },
        ],
      },
      h('Accessibility'),
      p(
        'The card is a plain `<div>`; it adds no role and no focus. Put the interactive element inside it and keep the card\'s own text in normal document order.',
      ),
    ],
  },
  {
    slug: 'range-slider',
    group: 'components',
    title: 'Slider',
    name: 'GlassRangeSlider',
    description: 'A range slider with a glass thumb: a small pill at rest that opens into a wide lens while you hold it.',
    verb: 'Slide',
    signature: 'A thumb that opens into a lens while held.',
    hero: 'range-slider-hero',
    blocks: [
      {
        type: 'when',
        use: [
          'A value on a continuous scale: volume, brightness, opacity, zoom.',
          'A setting that is easier to feel than to type.',
        ],
        avoid: [
          'Precise values: use GlassInput with a number type.',
          'Two states: use GlassSwitch.',
        ],
      },
      { type: 'install' },
      {
        type: 'note',
        text: 'The thumb is drawn in its own WebGL2 context and the fill is plain CSS. `theme` selects the light or dark optics when the slider sits on a surface whose theme is not the page\'s. `bind:value` gives you the number.',
      },
      h('Usage'),
      {
        type: 'code',
        title: 'brightness.svelte',
        code: `<script lang="ts">
  import { GlassRangeSlider } from '@crqch/liquid-glass-svelte'
  let brightness = $state(40)
</script>

<GlassRangeSlider
  label="Brightness"
  bind:value={brightness}
  startIcon="moon"
  endIcon="sun"
  showValue
/>`,
      },
      h('API reference'),
      {
        type: 'props',
        rows: [
          { name: 'value', type: 'number', description: 'The value; supports `bind:value`.' },
          { name: 'onValueChange', type: '(value: number) => void', description: 'Called on every change.' },
          { name: 'min / max / step', type: 'number', default: '0 / 100 / 1', description: 'The range and the step.' },
          { name: 'label', type: 'string', description: 'The label above the track.' },
          { name: 'color', type: 'string', description: 'Colour of the filled track. Defaults to the kit\'s blue.' },
          { name: 'size', type: "'sm' | 'md' | 'lg'", default: "'md'", description: 'The track and thumb size.' },
          { name: 'startIcon / endIcon', type: 'IconName | "none"', default: "'none'", description: 'Icons at the two ends. The kit draws them itself.' },
          { name: 'showValue', type: 'boolean', default: 'true', description: 'Show the current value beside the label.' },
          { name: 'restFrost', type: 'number', default: '1', description: 'At rest: 1 = a flat white pill, 0 = clear glass.' },
          { name: 'lensScale', type: 'number', default: '1', description: 'Size of the lens while held (down to 0.57).' },
        ],
      },
      h('Accessibility'),
      {
        type: 'list',
        items: [
          'A real `role="slider"` with `aria-valuemin`, `aria-valuemax`, `aria-valuenow` and `aria-valuetext`.',
          'Arrow keys step, Home and End jump to the ends, Page Up and Page Down move by a larger step.',
          'The label names the slider; the value is announced as it changes.',
        ],
      },
    ],
  },
  {
    slug: 'switch',
    group: 'components',
    title: 'Switch',
    name: 'GlassSwitch',
    description: 'An on/off toggle whose knob swells into a clear lens while it crosses the track.',
    verb: 'Flip',
    signature: 'A knob that becomes a clear lens as it crosses.',
    hero: 'switch-hero',
    blocks: [
      {
        type: 'when',
        use: [
          'A setting that takes effect at once: notifications, adaptive optics, reduce motion.',
          'A list of independent on/off rows.',
        ],
        avoid: [
          'Committing a choice: use GlassCheckbox inside a form.',
          'Two named options: use GlassTabs.',
        ],
      },
      { type: 'install' },
      h('Usage'),
      {
        type: 'code',
        title: 'settings.svelte',
        code: `<script lang="ts">
  import { GlassSwitch } from '@crqch/liquid-glass-svelte'
  let on = $state(true)
</script>

<GlassSwitch
  bind:checked={on}
  label="Notifications"
  description="Banners and sounds"
/>`,
      },
      h('API reference'),
      {
        type: 'props',
        rows: [
          { name: 'checked', type: 'boolean', description: 'The state; supports `bind:checked`.' },
          { name: 'onCheckedChange', type: '(checked: boolean) => void', description: 'Called when it flips.' },
          { name: 'label / description', type: 'string', description: 'The text beside the track.' },
          { name: 'color', type: 'string', description: 'Colour of the track while on. Defaults to the kit\'s blue.' },
          { name: 'size', type: "'sm' | 'md' | 'lg'", default: "'md'", description: '22, 28 or 36 px tall.' },
          { name: 'labelSide', type: "'left' | 'right'", default: "'right'", description: 'Which side the label sits on.' },
          { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables it.' },
          { name: 'name', type: 'string', description: 'Submits with the form around it while on.' },
        ],
      },
      h('Accessibility'),
      {
        type: 'list',
        items: [
          'A real `<button role="switch">` with `aria-checked`; Space or Enter flips it.',
          'The label is wired to the control and reads as its name.',
          'The glass is `aria-hidden`; only the switch state is announced.',
        ],
      },
    ],
  },
  {
    slug: 'checkbox',
    group: 'components',
    title: 'Checkbox',
    name: 'GlassCheckbox',
    description: 'A checkbox under a cap of clear glass: the box and its mark are always seen through the lens.',
    verb: 'Tick',
    signature: 'A box and its mark, seen through a lens.',
    hero: 'checkbox-hero',
    blocks: [
      {
        type: 'when',
        use: [
          'A choice inside a form, where the value is read on submit.',
          'Several independent choices in a list.',
        ],
        avoid: [
          'A setting that applies at once: use GlassSwitch.',
          'One choice out of many: use a radio group or GlassSelect.',
        ],
      },
      { type: 'install' },
      h('Usage'),
      {
        type: 'code',
        title: 'login.svelte',
        code: `<script lang="ts">
  import { GlassCheckbox } from '@crqch/liquid-glass-svelte'
  let remember = $state(true)
</script>

<GlassCheckbox
  bind:checked={remember}
  label="Remember this device"
  name="remember"
/>`,
      },
      h('API reference'),
      {
        type: 'props',
        rows: [
          { name: 'checked', type: 'boolean', description: 'The state; supports `bind:checked`.' },
          { name: 'onCheckedChange', type: '(checked: boolean) => void', description: 'Called when it changes.' },
          { name: 'label / description', type: 'string', description: 'The text beside the box.' },
          { name: 'color', type: 'string', description: 'Colour of the box while checked. Defaults to the kit\'s blue.' },
          { name: 'shape', type: "'rounded' | 'circle'", default: "'rounded'", description: 'The box shape.' },
          { name: 'size', type: "'sm' | 'md' | 'lg'", default: "'md'", description: '18, 22 or 28 px box.' },
          { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables it.' },
          { name: 'name', type: 'string', description: 'Submits with the form around it while checked.' },
        ],
      },
      h('Accessibility'),
      {
        type: 'list',
        items: [
          'A real `<button role="checkbox">` with `aria-checked`; Space or Enter toggles it.',
          'The label is wired to the control; the mark is decorative.',
        ],
      },
    ],
  },
  {
    slug: 'select',
    group: 'components',
    title: 'Select',
    name: 'GlassSelect',
    description: 'A select whose list swells out of its button as one body of glass, holds on by a neck that stretches and snaps, and closes by the same motion played backwards.',
    verb: 'Stretch',
    signature: 'A list that swells out of its button as one body.',
    hero: 'select-hero',
    tempo: true,
    blocks: [
      {
        type: 'when',
        use: [
          'A value of a form field, one among several: a blend mode, a role, a delivery speed.',
          'A list that should feel attached to the field it belongs to.',
        ],
        avoid: [
          'A few actions: use GlassDropdownMenu.',
          'Checkbox items, groups, shortcuts or submenus: use GlassMenu.',
        ],
      },
      { type: 'install' },
      {
        type: 'note',
        text: 'The popup is one glass body with the trigger: it opens by stretching a neck between them and snapping, and closes by playing the same motion backwards. `bind:value` keeps the chosen value; an option with `disabled: true` stays visible and unreachable.',
      },
      h('Usage'),
      {
        type: 'code',
        title: 'delivery.svelte',
        code: `<script lang="ts">
  import { GlassSelect } from '@crqch/liquid-glass-svelte'

  const options = [
    { value: 'standard', label: 'Standard' },
    { value: 'express', label: 'Express' },
    { value: 'same-day', label: 'Same day' },
    { value: 'pickup', label: 'Pickup (closed today)', disabled: true },
  ]
  let value = $state<string | null>(null)
</script>

<GlassSelect
  label="Delivery"
  placeholder="Choose a speed"
  {options}
  bind:value
/>`,
      },
      h('API reference'),
      {
        type: 'props',
        rows: [
          { name: 'options', type: 'GlassSelectOption[]', description: 'Required. `{ value, label, disabled? }` for each option.' },
          { name: 'value', type: 'string | null', description: 'The selected value; supports `bind:value`.' },
          { name: 'onValueChange', type: '(value: string | null) => void', description: 'Called when the selection changes.' },
          { name: 'label / placeholder', type: 'string', description: 'The field label and the text before a choice.' },
          { name: 'opening', type: "GlassPopupOpening", default: "'stretch'", description: 'How the list opens: `stretch`, `morph` or `grow`.' },
          { name: 'side / align', type: 'GlassPopupSide / GlassPopupAlign', default: "'bottom' / 'center'", description: 'Where the list opens.' },
          { name: 'tempo', type: "'default' | 'quick'", default: 'page tempo', description: 'Animation speed for this popup.' },
          { name: 'material', type: "'clear' | 'tinted'", default: "'clear'", description: 'The glass look.' },
          { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables the control.' },
          { name: 'name', type: 'string', description: 'Submits the value under this name.' },
        ],
      },
      h('Accessibility'),
      {
        type: 'list',
        items: [
          'A real `role="combobox"` with `aria-expanded`, a `role="listbox"` and `role="option"` items.',
          'Arrow keys move, Enter chooses, Escape closes and returns focus to the trigger.',
          'The selected option is announced; a disabled option is skipped.',
        ],
      },
    ],
  },
  {
    slug: 'button-group',
    group: 'components',
    title: 'Button Group',
    name: 'GlassButtonGroup',
    description: 'Related actions in one body of glass. The buttons share a single lens: point at any of them and the whole body swells.',
    verb: 'Share',
    signature: 'Related actions in one body of glass.',
    hero: 'button-group-hero',
    tempo: true,
    blocks: [
      {
        type: 'when',
        use: [
          'Two to five related actions: a transport bar, a zoom pair, a split button.',
          'Actions that would melt together anyway if they stood side by side.',
        ],
        avoid: [
          'A single action: use GlassButton or GlassActionButton.',
          'Choosing between values: use GlassTabs.',
        ],
      },
      { type: 'install' },
      {
        type: 'note',
        text: 'The group is one toolbody with one tab stop and arrow keys between its items. Items can be words, icons (with a `reveal` word that comes in beside the icon) or a mix; `GlassButtonGroupSeparator` and `GlassButtonGroupText` are the dividers and the read-only label.',
      },
      h('Usage'),
      {
        type: 'code',
        title: 'toolbar.svelte',
        code: `<script lang="ts">
  import {
    GlassButtonGroup,
    GlassButtonGroupItem,
    GlassButtonGroupSeparator,
    GlassButtonGroupText,
  } from '@crqch/liquid-glass-svelte'
</script>

<GlassButtonGroup aria-label="Zoom">
  <GlassButtonGroupItem aria-label="Zoom out">−</GlassButtonGroupItem>
  <GlassButtonGroupText>100%</GlassButtonGroupText>
  <GlassButtonGroupItem aria-label="Zoom in">+</GlassButtonGroupItem>
  <GlassButtonGroupSeparator />
  <GlassButtonGroupItem>Fit</GlassButtonGroupItem>
</GlassButtonGroup>`,
      },
      h('API reference'),
      {
        type: 'props',
        rows: [
          { name: 'orientation', type: "'horizontal' | 'vertical'", default: "'horizontal'", description: 'Side by side or stacked.' },
          { name: 'size', type: "'sm' | 'md' | 'lg'", default: "'md'", description: '32, 40 or 48 px tall; the items follow.' },
          { name: 'material', type: "'clear' | 'tinted'", default: "'tinted'", description: 'The body\'s glass look.' },
          { name: 'tint', type: 'number', description: 'Clear glass only: how much tint covers the backdrop (0–1).' },
          { name: 'disabled', type: 'boolean', default: 'false', description: 'Stops every item; the group keeps its tab stop.' },
          { name: 'loop', type: 'boolean', default: 'true', description: 'Arrow keys wrap from the last item to the first.' },
          { name: 'item.reveal', type: 'string', description: 'An icon item\'s word: it comes in beside the icon under the pointer or focus.' },
          { name: 'item.disabled / item.href', type: 'boolean / string', description: 'Disable one item, or make it a link.' },
        ],
      },
      h('Accessibility'),
      {
        type: 'list',
        items: [
          'A `role="toolbar"` with a roving tab stop; arrow keys move between items.',
          'Icon items need an accessible name: `reveal` or `aria-label`.',
          'Dividers are `role="separator"`; the read-only text is not focusable.',
        ],
      },
    ],
  },
  {
    slug: 'dropdown-menu',
    group: 'components',
    title: 'Dropdown Menu',
    name: 'GlassDropdownMenu',
    description: 'A menu of actions that swells out of the control that opens it as one body of glass: a button of its own, or a whole Button Group.',
    verb: 'Open',
    signature: 'A menu that swells out of its trigger.',
    hero: 'dropdown-menu-hero',
    tempo: true,
    blocks: [
      {
        type: 'when',
        use: [
          'A few plain actions out of a button, or out of the three dots of a Button Group.',
          'A menu that should feel attached to the control that opened it.',
        ],
        avoid: [
          'A form value: use GlassSelect.',
          'Checkboxes, radios, groups or submenus: use GlassMenu.',
        ],
      },
      { type: 'install' },
      {
        type: 'note',
        text: 'The trigger and the surface are one glass body: the button unfolds into the menu, and closing folds it back. `opening="stretch"` pulls a neck from the trigger, `"morph"` keeps the button\'s shape and lets it grow, `"grow"` pours the glass towards where the menu lies.',
      },
      h('Usage'),
      {
        type: 'code',
        title: 'project.svelte',
        code: `<script lang="ts">
  import { GlassDropdownMenu } from '@crqch/liquid-glass-svelte'
  import type { GlassDropdownMenuEntry } from '@crqch/liquid-glass-svelte'

  const items: GlassDropdownMenuEntry[] = [
    { id: 'rename', label: 'Rename', shortcut: '⌘R', onSelect: rename },
    { id: 'duplicate', label: 'Duplicate', shortcut: '⌘D', onSelect: duplicate },
    { type: 'separator' },
    { id: 'delete', label: 'Delete', destructive: true, onSelect: remove },
  ]
</script>

<GlassDropdownMenu triggerLabel="Options" {items} />`,
      },
      h('API reference'),
      {
        type: 'props',
        rows: [
          { name: 'items', type: 'GlassDropdownMenuEntry[]', description: 'Actions, separators, labels or inline groups.' },
          { name: 'triggerLabel', type: 'string', description: 'The trigger\'s label when no custom trigger is given.' },
          { name: 'opening', type: "GlassPopupOpening", default: "'stretch'", description: '`stretch`, `morph` or `grow`.' },
          { name: 'side / align', type: 'GlassPopupSide / GlassPopupAlign', default: "'bottom' / 'center'", description: 'Where the menu opens.' },
          { name: 'tempo', type: "'default' | 'quick'", default: 'page tempo', description: 'Animation speed.' },
          { name: 'material / tint', type: "'clear' | 'tinted' / number", default: "'clear'", description: 'The glass look.' },
          { name: 'open', type: 'boolean', description: 'Controlled open state; supports `bind:open`.' },
          { name: 'disabled', type: 'boolean', default: 'false', description: 'Disables the trigger.' },
        ],
      },
      h('Accessibility'),
      {
        type: 'list',
        items: [
          'A `role="menu"` with `role="menuitem"` items; the trigger reports `aria-expanded`.',
          'Arrow keys move, Enter runs, Escape closes and returns focus to the trigger.',
          'Destructive items are marked `destructive`; they keep the same keyboard behaviour.',
        ],
      },
    ],
  },
  {
    slug: 'popover',
    group: 'components',
    title: 'Popover',
    name: 'GlassPopover',
    description: 'A small surface its button unfolds into, right where the button is: the button lets go of its label, its glass grows over it into the popover and settles, and closing folds it back.',
    verb: 'Unfold',
    signature: 'The button itself unfolds into the surface.',
    hero: 'popover-hero',
    tempo: true,
    blocks: [
      {
        type: 'when',
        use: [
          'A little more about one control, with the page still usable around it.',
          'A small form, a picker or a short list of choices.',
        ],
        avoid: [
          'A task the whole page waits for: use GlassDialog.',
          'A list of actions: use GlassDropdownMenu.',
        ],
      },
      { type: 'install' },
      {
        type: 'note',
        text: 'The popover is the button\'s own glass, unfolded: it stays anchored to the trigger, opens on the side you choose, and traps focus only while it is open. The trigger keeps its shape and label in the accessibility tree.',
      },
      h('Usage'),
      {
        type: 'code',
        title: 'snooze.svelte',
        code: `<script lang="ts">
  import { GlassPopover, GlassPopoverClose } from '@crqch/liquid-glass-svelte'
  let picked = $state<string | null>(null)
</script>

<GlassPopover
  triggerLabel={picked ?? 'Remind me'}
  title="Remind me"
  description="We will send one notification, then leave you alone."
  opening="morph"
>
  <GlassPopoverClose onclick={() => (picked = 'In an hour')}>
    In an hour
  </GlassPopoverClose>
  <GlassPopoverClose onclick={() => (picked = 'Tomorrow morning')}>
    Tomorrow morning
  </GlassPopoverClose>
</GlassPopover>`,
      },
      h('API reference'),
      {
        type: 'props',
        rows: [
          { name: 'triggerLabel', type: 'string', description: 'The trigger\'s label when no custom trigger is given.' },
          { name: 'triggerIcon', type: 'Snippet', description: 'An icon before the default trigger\'s label. Ignored with a custom `trigger`.' },
          { name: 'title / description', type: 'string | Snippet', description: 'The heading and the line under it.' },
          { name: 'children', type: 'Snippet<[{ close }]>', description: 'The body; `GlassPopoverClose` closes it, or call `close()` yourself.' },
          { name: 'opening', type: "GlassPopupOpening", default: "'morph'", description: '`morph`, `stretch` or `grow`.' },
          { name: 'side / align', type: 'GlassPopupSide / GlassPopupAlign', default: "'bottom' / 'center'", description: 'Where the surface opens.' },
          { name: 'tempo', type: "'default' | 'quick'", default: 'page tempo', description: 'Animation speed.' },
          { name: 'open', type: 'boolean', description: 'Controlled open state; supports `bind:open`.' },
          { name: 'material / tint', type: "'clear' | 'tinted' / number", default: "'clear'", description: 'The glass look.' },
        ],
      },
      h('GlassPopoverClose'),
      {
        type: 'props',
        rows: [
          { name: 'variant', type: "'quiet' | 'solid'", default: "'quiet'", description: 'A soft translucent pill in the popover\'s tone, or the main action.' },
          { name: 'onclick', type: '(event: MouseEvent) => void', description: 'Runs on press, then the popover closes.' },
        ],
      },
      h('Accessibility'),
      {
        type: 'list',
        items: [
          'A `role="dialog"` surface labelled by its title, opened by a real button with `aria-expanded`.',
          'Escape closes it and returns focus to the trigger; focus is kept inside while it is open.',
        ],
      },
    ],
  },
  {
    slug: 'menu',
    group: 'components',
    title: 'Menu',
    name: 'GlassMenu',
    description: 'A menu its button grows into: the button\'s own glass pours towards where the menu lies, below, above or beside it, and runs the same way back. With submenus, checkbox and radio items, groups and shortcuts.',
    verb: 'Grow',
    signature: 'The button\'s glass pours into the menu.',
    hero: 'menu-hero',
    tempo: true,
    blocks: [
      {
        type: 'when',
        use: [
          'Checkbox or radio items, groups, shortcuts, submenus, or a menu that must open on a set side.',
          'A menu that is a longer list of actions than a dropdown.',
        ],
        avoid: [
          'A plain few actions: GlassDropdownMenu is lighter.',
          'A form value: use GlassSelect.',
        ],
      },
      { type: 'install' },
      {
        type: 'note',
        text: 'The menu opens out of the trigger\'s glass and runs back the same way. Items can be separators, groups, checkbox items and radio items; `standalone` renders the glass list without a trigger when you already have one.',
      },
      h('Usage'),
      {
        type: 'code',
        title: 'actions.svelte',
        code: `<script lang="ts">
  import { GlassMenu } from '@crqch/liquid-glass-svelte'
  import type { GlassMenuItem } from '@crqch/liquid-glass-svelte'

  const items: GlassMenuItem[] = [
    { id: 'duplicate', label: 'Duplicate', shortcut: '⌘D', onSelect: duplicate },
    { id: 'copy', label: 'Copy optics', shortcut: '⌘C', onSelect: copy },
    { separator: true },
    { id: 'delete', label: 'Delete', destructive: true, onSelect: remove },
  ]
</script>

<GlassMenu triggerLabel="Actions" {items} />`,
      },
      h('API reference'),
      {
        type: 'props',
        rows: [
          { name: 'items', type: 'GlassMenuItem[]', description: 'Actions, separators, with `shortcut`, `destructive`, `disabled` and `onSelect`.' },
          { name: 'triggerLabel', type: 'string', description: 'The trigger\'s label when no custom trigger is given.' },
          { name: 'standalone', type: 'boolean', default: 'false', description: 'Render the glass list without a trigger.' },
          { name: 'opening', type: "GlassPopupOpening", default: "'grow'", description: 'How the surface opens.' },
          { name: 'side / align', type: 'GlassPopupSide / GlassPopupAlign', default: "'bottom' / 'start'", description: 'Where the menu opens.' },
          { name: 'tempo', type: "'default' | 'quick'", default: 'page tempo', description: 'Animation speed.' },
          { name: 'open', type: 'boolean', description: 'Controlled open state.' },
          { name: 'material / tint', type: "'clear' | 'tinted' / number", default: "'clear'", description: 'The glass look.' },
        ],
      },
      h('Accessibility'),
      {
        type: 'list',
        items: [
          'A `role="menu"`; items are `menuitem`, checkbox items `menuitemcheckbox`, radio items `menuitemradio`.',
          'Arrow keys move, Enter selects, Escape closes, and submenus open with the right arrow.',
        ],
      },
    ],
  },
  {
    slug: 'search',
    group: 'components',
    title: 'Search',
    name: 'GlassSearch',
    description: 'A search field that looks in several layers at once. Left empty, it lets its layers bud off its end as droplets; typed in, they melt back and the field grows down into its results.',
    verb: 'Find',
    signature: 'One field, several layers, grown down into results.',
    hero: 'search-hero',
    tempo: true,
    blocks: [
      {
        type: 'when',
        use: [
          'Search over more than one source: components, tokens, commands, people.',
          'A command palette that starts as a field in the page.',
        ],
        avoid: [
          'A plain filter field over a list already on the page: use GlassInput.',
          'Picking one of a few values: use GlassSelect.',
        ],
      },
      { type: 'install' },
      {
        type: 'note',
        text: 'Left empty and focused, the field lets its layers bud off its end as droplets; pick one to look in it alone. Typed in, they melt back and the field grows down into its results. `layers` takes static items or a `search` function per layer.',
      },
      h('Usage'),
      {
        type: 'code',
        title: 'search.svelte',
        code: `<script lang="ts">
  import { GlassSearch } from '@crqch/liquid-glass-svelte'
  import type { GlassSearchLayer } from '@crqch/liquid-glass-svelte'

  const layers: GlassSearchLayer[] = [
    {
      value: 'components',
      label: 'Components',
      items: [
        { value: 'button', label: 'GlassButton', description: 'Press' },
        { value: 'tabs', label: 'GlassTabs', description: 'Travel' },
      ],
    },
    {
      value: 'tokens',
      label: 'Optics',
      items: [{ value: 'refraction', label: 'refraction', description: 'Index of refraction' }],
    },
  ]
</script>

<GlassSearch
  label="Search"
  placeholder="Search components and optics…"
  {layers}
  onSelect={(item) => open(item.value)}
/>`,
      },
      h('API reference'),
      {
        type: 'props',
        rows: [
          { name: 'value', type: 'string', description: 'The query; supports `bind:value`.' },
          { name: 'layers', type: 'GlassSearchLayer[]', description: 'Named sources with items and/or an async `search(query, signal)`.' },
          { name: 'options / items', type: 'GlassSearchItem[]', description: 'A flat list for single-layer search.' },
          { name: 'onSelect', type: '(item, layer?) => unknown', description: 'Called when a result is chosen.' },
          { name: 'onSearch', type: '(query, signal) => results', description: 'Async search for single-layer usage.' },
          { name: 'label / placeholder', type: 'string', description: 'The accessible name and the placeholder.' },
          { name: 'defaultLayer', type: 'string | null', description: 'The layer the field looks in alone at first.' },
          { name: 'layersAfter', type: 'number', default: '2000', description: 'How long the empty field waits before its layers bud off, in ms.' },
          { name: 'empty / limit / clearable', type: 'string / number / boolean', default: "'No results' / 50 / true", description: 'The empty state, the result cap, and the clear button.' },
          { name: 'tempo', type: "'default' | 'quick'", default: 'page tempo', description: 'Expand in 250 ms and shut in 200.' },
        ],
      },
      h('Accessibility'),
      {
        type: 'list',
        items: [
          'A real search input with `role="combobox"`, `aria-expanded` and `aria-controls`.',
          'Arrow keys move through results, Enter chooses, Escape closes; the layer droplets are buttons.',
          'Results are announced as they change; the empty state is a live status.',
        ],
      },
    ],
  },
  {
    slug: 'input',
    group: 'components',
    title: 'Input',
    name: 'GlassInput',
    description: 'A text field of frosted glass. Type in it and its clear button pinches off its end as a droplet; clear it and the droplet melts back in. A value that fails its check shakes the field, and its message rises in under it.',
    verb: 'Type',
    signature: 'A clear button that pinches off as a droplet.',
    hero: 'input-hero',
    blocks: [
      {
        type: 'when',
        use: [
          'A single line of text: a name, an email, a search term, a label.',
          'A form field that should show its error without a layout jump.',
        ],
        avoid: [
          'Search over several layers: use GlassSearch.',
          'A long value: use a plain textarea.',
        ],
      },
      { type: 'install' },
      {
        type: 'note',
        text: '`error` takes a string or `true`; a string also shows the floating message, and the field shakes once. `leading` and `trailing` snippets put an icon or a prefix inside the glass, before or after the text. The droplet clear button can be turned off with `clearable={false}`.',
      },
      h('Usage'),
      {
        type: 'code',
        title: 'email.svelte',
        code: `<script lang="ts">
  import { GlassInput } from '@crqch/liquid-glass-svelte'
  let value = $state('')
  const invalid = $derived(value.length > 0 && !value.includes('.'))
</script>

<GlassInput
  bind:value
  size="lg"
  type="email"
  placeholder="you@example.com"
  error={invalid ? 'Include a domain dot' : false}
/>`,
      },
      h('API reference'),
      {
        type: 'props',
        rows: [
          { name: 'value', type: 'string', description: 'The text; supports `bind:value`.' },
          { name: 'onValueChange', type: '(value: string) => void', description: 'Called on every change.' },
          { name: 'type', type: 'string', default: "'text'", description: 'The native input type.' },
          { name: 'placeholder', type: 'string', description: 'The placeholder text.' },
          { name: 'size', type: "'sm' | 'md' | 'lg'", default: "'md'", description: '32, 40 or 48 px tall.' },
          { name: 'clearable / clearLabel', type: 'boolean / string', default: 'true / "Clear"', description: 'The droplet clear button and its accessible name.' },
          { name: 'leading / trailing', type: 'Snippet', description: 'Content inside the glass before or after the text.' },
          { name: 'error', type: 'string | boolean', default: 'false', description: 'The error state; a string also shows the message pill.' },
          { name: 'invalid / shake', type: 'boolean', default: 'false / true', description: 'Set `aria-invalid` and shake when the value fails.' },
          { name: 'disabled / readonly', type: 'boolean', default: 'false', description: 'Disable or make the field read-only.' },
        ],
      },
      h('Accessibility'),
      {
        type: 'list',
        items: [
          'A real `<input>`; the label you put beside it should use `for` and the input\'s `id`.',
          'The error message is tied with `aria-describedby`, and `error` sets `aria-invalid`.',
          'The clear button has an accessible name; it does not take the field\'s focus away.',
        ],
      },
    ],
  },
  {
    slug: 'dialog',
    group: 'components',
    title: 'Dialog',
    name: 'GlassDialog',
    description: 'A pane of glass that rises over the whole page: the page dims and waits, the pane comes up in the middle of the screen in Card\'s frosted glass, a little past its size, then settles, and keeps the focus until it is closed.',
    verb: 'Rise',
    signature: 'A pane of glass over a page that dims and waits.',
    hero: 'dialog-hero',
    blocks: [
      {
        type: 'when',
        use: [
          'A task the whole page waits for: confirm, rename, pay, discard.',
          'A question that must be answered before anything else: use `role="alertdialog"`.',
        ],
        avoid: [
          'A little more about one control: use GlassPopover.',
          'A menu of actions: use GlassMenu.',
        ],
      },
      { type: 'install' },
      {
        type: 'note',
        text: '`role="alertdialog"` is narrower and does not dismiss on a backdrop press. `inline` keeps the pane inside the nearest positioned ancestor instead of the viewport. The `footer` snippet receives `close`; the `trigger` snippet receives `open`, `close` and `isOpen`.',
      },
      h('Usage'),
      {
        type: 'code',
        title: 'rename.svelte',
        code: `<script lang="ts">
  import { GlassDialog, GlassDialogClose } from '@crqch/liquid-glass-svelte'
  let open = $state(false)
</script>

<GlassDialog bind:open title="Rename board" description="Everyone on the team sees the new name.">
  {#snippet footer()}
    <GlassDialogClose>Cancel</GlassDialogClose>
    <GlassDialogClose type="submit" variant="solid">Save</GlassDialogClose>
  {/snippet}
</GlassDialog>`,
      },
      h('API reference'),
      {
        type: 'props',
        rows: [
          { name: 'open', type: 'boolean', description: 'The open state; supports `bind:open`.' },
          { name: 'onOpenChange', type: '(open: boolean) => void', description: 'Called when it opens or closes.' },
          { name: 'role', type: "'dialog' | 'alertdialog'", default: "'dialog'", description: 'An alert dialog does not dismiss on a backdrop press.' },
          { name: 'inline', type: 'boolean', default: 'false', description: 'Keep the dialog inside the nearest positioned ancestor.' },
          { name: 'title / description', type: 'string | Snippet', description: 'The heading and the line under it.' },
          { name: 'footer', type: 'Snippet<[{ close }]>', description: 'The action row; `close()` closes the dialog.' },
          { name: 'children', type: 'Snippet<[{ close }]>', description: 'The body.' },
          { name: 'trigger', type: 'Snippet<[{ open, close, isOpen }]>', description: 'A custom trigger.' },
          { name: 'closeOnBackdrop / closeOnEscape', type: 'boolean', default: 'true', description: 'Dismiss on a backdrop press or Escape.' },
          { name: 'stackFooter', type: 'boolean', default: 'false', description: 'Stack the footer buttons vertically.' },
          { name: 'material / tint / blur / dim', type: "'clear' | 'tinted' · number", default: "'clear' · 0.6 · 10.25 · 0.3", description: 'The glass and the page behind it.' },
        ],
      },
      h('GlassDialogClose'),
      {
        type: 'props',
        rows: [
          { name: 'variant', type: "'quiet' | 'solid' | 'destructive'", default: "'quiet'", description: 'A soft answer, Apple\'s blue main action, or red words on the soft button.' },
          { name: 'onclick', type: '(event: MouseEvent) => void', description: 'Runs on press. A non-submit button then closes the dialog.' },
          { name: 'type', type: "'button' | 'submit' | 'reset'", default: "'button'", description: 'A submit button closes through its form, so an invalid form keeps the dialog open.' },
        ],
      },
      h('Accessibility'),
      {
        type: 'list',
        items: [
          'A real modal: `role="dialog"` or `role="alertdialog"` with `aria-modal`, labelled by its title.',
          'Focus moves into the pane and is trapped; Escape closes and focus returns to the trigger.',
          'An alertdialog cannot be dismissed by pressing the backdrop.',
        ],
      },
    ],
  },
  {
    slug: 'accordion',
    group: 'components',
    title: 'Accordion',
    name: 'GlassAccordion',
    description: 'A list of glass pills that each open into a card: the pill grows in width and height into a card with its content while the others make room, and up and down buttons step from card to card. A block of tiles that part is its other form.',
    verb: 'Expand',
    signature: 'Pills that open into cards, while the others make room.',
    hero: 'accordion-hero',
    tempo: true,
    blocks: [
      {
        type: 'when',
        use: [
          'A short list of sections that each hold a little content: FAQs, settings groups, pillars.',
          'A vertical browser where one card is open at a time.',
        ],
        avoid: [
          'Long content: use a page of its own or a dialog.',
          'Navigation between views: use GlassTabs.',
        ],
      },
      { type: 'install' },
      {
        type: 'note',
        text: '`variant="tiles"` turns the list into a block of tiles that parts to let one open; bind an array to `value` with `multiple` to keep several open. `collapsible` lets the open card close again. The up and down buttons step from card to card without closing one.',
      },
      h('Usage'),
      {
        type: 'code',
        title: 'faq.svelte',
        code: `<script lang="ts">
  import { GlassAccordion } from '@crqch/liquid-glass-svelte'
  import type { GlassAccordionItem } from '@crqch/liquid-glass-svelte'

  const items: GlassAccordionItem[] = [
    { value: 'one', title: 'One WebGL2 context', content: 'Every surface shares one context.' },
    { value: 'two', title: 'Spring physics', content: 'Lenses settle with underdamped springs.' },
  ]
  let open = $state<string | string[] | null>('one')
</script>

<GlassAccordion {items} bind:value={open} collapsible />`,
      },
      h('API reference'),
      {
        type: 'props',
        rows: [
          { name: 'items', type: 'GlassAccordionItem[]', description: 'Required. `{ value, title, content, badge?, icon?, disabled? }`.' },
          { name: 'value', type: 'string | string[] | null', description: 'The open item(s); supports `bind:value`.' },
          { name: 'onValueChange', type: '(value) => void', description: 'Called when an item opens or closes.' },
          { name: 'multiple', type: 'boolean', default: 'false', description: 'Keep several items open; bind an array.' },
          { name: 'collapsible', type: 'boolean', default: 'false', description: 'Let the open item close again.' },
          { name: 'variant', type: "'basic' | 'tiles'", default: "'basic'", description: 'Pills into a card, or a block of tiles that parts.' },
          { name: 'bounce', type: 'boolean', default: 'false', description: 'Let the cards bounce as they settle.' },
          { name: 'tempo', type: "'default' | 'quick'", default: 'page tempo', description: 'Animation speed.' },
          { name: 'material / tint / blur', type: "'clear' | 'tinted' · number", default: "'clear'", description: 'The glass look.' },
        ],
      },
      h('Accessibility'),
      {
        type: 'list',
        items: [
          'Each pill is a real `<button aria-expanded>` with `aria-controls`; the card is its region.',
          'Up and down buttons move between cards; Escape closes the open card and returns focus to its pill.',
          'A disabled item is skipped by the arrow buttons.',
        ],
      },
    ],
  },
  {
    slug: 'toast',
    group: 'components',
    title: 'Toast',
    name: 'GlassToaster',
    description: 'News that arrives on the page: the page leans in towards the place where a toast is about to stand, the toast comes up out of it, and a ripple runs out as the page lets go. Toasts pile up behind the newest one; press the pile and it opens into a list under a header of glass buttons that shows less or clears it. Each toast is swiped away.',
    verb: 'Arrive',
    signature: 'The page leans in as a toast arrives, and ripples as it lets go.',
    hero: 'toast-hero',
    blocks: [
      {
        type: 'when',
        use: [
          'A short-lived confirmation: saved, sent, queued, failed.',
          'News that should not stop the user, with an undo or an open action.',
        ],
        avoid: [
          'A question or a task: use GlassDialog.',
          'An inline validation message: use GlassInput\'s `error`.',
        ],
      },
      { type: 'install' },
      {
        type: 'note',
        text: 'Place `<GlassToaster />` once, at the root of the app, then call `glassToast(title, options)` from anywhere. `glassToast.success`, `.error`, `.promise` and `.dismiss` are the common calls. A toast leaves by itself after five seconds, or when swiped, closed or dismissed.',
      },
      h('Usage'),
      {
        type: 'code',
        title: 'App.svelte',
        code: `<script lang="ts">
  import { GlassToaster, glassToast } from '@crqch/liquid-glass-svelte'
</script>

<GlassToaster />
<button onclick={() => glassToast.success('Saved changes', { description: 'Tokens synced.' })}>
  Save
</button>`,
      },
      h('API reference'),
      {
        type: 'props',
        rows: [
          { name: 'position', type: 'GlassToastPosition', default: "'top-end'", description: 'Where the stack stands on the screen.' },
          { name: 'maxVisible', type: 'number', default: '3', description: 'How many toasts show in the collapsed pile.' },
          { name: 'expanded', type: 'boolean', default: 'false', description: 'Keep the pile open as a list.' },
          { name: 'gather', type: 'boolean', default: 'true', description: 'Lean the page in as a toast arrives and ripple as it lets go.' },
          { name: 'offset', type: 'number', default: '16', description: 'Distance from the edges of the screen, in px.' },
          { name: 'title / labels', type: 'string / Snippet · object', description: 'The expanded list\'s heading and button labels.' },
          { name: 'tint / blur', type: 'number', default: '0.6 / 10.25', description: 'The glass look.' },
          { name: 'glassToast(title, options)', type: 'function', description: '`options`: `description`, `action`, `cancel`, `duration`, `id`, `position`, `onClose`.' },
          { name: 'glassToast.promise(promise, messages)', type: 'function', description: 'Loading, success and error messages for one promise.' },
        ],
      },
      h('Accessibility'),
      {
        type: 'list',
        items: [
          'A `role="status"` region for polite news and `role="alert"` for errors; each toast is announced once.',
          'The pause-on-hover and pause-on-focus keep a toast from leaving while it is read.',
          'Swipe and close buttons have accessible names; the pile is a real button.',
        ],
      },
    ],
  },
  {
    slug: 'date-reel',
    group: 'components',
    title: 'Date Reel',
    name: 'GlassDateReel',
    description: 'A date and time picker of wheels that turn like a drum. Flick one and it glides on and lands on an entry; drag one past its end and it stretches and comes back. The keyboard, typing and the form work as in any date field.',
    verb: 'Spin',
    signature: 'Wheels that glide on and land on an entry.',
    hero: 'date-reel-hero',
    blocks: [
      {
        type: 'when',
        use: [
          'A date, a time or both, chosen by touch: a booking, a reminder, a schedule.',
          'A compact picker that should still be a real form field.',
        ],
        avoid: [
          'A date range: use two reels or a calendar of your own.',
          'A single value from a short list: use GlassSelect.',
        ],
      },
      { type: 'install' },
      {
        type: 'note',
        text: 'The value is an ISO string: `"2026-12-10T09:00"`, `"2026-12-10"` or `"09:00"`. `mode` picks the wheels, `minuteStep` the minute intervals, and `min`/`max` clamp the years. The keyboard, typing and form submission work as in any date field.',
      },
      h('Usage'),
      {
        type: 'code',
        title: 'reminder.svelte',
        code: `<script lang="ts">
  import { GlassDateReel } from '@crqch/liquid-glass-svelte'
  let value = $state<string | null>('2026-12-10T09:00')
</script>

<GlassDateReel bind:value minuteStep={5} aria-label="Reminder time" />`,
      },
      h('API reference'),
      {
        type: 'props',
        rows: [
          { name: 'value', type: 'string | null', description: 'The ISO value; supports `bind:value`.' },
          { name: 'defaultValue', type: 'string | null', description: 'The value it starts with when uncontrolled; now by default.' },
          { name: 'onValueChange', type: '(value, details) => void', description: 'Runs once a wheel comes to rest or the keyboard changes the value.' },
          { name: 'mode', type: "'date' | 'time' | 'datetime'", default: "'datetime'", description: 'Which wheels are shown.' },
          { name: 'min / max', type: 'string', description: 'The earliest and latest values, ISO.' },
          { name: 'hourCycle', type: '12 | 24', description: 'The clock; defaults to the locale\'s.' },
          { name: 'locale', type: 'string', description: 'The order, month names and AM/PM language.' },
          { name: 'minuteStep', type: '1 | 5 | 10 | 15 | 30', default: '1', description: 'Minutes between two entries of the minute wheel.' },
          { name: 'unavailable', type: 'GlassDateMatchers', description: 'Dates that cannot be chosen.' },
          { name: 'intro', type: 'boolean', default: 'true', description: 'Turn the wheels in one after another the first time.' },
          { name: 'controller', type: 'GlassDateReelController', description: 'Set the value from elsewhere; the wheels turn to it.' },
          { name: 'name / disabled / readOnly', type: 'string / boolean', description: 'Form submission and the field state.' },
        ],
      },
      h('Accessibility'),
      {
        type: 'list',
        items: [
          'A real form control: each wheel is a `role="listbox"` with `aria-activedescendant`; the field has a text input for typing.',
          'Arrow keys turn a wheel, Home and End jump, and typing a date parses as in any date field.',
          'The intro animation is skipped under reduced motion.',
        ],
      },
    ],
  },
  {
    slug: 'carousel',
    group: 'components',
    title: 'Carousel',
    name: 'GlassCarousel',
    description: 'A row of slides with the current one in the middle and its neighbours at the sides, smaller and dimmer; dragged, flicked or stepped through with glass buttons, over a pill of dots whose current one is a bar.',
    verb: 'Browse',
    signature: 'A row that bends at the sides, with the current slide in the middle.',
    hero: 'carousel-hero',
    blocks: [
      {
        type: 'when',
        use: [
          'A short visual sequence: photos, products, a tour.',
          'A set that is browsed with a finger as much as with a button.',
        ],
        avoid: [
          'Long lists: use a grid or a list.',
          'Two to five choices: use GlassTabs.',
        ],
      },
      { type: 'install' },
      {
        type: 'note',
        text: '`orientation="vertical"` turns the row into a column. `interval` adds a play/pause control and a progress bar; `loop` wraps the ends; `fade` and `bend` control the two edges. Slides can be `slides` + a `slide` snippet, or children directly.',
      },
      h('Usage'),
      {
        type: 'code',
        title: 'gallery.svelte',
        code: `<script lang="ts">
  import { GlassCarousel } from '@crqch/liquid-glass-svelte'
  import type { GlassCarouselSlide } from '@crqch/liquid-glass-svelte'

  const slides: GlassCarouselSlide[] = [
    { id: 'one', label: 'One' },
    { id: 'two', label: 'Two' },
    { id: 'three', label: 'Three' },
  ]
  let index = $state(0)
</script>

<GlassCarousel {slides} bind:index loop>
  {#snippet slide(item)}
    <div class="my-slide">{item.label}</div>
  {/snippet}
</GlassCarousel>`,
      },
      h('Examples'),
      { type: 'demo', id: 'carousel-vertical', title: 'Vertical' },
      p(
        'The vertical carousel takes its height from `height` (32rem by default) and its slide height from `slideSize`. The arrows, dots and drag axis all turn with it.',
      ),
      h('API reference'),
      {
        type: 'props',
        rows: [
          { name: 'slides / items', type: 'readonly Item[]', description: 'The slides; pair with the `slide` snippet.' },
          { name: 'slide', type: 'Snippet<[Item, number, state]>', description: 'Renders one slide; `state.active` and `state.inView` are given.' },
          { name: 'index', type: 'number', description: 'The active index; supports `bind:index`.' },
          { name: 'orientation', type: "'horizontal' | 'vertical'", default: "'horizontal'", description: 'The axis.' },
          { name: 'loop', type: 'boolean', default: 'false', description: 'Wrap the ends.' },
          { name: 'showControls / showDots', type: 'boolean', default: 'true', description: 'The round glass arrows and the dot pill.' },
          { name: 'interval / playing', type: 'number / boolean', description: 'Auto-advance and its play state.' },
          { name: 'slideSize / height', type: 'string', description: 'Slide width (or height) and the vertical carousel\'s height.' },
          { name: 'fade / bend', type: 'boolean | options', default: 'true / false', description: 'Fade and progressive blur at the ends; the WebGL2 lens on them.' },
          { name: 'material / tint', type: "'clear' | 'tinted' / number", default: "'clear'", description: 'The glass of the controls and the indicator pill.' },
        ],
      },
      h('Accessibility'),
      {
        type: 'list',
        items: [
          'A `role="region"` with an `aria-label`; the slides are a list, and the current one is marked.',
          'Arrow keys step, Home and End jump; the controls are real buttons with names.',
          'Auto-advance pauses on hover and focus, and does not run under reduced motion.',
        ],
      },
    ],
  },
  {
    slug: 'sweep',
    group: 'components',
    title: 'Sweep',
    name: 'sweepPage',
    description: 'A page that turns behind a wave of colour: the page leans in towards where the wave will come from while the work runs and is struck further in when it is done, a wave crosses the screen, and the next page is there behind it.',
    verb: 'Turn',
    signature: 'A page turn behind a wave that bends and blurs it.',
    hero: 'sweep-hero',
    blocks: [
      {
        type: 'when',
        use: [
          'A page change that follows one meaningful action: publish, pay, sign in, open the docs.',
          'A theme switch, where the new theme should arrive behind a colour.',
        ],
        avoid: [
          'Every navigation: the wave is a moment, not a default transition.',
          'Anything that can fail silently; an action that fails lets the page go without turning it.',
        ],
      },
      { type: 'install' },
      {
        type: 'note',
        text: '`sweepPage` runs inside a view transition: `work` is what the page waits on, and `change` is what turns the page, a navigation or a state update (the kit flushes it for you). `sweepFrom(element, from)` measures a control so the wave starts there. `pullPage` leans the page in towards a control as it is pulled.',
      },
      h('Usage'),
      {
        type: 'code',
        title: 'publish.svelte',
        code: `<script lang="ts">
  import { sweepFrom, sweepPage } from '@crqch/liquid-glass-svelte'

  async function publish(event: MouseEvent) {
    const started = sweepPage({
      ...sweepFrom(event.currentTarget as HTMLElement, 'center'),
      colors: ['#0b3fb8', '#0a6cff', '#5aa9ff', '#d6e9ff'],
      work: fetch('/api/publish', { method: 'POST' }),
      change: () => goto('/published'),
    })
    if (!started) goto('/published')
  }
</script>

<button onclick={publish}>Publish</button>`,
      },
      p(
        'Where no sweep can play (reduced motion, no WebGL, no view transitions) `sweepPage` returns `false`, and `change` still runs. That is the moment to navigate normally.',
      ),
      h('API reference'),
      {
        type: 'props',
        rows: [
          { name: 'from', type: "'top' | 'bottom' | 'left' | 'right' | 'center'", description: 'Where the wave comes from.' },
          { name: 'colors', type: 'string[] | null', description: 'The wave\'s colours; `null` uses the kit\'s palette.' },
          { name: 'tune', type: 'Partial<typeof SWEEP>', description: 'Numbers of the wave for this turn alone.' },
          { name: 'work', type: 'Promise<unknown>', description: 'What the page waits on while it leans in.' },
          { name: 'change', type: '() => unknown', description: 'What turns the page, run behind the wave.' },
          { name: 'under / at / keep / above', type: 'SweepOptions', description: 'What stays in front of the wave; the box it starts from.' },
          { name: 'sweepFrom(element, from)', type: 'SweepFrom', description: 'Measure a control so the wave opens from it.' },
          { name: 'pullPage(element, from)', type: '() => void', description: 'Lean the page in towards a control as it is pulled.' },
        ],
      },
      h('Accessibility'),
      p(
        'The wave is decorative and `aria-hidden`. Under reduced motion it does not play, and the page change is immediate. Focus is put on the new page after the turn.',
      ),
    ],
  },
]

/** Components whose page is ready to show, in docs-menu order. */
export const PAGES: DocPage[] = EVERY_PAGE

export const START_PAGES = PAGES.filter((page) => page.group === 'start')
export const COMPONENT_PAGES = PAGES.filter((page) => page.group === 'components')
export const CATALOG = COMPONENT_PAGES

export function pageBySlug(slug: string): DocPage | undefined {
  return PAGES.find((page) => page.slug === slug)
}

/** The component pages, with the neighbour links the article footer needs. */
export function neighbours(slug: string): { prev?: DocPage; next?: DocPage } {
  const i = PAGES.findIndex((page) => page.slug === slug)
  if (i < 0) return {}
  return { prev: PAGES[i - 1], next: PAGES[i + 1] }
}

/** Headings on a page, for the "On this page" rail. */
export function tocOf(page: DocPage): { id: string; label: string }[] {
  const items: { id: string; label: string }[] = []
  for (const block of page.blocks) {
    if (block.type === 'h') items.push({ id: anchor(block.text), label: block.text })
    if (block.type === 'install') items.push({ id: 'installation', label: 'Installation' })
  }
  return items
}

export const anchor = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
