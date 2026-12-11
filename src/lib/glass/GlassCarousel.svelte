<script module lang="ts">
// GlassCarousel — a row (or column) of slides you browse by dragging, flicking, trackpad swipe,
// the mouse wheel, arrow keys, or the liquid glass controls. The current slide sits in the middle;
// neighbours stay in view at the sides, smaller and dimmer the further they are.
// Svelte port of bilalgursen/liquid-glass (MIT).

import { drawDom } from './dom-snapshot'

export type GlassCarouselOrientation = 'horizontal' | 'vertical'

export type GlassCarouselSlide = {
  id?: string | number
  label?: string
  [key: string]: unknown
}

export type GlassCarouselFade = boolean | { edge?: string; blur?: number }

/** The look, in numbers (Arc UI's Carousel + Chánh Đại's Apple Carousel + HorizonX's Glass Edge Slider). */
export const CAROUSEL = {
  /** A slide one whole step from the middle: its scale and its opacity. Further ones stay there. */
  scale: 0.9,
  dim: 0.5,
  /** A dot and the current one's bar: their width (px), and how long and on what curve one becomes the other. */
  dot: 8,
  bar: 24,
  /** The same in a carousel narrower than `narrow` (px), where the controls are 32 px and not 48. */
  small: { dot: 6, bar: 18 },
  narrow: 420,
  morph: '400ms cubic-bezier(0.645, 0.045, 0.355, 1)',
  /** A press that moves less than this (px) is a tap: on a neighbour, it brings that slide to the middle. */
  slop: 6,
  /** The ends of the window, where the slides blur and fade. */
  edge: 'min(20cqw, 240px)',
  blur: 16,
  layers: 4,
  /** Thick glass on the window's two ends (`bend`). */
  bend: { push: 2, reach: 2, swell: 0.095, swellReach: 0.89, bow: 0.31, depth: 3.15, split: 1.255 },
  /** How long the slides go on being read after the last time they were seen to move (ms). */
  watch: 240,
  /** Critically damped spring omega (rad/s) for gliding to a target slide. */
  glide: 5,
  /** Snap spring omega (rad/s) after releasing a drag. */
  snap: 12,
} as const

export type GlassCarouselBend = boolean | Partial<{ [K in keyof typeof CAROUSEL.bend]: number }>

const BENT = 16
const MEET = 0.4
const GUTTER = 8

const BEND_VERTEX = `#version 300 es
in vec2 p;
void main(){gl_Position=vec4(p,0.,1.);}`

const BEND_FRAGMENT = `#version 300 es
precision highp float;
uniform vec2 uOrigin,uWindow,uAtlas,uCell;
uniform float uRatio,uCanvas,uDepth,uMeet,uPush,uReach,uSwell,uSwellReach,uBow,uCols,uSplit,uTurn;
uniform int uCount;
uniform vec4 uBox[${BENT}];
uniform vec2 uLook[${BENT}];
uniform sampler2D uPictures;
out vec4 o;
float fall(float d,float l){float e=exp(-uDepth/l);return max(0.,(exp(-d/l)-e)/(1.-e));}
vec4 slide(vec2 s,vec2 gx,vec2 gy){
for(int i=0;i<${BENT};i++){
if(i>=uCount)break;
vec4 b=uBox[i];
vec2 l=(s-b.xy)/b.zw;
if(abs(l.x)<1.&&abs(l.y)<1.){
float n=uLook[i].y;
vec2 cell=vec2(mod(n,uCols),floor(n/uCols))*(uCell+${GUTTER * 2}.)+${GUTTER}.;
vec2 k=uCell/(2.*b.zw)/uAtlas;
return textureGrad(uPictures,(cell+(l*.5+.5)*uCell)/uAtlas,gx*k,gy*k)*uLook[i].x;}}
return vec4(0.);}
vec2 turn(vec2 a){return uTurn>.5?a.yx:a;}
void main(){
vec2 at=turn(uOrigin+vec2(gl_FragCoord.x,uCanvas-gl_FragCoord.y)/uRatio);
float left=at.x,right=uWindow.x-at.x,mid=uWindow.y*.5;
float yn=clamp((at.y-mid)/(mid*1.3),-1.,1.);
float push=uPush*(1.+uBow*(1.-yn*yn))*(fall(left,uReach)-fall(right,uReach));
float swell=1.+uSwell*(fall(left,uSwellReach)+fall(right,uSwellReach));
vec2 s=turn(vec2(at.x+push,mid+(at.y-mid)/swell));
vec2 gx=dFdx(s),gy=dFdy(s);
vec4 c=slide(s,gx,gy);
if(uSplit>0.){
vec2 far=turn(vec2(push*uSplit,0.));
vec4 r=slide(s+far,gx,gy),b=slide(s-far,gx,gy);
if(c.a>0.)c=vec4(r.a>0.?r.r/r.a*c.a:c.r,c.g,b.a>0.?b.b/b.a*c.a:c.b,c.a);}
float m=clamp((min(left,right)-uDepth)/max(uMeet-uDepth,1.),0.,1.);
c*=(1.-m)/max(1.-c.a*m,1e-4);
o=c;}`

type BentSlide = { x: number; y: number; w: number; h: number; scale: number; opacity: number }

const BEND_UNIFORMS = [
  'uOrigin',
  'uWindow',
  'uAtlas',
  'uCell',
  'uRatio',
  'uCanvas',
  'uDepth',
  'uMeet',
  'uPush',
  'uReach',
  'uSwell',
  'uSwellReach',
  'uBow',
  'uSplit',
  'uTurn',
  'uCols',
  'uCount',
  'uBox',
  'uLook',
] as const

function buildBend(gl: WebGL2RenderingContext) {
  const program = gl.createProgram()
  if (!program) return null
  for (const [type, source] of [
    [gl.VERTEX_SHADER, BEND_VERTEX],
    [gl.FRAGMENT_SHADER, BEND_FRAGMENT],
  ] as const) {
    const shader = gl.createShader(type)
    if (!shader) {
      gl.deleteProgram(program)
      return null
    }
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }
  gl.linkProgram(program)
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program)
    return null
  }
  gl.useProgram(program)
  const buffer = gl.createBuffer()
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  gl.bindAttribLocation(program, 0, 'p')
  const loc = gl.getAttribLocation(program, 'p')
  if (loc >= 0) {
    gl.enableVertexAttribArray(loc)
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
  }
  const texture = gl.createTexture()
  gl.bindTexture(gl.TEXTURE_2D, texture)
  gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
  const at = {} as Record<(typeof BEND_UNIFORMS)[number], WebGLUniformLocation | null>
  for (const name of BEND_UNIFORMS) at[name] = gl.getUniformLocation(program, name)
  return { program, buffer, texture, at }
}

const handBack = (e: Event) => e.preventDefault()

function createBend(
  frame: HTMLElement,
  viewport: HTMLElement,
  canvases: HTMLCanvasElement[],
  tuned: () => { push: number; reach: number; swell: number; swellReach: number; bow: number; depth: number; split: number },
  again: () => void,
  onReady: (ready: boolean) => void,
  vertical: boolean,
) {
  const sheet = document.createElement('canvas')
  const pen = sheet.getContext('2d')
  if (!pen) return null
  const sides: { canvas: HTMLCanvasElement; gl: WebGL2RenderingContext; made: ReturnType<typeof buildBend>; version: number }[] = []

  const free = () => {
    for (const { canvas, gl, made } of sides) {
      if (made) {
        gl.deleteProgram(made.program)
        gl.deleteBuffer(made.buffer)
        gl.deleteTexture(made.texture)
      }
      if (!canvas.isConnected) gl.getExtension('WEBGL_lose_context')?.loseContext()
    }
  }

  for (const canvas of canvases) {
    const gl = canvas.getContext('webgl2', { premultipliedAlpha: true, antialias: false })
    if (!gl) {
      free()
      return null
    }
    canvas.addEventListener('webglcontextlost', handBack)
    const made = gl.isContextLost() ? null : buildBend(gl)
    sides.push({ canvas, gl, made, version: -1 })
    if (!made && !gl.isContextLost()) {
      free()
      return null
    }
  }

  let ratio = 1
  let cell = { w: 0, h: 0 }
  let cols = 1
  let version = 0
  let stale = true
  let depth = 0
  let room2 = 0
  let ready = false
  let dead = false

  const late = () => {
    if (dead) return
    stale = true
    again()
  }

  const picture = (items: HTMLElement[]) => {
    const first = items[0].getBoundingClientRect()
    ratio = Math.min(2, window.devicePixelRatio || 1)
    cell = { w: Math.ceil(first.width * ratio), h: Math.ceil(first.height * ratio) }
    if (!cell.w || !cell.h) return false
    cols = Math.max(1, Math.min(items.length, Math.floor(4096 / (cell.w + GUTTER * 2))))
    sheet.width = cols * (cell.w + GUTTER * 2)
    sheet.height = Math.ceil(items.length / cols) * (cell.h + GUTTER * 2)
    items.forEach((item, i) => {
      const face = item.firstElementChild as HTMLElement | null
      const was = face ? [face.style.scale, face.style.opacity, face.style.translate] : null
      if (face) [face.style.scale, face.style.opacity, face.style.translate] = ['1', '1', 'none']
      const x = (i % cols) * (cell.w + GUTTER * 2) + GUTTER
      const y = Math.floor(i / cols) * (cell.h + GUTTER * 2) + GUTTER
      pen.save()
      pen.setTransform(1, 0, 0, 1, 0, 0)
      pen.beginPath()
      pen.rect(x, y, cell.w, cell.h)
      pen.clip()
      pen.setTransform(ratio, 0, 0, ratio, x, y)
      drawDom(pen, item, { origin: item.getBoundingClientRect(), onStale: late })
      pen.restore()
      if (face && was) [face.style.scale, face.style.opacity, face.style.translate] = was
    })
    version++
    stale = false
    return true
  }

  const show = (on: boolean) => {
    if (on === ready) return
    ready = on
    onReady(on)
  }

  const gone = () => {
    for (const side of sides) if (side.gl.isContextLost()) side.made = null
    show(false)
  }
  const back = () => {
    for (const side of sides) {
      if (side.made || side.gl.isContextLost()) continue
      side.made = buildBend(side.gl)
      side.version = -1
    }
    stale = true
    again()
  }
  for (const { canvas } of sides) {
    canvas.addEventListener('webglcontextlost', gone)
    canvas.addEventListener('webglcontextrestored', back)
  }

  const paint = (items: HTMLElement[], slides: BentSlide[]) => {
    if (dead || sides.some((side) => !side.made)) return false
    if (!items.length || items.length > BENT) return false
    const box = viewport.getBoundingClientRect()
    const outer = frame.getBoundingClientRect()
    const slide = slides[0]
    const [along, across, length] = vertical ? [box.height, box.width, slide?.h] : [box.width, box.height, slide?.w]
    if (!along || !length) return false
    if (stale && !picture(items)) return false
    const { push, reach, swell, swellReach, bow, depth: reaches, split } = tuned()
    const full = Math.max(1, reach * reaches * length)
    const room = Math.max(0, Math.floor((along - length) / 2))
    const now = Math.min(Math.round(full), room)
    if (now < 8) return false
    const bent = Math.round(now * (1 - MEET))
    const by = bent / full
    const pad = Math.max(16, Math.ceil((across * swell) / 2) + 2)
    if (now !== depth || pad !== room2 || !ready) {
      depth = now
      room2 = pad
      frame.style.setProperty('--glass-carousel-bend', `${bent}px`)
      frame.style.setProperty('--glass-carousel-meet', `${now}px`)
      frame.style.setProperty('--glass-carousel-pad', `${pad}px`)
    }
    sides.forEach((side, n) => {
      const { canvas, gl, made } = side
      if (!made) return
      const { at } = made
      const deep = Math.round(now * ratio)
      const wide = Math.round((across + pad * 2) * ratio)
      const [w, h] = vertical ? [wide, deep] : [deep, wide]
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w
        canvas.height = h
        canvas.style.width = `${w / ratio}px`
        canvas.style.height = `${h / ratio}px`
      }
      gl.viewport(0, 0, w, h)
      const x = n === 0 ? 0 : along - now
      const [left, top] = vertical ? [-pad, x] : [x, -pad]
      canvas.style.left = `${box.left - outer.left + left}px`
      canvas.style.top = `${box.top - outer.top + top}px`
      if (side.version !== version) {
        side.version = version
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, sheet)
        gl.generateMipmap(gl.TEXTURE_2D)
      }
      gl.uniform2f(at.uOrigin, left, top)
      gl.uniform2f(at.uWindow, along, across)
      gl.uniform1f(at.uTurn, vertical ? 1 : 0)
      gl.uniform2f(at.uAtlas, sheet.width, sheet.height)
      gl.uniform2f(at.uCell, cell.w, cell.h)
      gl.uniform1f(at.uRatio, ratio)
      gl.uniform1f(at.uCanvas, h)
      gl.uniform1f(at.uDepth, bent)
      gl.uniform1f(at.uMeet, now)
      gl.uniform1f(at.uPush, push * length * by)
      gl.uniform1f(at.uReach, reach * length * by)
      gl.uniform1f(at.uSwell, swell)
      gl.uniform1f(at.uSwellReach, swellReach * length * by)
      gl.uniform1f(at.uBow, bow)
      gl.uniform1f(at.uSplit, split)
      gl.uniform1f(at.uCols, cols)
      gl.uniform1i(at.uCount, slides.length)
      gl.uniform4fv(
        at.uBox,
        slides.flatMap((b) => [b.x + b.w / 2 - box.left, b.y + b.h / 2 - box.top, (b.w * b.scale) / 2, (b.h * b.scale) / 2]),
      )
      gl.uniform2fv(
        at.uLook,
        slides.flatMap((b, i) => [b.opacity, i]),
      )
      gl.clearColor(0, 0, 0, 0)
      gl.clear(gl.COLOR_BUFFER_BIT)
      gl.drawArrays(gl.TRIANGLES, 0, 3)
    })
    return true
  }

  return {
    retake: () => (stale = true),
    draw(items: HTMLElement[], slides: BentSlide[]) {
      const drawn = paint(items, slides)
      show(drawn)
      return drawn
    },
    remove() {
      show(false)
      dead = true
      for (const { canvas } of sides) {
        canvas.removeEventListener('webglcontextlost', gone)
        canvas.removeEventListener('webglcontextrestored', back)
      }
      free()
    },
  }
}

/** Critically damped spring step toward `0` from `(x, v)` over `dt` seconds. */
function easeSpring(x: number, v: number, omega: number, dt: number): [number, number] {
  const c = v + omega * x
  const fall = Math.exp(-omega * dt)
  return [(x + c * dt) * fall, (v - omega * c * dt) * fall]
}
</script>

<script lang="ts" generics="T = GlassCarouselSlide">
import { untrack } from 'svelte'
import type { Snippet } from 'svelte'
import GlassButton from './GlassButton.svelte'
import GlassLayer, { type GlassMaterial } from './GlassLayer.svelte'
import { clamp } from './engine'

export type GlassCarouselProps<Item = GlassCarouselSlide> = {
  /** Current active slide index (0-based). Supports `bind:index`. */
  index?: number
  /** Called whenever the active slide index changes. */
  onIndexChange?: (index: number) => void
  /** Array of slide items to render. */
  slides?: readonly Item[]
  /** Alias for `slides`. */
  items?: readonly Item[]
  /** Snippet used to render each item from `slides` / `items`. */
  slide?: Snippet<[Item, number, { active: boolean; inView: boolean }]>
  /** Alternative to `slides` + `slide`: pass slide elements directly as children. */
  children?: Snippet
  /** Carousel axis: `horizontal` (default) or `vertical`. */
  orientation?: GlassCarouselOrientation
  /** Wrap around from the last slide to the first and vice versa. */
  loop?: boolean
  /** Show previous/next liquid glass navigation buttons (default `true`). */
  showControls?: boolean
  /** Show liquid glass dot/bar indicators (default `true`). */
  showDots?: boolean
  /** Alias for `showDots`. */
  showIndicators?: boolean
  /** Auto-advance interval in ms. Setting it enables the play/pause button and progress bar. */
  interval?: number
  /** Controlled / bindable playing state when `interval` is used. */
  playing?: boolean
  /** Start playing automatically when `interval` is set. */
  defaultPlaying?: boolean
  /** Slide width (horizontal) or height (vertical) as a CSS length. */
  slideSize?: string
  /** Height of a vertical carousel as a CSS length (default `32rem`). */
  height?: string
  /** Fade & progressive blur at the two ends (default `true`). */
  fade?: GlassCarouselFade
  /** Thick WebGL2 glass lens on the window's two ends (default `false`). */
  bend?: GlassCarouselBend
  /** Glass material for controls and indicator pill: `clear` (default) or `tinted`. */
  material?: GlassMaterial
  /** Clear glass tint opacity (0–1). */
  tint?: number
  /** Disable interaction. */
  disabled?: boolean
  /** Accessible label for the carousel region. */
  'aria-label'?: string
  /** Label formatter for indicator dots (default `Slide 1`, `Slide 2`...). */
  indicatorLabel?: (slideNumber: number) => string
  class?: string
  style?: string
  [key: string]: unknown
}

let {
  index = $bindable(0),
  onIndexChange,
  slides: slidesProp,
  items: itemsProp,
  slide,
  children,
  orientation = 'horizontal',
  loop = false,
  showControls = true,
  showDots,
  showIndicators,
  interval,
  playing = $bindable<boolean | undefined>(undefined),
  defaultPlaying = false,
  slideSize,
  height = '32rem',
  fade = true,
  bend = false,
  material = 'clear',
  tint,
  disabled = false,
  'aria-label': ariaLabel = 'Carousel',
  indicatorLabel = (n: number) => `Slide ${n}`,
  class: className = '',
  style = '',
  ...rest
}: GlassCarouselProps<T> = $props()

const vertical = $derived(orientation === 'vertical')
const resolvedSlides = $derived((slidesProp ?? itemsProp ?? []) as readonly T[])
const hasIndicators = $derived(showDots ?? showIndicators ?? true)
const rotates = $derived(interval !== undefined || playing !== undefined || defaultPlaying)

const resolvedSlideSize = $derived(slideSize ?? (vertical ? 'min(60cqh, 308px)' : 'min(72cqw, 308px)'))
const ends = $derived(fade && typeof fade === 'object' ? fade : null)
const edge = $derived(ends?.edge || (vertical ? CAROUSEL.edge.replace(/cqw/g, 'cqh') : CAROUSEL.edge))
const blurPx = $derived(typeof ends?.blur === 'number' ? Math.max(0, ends.blur) : CAROUSEL.blur)
const isBent = $derived(!!bend)
const tunedBend = $derived(typeof bend === 'object' ? { ...CAROUSEL.bend, ...bend } : CAROUSEL.bend)

const padExpr = $derived(isBent ? 'var(--glass-carousel-pad, 1rem)' : '1rem')
const roomExpr = $derived(fade && blurPx > 0 ? `max(${padExpr}, ${Math.ceil(blurPx * 2.5)}px)` : padExpr)
const isRoomy = $derived(!!fade || isBent)

const fadeMask = $derived(
  fade
    ? `linear-gradient(to ${vertical ? 'bottom' : 'right'}, transparent, black ${edge}, black calc(100% - ${edge}), transparent)`
    : undefined,
)

let rootEl: HTMLDivElement | undefined = $state()
let frameEl: HTMLDivElement | undefined = $state()
let viewportEl: HTMLDivElement | undefined = $state()
let contentEl: HTMLDivElement | undefined = $state()
let pillEl: HTMLDivElement | undefined = $state()
let startCanvasEl: HTMLCanvasElement | undefined = $state()
let endCanvasEl: HTMLCanvasElement | undefined = $state()

let childSlideCount = $state(0)
const slideCount = $derived(resolvedSlides.length || childSlideCount)

let internalPlaying = $state(false)
$effect.pre(() => {
  if (playing === undefined && defaultPlaying) internalPlaying = true
})
const isPlaying = $derived(playing !== undefined ? playing : internalPlaying)

let hoverPaused = $state(false)
let focusPaused = $state(false)
let hiddenPaused = $state(false)
const isPaused = $derived(isPlaying && (hoverPaused || focusPaused || hiddenPaused))

let dragging = $state(false)
let bentReady = $state(false)
let pillWide = $state(48)

const dotButtons = new Map<number, HTMLButtonElement>()
function registerDot(node: HTMLButtonElement, i: number) {
  dotButtons.set(i, node)
  return {
    update(next: number) {
      if (next !== i) {
        if (dotButtons.get(i) === node) dotButtons.delete(i)
        i = next
        dotButtons.set(i, node)
      }
    },
    destroy() {
      if (dotButtons.get(i) === node) dotButtons.delete(i)
    },
  }
}

function getSlideKey(item: T, i: number): string | number {
  if (item && typeof item === 'object' && 'id' in item) {
    const id = (item as GlassCarouselSlide).id
    if (typeof id === 'string' || typeof id === 'number') return id
  }
  return i
}

// Imperative scroll / spring controller shared with effects
let navigateTo: ((target: number, instant?: boolean) => void) | null = null
let retakeGlass: (() => void) | null = null

function setSlideIndex(next: number, instant = false) {
  if (disabled || slideCount <= 0) return
  const wrapped = loop ? ((next % slideCount) + slideCount) % slideCount : clamp(next, 0, slideCount - 1)
  if (wrapped !== index) {
    index = wrapped
    onIndexChange?.(wrapped)
  }
  navigateTo?.(wrapped, instant)
}

function togglePlay() {
  if (disabled) return
  const next = !isPlaying
  if (playing !== undefined) playing = next
  else internalPlaying = next
}

function prevSlide() {
  if (disabled || slideCount <= 0) return
  if (!loop && index <= 0) return
  setSlideIndex(index - 1)
}

function nextSlide() {
  if (disabled || slideCount <= 0) return
  if (!loop && index >= slideCount - 1) return
  setSlideIndex(index + 1)
}

function handleDotKeyDown(e: KeyboardEvent, i: number) {
  if (disabled || slideCount <= 0) return
  const prevKey = vertical ? 'ArrowUp' : 'ArrowLeft'
  const nextKey = vertical ? 'ArrowDown' : 'ArrowRight'
  let target: number | null = null
  if (e.key === prevKey) target = (i - 1 + slideCount) % slideCount
  else if (e.key === nextKey) target = (i + 1) % slideCount
  else if (e.key === 'Home') target = 0
  else if (e.key === 'End') target = slideCount - 1

  if (target === null) return
  e.preventDefault()
  e.stopPropagation()
  dotButtons.get(target)?.focus()
  setSlideIndex(target)
}

// Measure vertical pill width so GlassLayer shades it as a 48px (or 32px) pill
$effect(() => {
  const el = pillEl
  if (!vertical || !el) return
  const read = () => {
    pillWide = el.offsetWidth || 48
  }
  read()
  const ro = new ResizeObserver(read)
  ro.observe(el)
  return () => ro.disconnect()
})

// Autoplay timer & document visibility pause
$effect(() => {
  if (!isPlaying || isPaused || !interval || interval <= 0 || slideCount <= 1 || disabled) return
  const id = window.setInterval(() => {
    if (loop) setSlideIndex(index + 1)
    else if (index < slideCount - 1) setSlideIndex(index + 1)
    else setSlideIndex(0)
  }, interval)
  return () => window.clearInterval(id)
})

$effect(() => {
  if (!rotates) return
  const onVis = () => {
    hiddenPaused = document.hidden
  }
  document.addEventListener('visibilitychange', onVis)
  return () => document.removeEventListener('visibilitychange', onVis)
})

// Core physics, pointer drag with momentum & snapping, keyboard nav, scale/dim & WebGL2 bend
$effect(() => {
  const root = rootEl
  const viewport = viewportEl
  const content = contentEl
  const frame = frameEl
  if (!root || !viewport || !content) return

  const isVert = vertical
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
  let live = true
  let rafId = 0
  let watchUntil = 0
  let scrollSettleTimer = 0
  let programmatic = false

  // Spring state for scroll position & face glide
  let springActive = false
  let targetScroll = 0
  let scrollPos = 0
  let scrollVel = 0
  let springOmega: number = CAROUSEL.glide
  let lastTime = 0

  // Pointer drag state
  let pointerId = -1
  let downPoint: { x: number; y: number } | null = null
  let startScroll = 0
  let didDrag = false
  let pullOffset = 0
  let wheelAt = 0
  const samples: { t: number; pos: number }[] = []

  const getSlides = () => Array.from(content.children).filter((el): el is HTMLElement => el instanceof HTMLElement)

  const syncChildCount = () => {
    const count = getSlides().length
    if (count !== childSlideCount) childSlideCount = count
  }
  syncChildCount()

  const getScroll = () => (isVert ? viewport.scrollTop : viewport.scrollLeft)
  const setScroll = (val: number) => {
    if (isVert) viewport.scrollTop = val
    else viewport.scrollLeft = val
  }
  const getMaxScroll = () => (isVert ? Math.max(0, viewport.scrollHeight - viewport.clientHeight) : Math.max(0, viewport.scrollWidth - viewport.clientWidth))

  const snapOffsetOf = (i: number): number => {
    const items = getSlides()
    const el = items[i]
    if (!el) return 0
    const vRect = viewport.getBoundingClientRect()
    const eRect = el.getBoundingClientRect()
    const current = getScroll()
    if (isVert) {
      return current + (eRect.top + eRect.height / 2) - (vRect.top + vRect.height / 2)
    }
    return current + (eRect.left + eRect.width / 2) - (vRect.left + vRect.width / 2)
  }

  const nearestIndexAt = (scrollValue: number): number => {
    const items = getSlides()
    if (!items.length) return 0
    const delta = scrollValue - getScroll()
    const vRect = viewport.getBoundingClientRect()
    const middle = isVert ? vRect.top + vRect.height / 2 : vRect.left + vRect.width / 2
    let best = 0
    let bestDist = Infinity
    items.forEach((item, i) => {
      const r = item.getBoundingClientRect()
      const center = (isVert ? r.top + r.height / 2 : r.left + r.width / 2) - delta
      const d = Math.abs(center - middle)
      if (d < bestDist) {
        bestDist = d
        best = i
      }
    })
    return best
  }

  const glass =
    isBent && frame && startCanvasEl && endCanvasEl
      ? createBend(
          frame,
          viewport,
          [startCanvasEl, endCanvasEl],
          () => tunedBend,
          () => touch(),
          (ready) => {
            bentReady = ready
          },
          isVert,
        )
      : null

  retakeGlass = () => {
    glass?.retake()
    touch()
  }

  const place = () => {
    const items = getSlides()
    if (!items.length) return
    const box = viewport.getBoundingClientRect()
    if (!(isVert ? box.height : box.width)) return
    const middle = isVert ? box.top + box.height / 2 : box.left + box.width / 2
    const gaps = getComputedStyle(content)
    const between = parseFloat(isVert ? gaps.rowGap : gaps.columnGap) || 0
    const boxes = items.map((item) => item.getBoundingClientRect())
    const bent: BentSlide[] = boxes.map((r) => {
      const [from, size] = isVert ? [r.top, r.height] : [r.left, r.width]
      const far = Math.min(1, Math.abs(from + size / 2 - middle) / (size + between || 1))
      return {
        x: r.left,
        y: r.top,
        w: r.width,
        h: r.height,
        scale: 1 - (1 - CAROUSEL.scale) * far,
        opacity: 1 - (1 - CAROUSEL.dim) * far,
      }
    })
    items.forEach((item, i) => {
      const face = (item.firstElementChild as HTMLElement | null) ?? item
      face.style.scale = bent[i].scale.toFixed(4)
      face.style.opacity = bent[i].opacity.toFixed(4)
    })
    glass?.draw(items, bent)
  }

  const step = () => {
    const now = performance.now()
    if (springActive) {
      const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016
      lastTime = now
      const diff = scrollPos - targetScroll
      const [nextDiff, nextVel] = easeSpring(diff, scrollVel, springOmega, dt)
      scrollPos = targetScroll + nextDiff
      scrollVel = nextVel
      programmatic = true
      setScroll(scrollPos)
      requestAnimationFrame(() => {
        programmatic = false
      })
      if (Math.abs(nextDiff) < 0.35 && Math.abs(nextVel) < 4) {
        springActive = false
        lastTime = 0
        programmatic = true
        setScroll(targetScroll)
        requestAnimationFrame(() => {
          programmatic = false
        })
      }
    } else if (pullOffset !== 0 && !dragging) {
      const dt = lastTime ? Math.min(0.05, (now - lastTime) / 1000) : 0.016
      lastTime = now
      const [nextPull] = easeSpring(pullOffset, 0, CAROUSEL.snap, dt)
      pullOffset = Math.abs(nextPull) < 0.25 ? 0 : nextPull
      content.style.translate = pullOffset ? (isVert ? `0 ${pullOffset.toFixed(2)}px` : `${pullOffset.toFixed(2)}px 0`) : ''
      if (pullOffset === 0) lastTime = 0
    } else {
      lastTime = 0
    }

    place()
    if (now < watchUntil || springActive || pullOffset !== 0) {
      rafId = requestAnimationFrame(step)
    } else {
      rafId = 0
    }
  }

  const touch = () => {
    if (!live) return
    watchUntil = performance.now() + CAROUSEL.watch
    if (!rafId) rafId = requestAnimationFrame(step)
  }

  navigateTo = (target: number, instant = false) => {
    const goal = snapOffsetOf(target)
    if (instant || reduced.matches) {
      springActive = false
      scrollVel = 0
      scrollPos = goal
      programmatic = true
      setScroll(goal)
      requestAnimationFrame(() => {
        programmatic = false
      })
      place()
      return
    }
    targetScroll = goal
    scrollPos = getScroll()
    springOmega = CAROUSEL.glide
    springActive = true
    lastTime = performance.now()
    touch()
  }

  const onPointerDown = (e: PointerEvent) => {
    if (disabled || e.button !== 0) return
    pointerId = e.pointerId
    downPoint = { x: e.clientX, y: e.clientY }
    startScroll = getScroll()
    didDrag = false
    springActive = false
    scrollVel = 0
    samples.length = 0
    samples.push({ t: performance.now(), pos: isVert ? e.clientY : e.clientX })
    dragging = true
    try {
      viewport.setPointerCapture(e.pointerId)
    } catch {
      // Ignore capture errors on synthetic events
    }
    touch()
  }

  const onPointerMove = (e: PointerEvent) => {
    if (!dragging || e.pointerId !== pointerId || !downPoint) return
    const dx = e.clientX - downPoint.x
    const dy = e.clientY - downPoint.y
    const delta = isVert ? dy : dx
    if (!didDrag && Math.hypot(dx, dy) > CAROUSEL.slop) {
      didDrag = true
    }
    if (!didDrag) return

    const now = performance.now()
    const pointerPos = isVert ? e.clientY : e.clientX
    samples.push({ t: now, pos: pointerPos })
    while (samples.length > 2 && now - samples[0].t > 120) samples.shift()

    const max = getMaxScroll()
    const raw = startScroll - delta
    if (raw < 0) {
      setScroll(0)
      pullOffset = -raw * 0.35
      content.style.translate = isVert ? `0 ${pullOffset.toFixed(2)}px` : `${pullOffset.toFixed(2)}px 0`
    } else if (raw > max) {
      setScroll(max)
      pullOffset = -(raw - max) * 0.35
      content.style.translate = isVert ? `0 ${pullOffset.toFixed(2)}px` : `${pullOffset.toFixed(2)}px 0`
    } else {
      pullOffset = 0
      content.style.translate = ''
      setScroll(raw)
    }
    place()
    touch()
  }

  const finishDrag = (e: PointerEvent) => {
    if (!dragging || e.pointerId !== pointerId) return
    dragging = false
    pointerId = -1
    try {
      if (viewport.hasPointerCapture(e.pointerId)) viewport.releasePointerCapture(e.pointerId)
    } catch {
      // Ignore
    }

    if (!didDrag) {
      // Tap on a neighbour slide brings it to the middle
      const items = getSlides()
      const hit = items.findIndex((item) => {
        const r = item.getBoundingClientRect()
        return isVert ? e.clientY >= r.top && e.clientY <= r.bottom : e.clientX >= r.left && e.clientX <= r.right
      })
      downPoint = null
      if (hit >= 0 && hit !== index) setSlideIndex(hit)
      touch()
      return
    }

    downPoint = null
    const now = performance.now()
    const recent = samples.filter((s) => now - s.t <= 120)
    let velocity = 0
    if (recent.length >= 2) {
      const first = recent[0]
      const last = recent[recent.length - 1]
      const dt = (last.t - first.t) / 1000
      if (dt > 0.005) velocity = (last.pos - first.pos) / dt
    }

    const items = getSlides()
    const count = items.length
    if (!count) return

    const current = getScroll()
    const max = getMaxScroll()
    const projected = current - velocity * 0.18
    let target = nearestIndexAt(clamp(projected, 0, max))

    // Handle loop wrap when flicked past either end
    if (loop) {
      if (current <= 2 && velocity > 280) target = count - 1
      else if (current >= max - 2 && velocity < -280) target = 0
    }
    // Ensure a brisk flick advances at least one slide if projection stayed on current
    if (target === index && Math.abs(velocity) > 320) {
      const dir = velocity < 0 ? 1 : -1
      target = loop ? (index + dir + count) % count : clamp(index + dir, 0, count - 1)
    }

    if (target !== index) {
      index = target
      onIndexChange?.(target)
    }

    if (reduced.matches) {
      pullOffset = 0
      content.style.translate = ''
      setScroll(snapOffsetOf(target))
      place()
    } else {
      targetScroll = snapOffsetOf(target)
      scrollPos = current
      scrollVel = -velocity
      springOmega = CAROUSEL.snap
      springActive = true
      lastTime = now
      touch()
    }
  }

  const onScroll = () => {
    place()
    touch()
    if (programmatic || dragging || springActive) return
    window.clearTimeout(scrollSettleTimer)
    scrollSettleTimer = window.setTimeout(() => {
      if (dragging || springActive) return
      const nearest = nearestIndexAt(getScroll())
      if (nearest !== index) {
        index = nearest
        onIndexChange?.(nearest)
      }
      navigateTo?.(nearest, reduced.matches)
    }, 120)
  }

  // A mouse wheel, or a two-finger scroll that is more up/down than sideways, steps the row.
  // (A horizontal trackpad swipe is the browser's own scroll, and the listener above snaps it.)
  const onWheel = (e: WheelEvent) => {
    if (disabled || vertical || dragging || slideCount <= 1) return
    if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return
    if (e.ctrlKey || Math.abs(e.deltaY) < (e.deltaMode === 0 ? 4 : 1)) return
    const dir = e.deltaY > 0 ? 1 : -1
    const next = loop ? (index + dir + slideCount) % slideCount : index + dir
    // At the end of a plain row, let the wheel carry on into the page.
    if (!loop && (next < 0 || next >= slideCount)) return
    const now = performance.now()
    // One slide per gesture; keep the page still while the row glides there.
    e.preventDefault()
    if (now < wheelAt) return
    wheelAt = now + 260
    setSlideIndex(next)
  }

  const onKeyDown = (e: KeyboardEvent) => {
    if (disabled) return
    const targetEl = e.target as HTMLElement | null
    if (targetEl && (targetEl.tagName === 'INPUT' || targetEl.tagName === 'TEXTAREA' || targetEl.isContentEditable)) return
    if (targetEl?.closest('[role="tablist"]')) return

    const prevKey = isVert ? 'ArrowUp' : 'ArrowLeft'
    const nextKey = isVert ? 'ArrowDown' : 'ArrowRight'
    if (e.key === prevKey) {
      e.preventDefault()
      prevSlide()
    } else if (e.key === nextKey) {
      e.preventDefault()
      nextSlide()
    } else if (e.key === 'Home') {
      e.preventDefault()
      setSlideIndex(0)
    } else if (e.key === 'End') {
      e.preventDefault()
      setSlideIndex(slideCount - 1)
    }
  }

  viewport.addEventListener('scroll', onScroll, { passive: true })
  viewport.addEventListener('wheel', onWheel, { passive: false })
  viewport.addEventListener('pointerdown', onPointerDown)
  viewport.addEventListener('pointermove', onPointerMove)
  viewport.addEventListener('pointerup', finishDrag)
  viewport.addEventListener('pointercancel', finishDrag)
  root.addEventListener('keydown', onKeyDown)

  const grown = new MutationObserver(() => {
    syncChildCount()
    glass?.retake()
    touch()
  })
  grown.observe(content, { childList: true, subtree: true })

  let prevSize = `${viewport.clientWidth} ${viewport.clientHeight}`
  const sized = new ResizeObserver(() => {
    const nextSize = `${viewport.clientWidth} ${viewport.clientHeight}`
    if (nextSize === prevSize) return
    prevSize = nextSize
    glass?.retake()
    setScroll(snapOffsetOf(index))
    place()
    touch()
  })
  sized.observe(viewport)

  // Initial placement on mount. The index is read untracked: a click that changes it must not
  // run this whole effect again, which would set the scroll straight to the new slide (a flash)
  // instead of letting `navigateTo` glide there.
  const initialGoal = untrack(() => snapOffsetOf(index))
  programmatic = true
  setScroll(initialGoal)
  requestAnimationFrame(() => {
    programmatic = false
    place()
  })

  return () => {
    live = false
    navigateTo = null
    retakeGlass = null
    cancelAnimationFrame(rafId)
    window.clearTimeout(scrollSettleTimer)
    viewport.removeEventListener('scroll', onScroll)
    viewport.removeEventListener('wheel', onWheel)
    viewport.removeEventListener('pointerdown', onPointerDown)
    viewport.removeEventListener('pointermove', onPointerMove)
    viewport.removeEventListener('pointerup', finishDrag)
    viewport.removeEventListener('pointercancel', finishDrag)
    root.removeEventListener('keydown', onKeyDown)
    grown.disconnect()
    sized.disconnect()
    glass?.remove()
  }
})

// Sync external `bind:index` changes
let lastSyncedIndex = index
$effect(() => {
  const current = index
  if (current !== lastSyncedIndex) {
    lastSyncedIndex = current
    navigateTo?.(current)
  }
})

// Retake bend atlas when bend tuning changes
$effect(() => {
  if (!isBent) return
  void tunedBend
  retakeGlass?.()
})
</script>

<div
  bind:this={rootEl}
  role="region"
  aria-roledescription="carousel"
  aria-label={ariaLabel}
  data-glass-carousel=""
  data-orientation={orientation}
  data-playing={isPlaying ? '' : undefined}
  data-paused={isPaused ? '' : undefined}
  class="lg-carousel {vertical ? 'lg-carousel--vertical' : 'lg-carousel--horizontal'} {className}"
  style="{vertical ? `height: ${height};` : ''} --glass-carousel-slide: {resolvedSlideSize}; {interval !== undefined ? `--carousel-interval: ${interval}ms;` : ''} {style}"
  onmouseenter={() => {
    if (rotates) hoverPaused = true
  }}
  onmouseleave={() => {
    hoverPaused = false
  }}
  onfocusin={() => {
    if (rotates) focusPaused = true
  }}
  onfocusout={() => {
    focusPaused = false
  }}
  {...rest}
>
  <div
    bind:this={frameEl}
    data-glass-carousel-frame=""
    data-glass-carousel-bent={bentReady ? '' : undefined}
    class="lg-carousel__frame {isRoomy ? 'lg-carousel__frame--roomy' : ''}"
    style={isRoomy
      ? `${fadeMask ? `mask-image: ${fadeMask}; -webkit-mask-image: ${fadeMask};` : ''} ${
          vertical
            ? `margin-inline: calc(${roomExpr} * -1); padding-inline: ${roomExpr};`
            : `margin-block: calc(${roomExpr} * -1); padding-block: ${roomExpr};`
        }`
      : undefined}
  >
    <!-- svelte-ignore a11y_no_noninteractive_tabindex -->
    <div
      bind:this={viewportEl}
      tabindex="0"
      aria-label="{ariaLabel} slides"
      data-glass-carousel-window={isBent ? '' : undefined}
      data-orientation={orientation}
      data-dragging={dragging ? '' : undefined}
      class="lg-carousel__viewport"
    >
      <div bind:this={contentEl} class="lg-carousel__content">
        {#if resolvedSlides.length > 0}
          {#each resolvedSlides as item, i (getSlideKey(item, i))}
            <div
              role="group"
              aria-roledescription="slide"
              aria-label="{i + 1} of {slideCount}"
              data-glass-carousel-item=""
              data-active={i === index ? '' : undefined}
              class="lg-carousel__item"
            >
              <div data-glass-carousel-face="" class="lg-carousel__face">
                {#if slide}
                  {@render slide(item, i, { active: i === index, inView: Math.abs(i - index) <= 1 })}
                {:else if typeof item === 'string' || typeof item === 'number'}
                  <div class="lg-carousel__default-slide">{item}</div>
                {:else if item && typeof item === 'object' && 'label' in item && item.label != null}
                  <div class="lg-carousel__default-slide">{String(item.label)}</div>
                {/if}
              </div>
            </div>
          {/each}
        {:else if children}
          {@render children()}
        {/if}
      </div>
    </div>

    {#if isBent}
      <canvas bind:this={startCanvasEl} aria-hidden="true" data-glass-carousel-glass="" class="lg-carousel__bend-canvas"></canvas>
      <canvas bind:this={endCanvasEl} aria-hidden="true" data-glass-carousel-glass="" class="lg-carousel__bend-canvas"></canvas>
    {/if}

    {#if fade && blurPx > 0}
      {@const sides = vertical ? (['top', 'bottom'] as const) : (['left', 'right'] as const)}
      {#each sides as side (side)}
        <div
          aria-hidden="true"
          class="lg-carousel__blur lg-carousel__blur--{side}"
          style="{side}: 0; {vertical ? 'height' : 'width'}: {edge};"
        >
          {#each Array.from({ length: CAROUSEL.layers }, (_, i) => i) as layerIdx (layerIdx)}
            {@const mask = `linear-gradient(to ${side}, transparent ${(layerIdx / CAROUSEL.layers) * 100}%, black ${((layerIdx + 1) / CAROUSEL.layers) * 100}%)`}
            {@const filter = `blur(${blurPx / 2 ** (CAROUSEL.layers - 1 - layerIdx)}px)`}
            <div
              class="lg-carousel__blur-band"
              style="mask-image: {mask}; -webkit-mask-image: {mask}; backdrop-filter: {filter}; -webkit-backdrop-filter: {filter};"
            ></div>
          {/each}
        </div>
      {/each}
    {/if}
  </div>

  {#if (showControls || hasIndicators) && slideCount > 0}
    {#if vertical}
      {#if hasIndicators || rotates}
        <div data-glass-carousel-controls="" class="lg-carousel__column lg-carousel__column--start">
          {#if rotates}
            <GlassButton
              data-glass-carousel-play=""
              size="lg"
              {material}
              {tint}
              {disabled}
              aria-label={isPlaying ? 'Pause slide rotation' : 'Start slide rotation'}
              class="lg-carousel__disc lg-carousel__disc--over"
              onclick={togglePlay}
            >
              {#if isPlaying}
                <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" class="lg-carousel__svg">
                  <path d="M4 7C4 5.58579 4 4.87868 4.43934 4.43934C4.87868 4 5.58579 4 7 4C8.41421 4 9.12132 4 9.56066 4.43934C10 4.87868 10 5.58579 10 7V17C10 18.4142 10 19.1213 9.56066 19.5607C9.12132 20 8.41421 20 7 20C5.58579 20 4.87868 20 4.43934 19.5607C4 19.1213 4 18.4142 4 17V7Z" />
                  <path d="M14 7C14 5.58579 14 4.87868 14.4393 4.43934C14.8787 4 15.5858 4 17 4C18.4142 4 19.1213 4 19.5607 4.43934C20 4.87868 20 5.58579 20 7V17C20 18.4142 20 19.1213 19.5607 19.5607C19.1213 20 18.4142 20 17 20C15.5858 20 14.8787 20 14.4393 19.5607C14 19.1213 14 18.4142 14 17V7Z" />
                </svg>
              {:else}
                <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" class="lg-carousel__svg">
                  <path d="M18.8906 12.846C18.5371 14.189 16.8667 15.138 13.5257 17.0361C10.296 18.8709 8.6812 19.7884 7.37983 19.4196C6.8418 19.2671 6.35159 18.9776 5.95624 18.5787C5 17.6139 5 15.7426 5 12C5 8.2574 5 6.3861 5.95624 5.42132C6.35159 5.02245 6.8418 4.73288 7.37983 4.58042C8.6812 4.21165 10.296 5.12907 13.5257 6.96393C16.8667 8.86197 18.5371 9.811 18.8906 11.154C19.0365 11.7084 19.0365 12.2916 18.8906 12.846Z" />
                </svg>
              {/if}
            </GlassButton>
          {/if}
          {#if hasIndicators}
            <div
              bind:this={pillEl}
              role="tablist"
              aria-orientation="vertical"
              aria-label="Slide indicators"
              data-glass-host=""
              class="lg-carousel__pill lg-carousel__pill--vertical {material === 'clear' ? 'lg-glass-fallback' : ''}"
            >
              <GlassLayer {material} {tint} swell={false} restHeight={pillWide} />
              {#each Array.from({ length: slideCount }, (_, i) => i) as i (i)}
                <button
                  use:registerDot={i}
                  type="button"
                  role="tab"
                  aria-selected={i === index}
                  aria-label={indicatorLabel(i + 1)}
                  tabindex={i === index ? 0 : -1}
                  data-glass-carousel-dot=""
                  data-glass-item=""
                  data-selected={i === index ? '' : undefined}
                  class="lg-carousel__dot"
                  onclick={() => setSlideIndex(i)}
                  onkeydown={(e) => handleDotKeyDown(e, i)}
                >
                  <span aria-hidden="true" class="lg-carousel__dot-track">
                    <span data-glass-carousel-fill="" class="lg-carousel__dot-fill"></span>
                  </span>
                </button>
              {/each}
            </div>
          {/if}
        </div>
      {/if}

      {#if showControls}
        <div data-glass-carousel-controls="" class="lg-carousel__column">
          <GlassButton
            data-glass-carousel-step=""
            size="lg"
            {material}
            {tint}
            disabled={disabled || (!loop && index <= 0)}
            aria-label="Previous slide"
            class="lg-carousel__disc lg-carousel__disc--over"
            onclick={prevSlide}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="lg-carousel__svg">
              <path d="m18 15-6-6-6 6" />
            </svg>
          </GlassButton>
          <GlassButton
            data-glass-carousel-step=""
            size="lg"
            {material}
            {tint}
            disabled={disabled || (!loop && index >= slideCount - 1)}
            aria-label="Next slide"
            class="lg-carousel__disc"
            onclick={nextSlide}
          >
            <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="lg-carousel__svg">
              <path d="m6 9 6 6 6-6" />
            </svg>
          </GlassButton>
        </div>
      {/if}
    {:else}
      <div data-glass-carousel-controls="" class="lg-carousel__row">
        {#if hasIndicators || rotates}
          <div class="lg-carousel__group">
            {#if rotates}
              <GlassButton
                data-glass-carousel-play=""
                size="lg"
                {material}
                {tint}
                {disabled}
                aria-label={isPlaying ? 'Pause slide rotation' : 'Start slide rotation'}
                class="lg-carousel__disc"
                onclick={togglePlay}
              >
                {#if isPlaying}
                  <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" class="lg-carousel__svg">
                    <path d="M4 7C4 5.58579 4 4.87868 4.43934 4.43934C4.87868 4 5.58579 4 7 4C8.41421 4 9.12132 4 9.56066 4.43934C10 4.87868 10 5.58579 10 7V17C10 18.4142 10 19.1213 9.56066 19.5607C9.12132 20 8.41421 20 7 20C5.58579 20 4.87868 20 4.43934 19.5607C4 19.1213 4 18.4142 4 17V7Z" />
                    <path d="M14 7C14 5.58579 14 4.87868 14.4393 4.43934C14.8787 4 15.5858 4 17 4C18.4142 4 19.1213 4 19.5607 4.43934C20 4.87868 20 5.58579 20 7V17C20 18.4142 20 19.1213 19.5607 19.5607C19.1213 20 18.4142 20 17 20C15.5858 20 14.8787 20 14.4393 19.5607C14 19.1213 14 18.4142 14 17V7Z" />
                  </svg>
                {:else}
                  <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round" class="lg-carousel__svg">
                    <path d="M18.8906 12.846C18.5371 14.189 16.8667 15.138 13.5257 17.0361C10.296 18.8709 8.6812 19.7884 7.37983 19.4196C6.8418 19.2671 6.35159 18.9776 5.95624 18.5787C5 17.6139 5 15.7426 5 12C5 8.2574 5 6.3861 5.95624 5.42132C6.35159 5.02245 6.8418 4.73288 7.37983 4.58042C8.6812 4.21165 10.296 5.12907 13.5257 6.96393C16.8667 8.86197 18.5371 9.811 18.8906 11.154C19.0365 11.7084 19.0365 12.2916 18.8906 12.846Z" />
                  </svg>
                {/if}
              </GlassButton>
            {/if}
            {#if hasIndicators}
              <div
                bind:this={pillEl}
                role="tablist"
                aria-label="Slide indicators"
                data-glass-host=""
                class="lg-carousel__pill {material === 'clear' ? 'lg-glass-fallback' : ''}"
              >
                <GlassLayer {material} {tint} swell={false} />
                {#each Array.from({ length: slideCount }, (_, i) => i) as i (i)}
                  <button
                    use:registerDot={i}
                    type="button"
                    role="tab"
                    aria-selected={i === index}
                    aria-label={indicatorLabel(i + 1)}
                    tabindex={i === index ? 0 : -1}
                    data-glass-carousel-dot=""
                    data-glass-item=""
                    data-selected={i === index ? '' : undefined}
                    class="lg-carousel__dot"
                    onclick={() => setSlideIndex(i)}
                    onkeydown={(e) => handleDotKeyDown(e, i)}
                  >
                    <span aria-hidden="true" class="lg-carousel__dot-track">
                      <span data-glass-carousel-fill="" class="lg-carousel__dot-fill"></span>
                    </span>
                  </button>
                {/each}
              </div>
            {/if}
          </div>
        {/if}

        {#if showControls}
          <div class="lg-carousel__steps">
            <GlassButton
              data-glass-carousel-step=""
              size="lg"
              {material}
              {tint}
              disabled={disabled || (!loop && index <= 0)}
              aria-label="Previous slide"
              class="lg-carousel__disc"
              onclick={prevSlide}
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="lg-carousel__svg lg-carousel__svg--flip-rtl">
                <path d="m15 18-6-6 6-6" />
              </svg>
            </GlassButton>
            <GlassButton
              data-glass-carousel-step=""
              size="lg"
              {material}
              {tint}
              disabled={disabled || (!loop && index >= slideCount - 1)}
              aria-label="Next slide"
              class="lg-carousel__disc"
              onclick={nextSlide}
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" class="lg-carousel__svg lg-carousel__svg--flip-rtl">
                <path d="m9 18 6-6-6-6" />
              </svg>
            </GlassButton>
          </div>
        {/if}
      </div>
    {/if}
  {/if}
</div>

<style>
  .lg-carousel {
    display: grid;
    width: 100%;
    min-width: 0;
    grid-template-columns: minmax(0, 1fr);
    gap: 1rem;
    container-type: inline-size;
  }

  .lg-carousel--vertical {
    display: flex;
    flex-direction: row;
    align-items: stretch;
    container-type: size;
  }

  .lg-carousel__frame {
    position: relative;
    min-width: 0;
  }

  .lg-carousel--vertical .lg-carousel__frame {
    height: 100%;
    flex: 1 1 0%;
  }

  .lg-carousel__frame--roomy {
    pointer-events: none;
  }

  .lg-carousel__viewport {
    position: relative;
    min-width: 0;
    border-radius: 20px;
    overflow-x: auto;
    overflow-y: hidden;
    scrollbar-width: none;
    cursor: grab;
    outline: none;
    touch-action: pan-y;
  }

  .lg-carousel__viewport::-webkit-scrollbar {
    display: none;
  }

  .lg-carousel__viewport[data-dragging] {
    cursor: grabbing;
  }

  .lg-carousel__frame--roomy .lg-carousel__viewport {
    pointer-events: auto;
  }

  .lg-carousel--vertical .lg-carousel__viewport {
    height: 100%;
    overflow-x: hidden;
    overflow-y: auto;
    touch-action: pan-x;
  }

  .lg-carousel__viewport:focus-visible {
    box-shadow: 0 0 0 2px #3291ff;
  }

  [data-glass-carousel-bent] > .lg-carousel__viewport {
    --b: var(--glass-carousel-bend);
    --m: var(--glass-carousel-meet);
    -webkit-mask-image: linear-gradient(
      to right,
      transparent var(--b),
      black var(--m),
      black calc(100% - var(--m)),
      transparent calc(100% - var(--b))
    );
    mask-image: linear-gradient(
      to right,
      transparent var(--b),
      black var(--m),
      black calc(100% - var(--m)),
      transparent calc(100% - var(--b))
    );
  }

  .lg-carousel--vertical [data-glass-carousel-bent] > .lg-carousel__viewport {
    -webkit-mask-image: linear-gradient(
      to bottom,
      transparent var(--b),
      black var(--m),
      black calc(100% - var(--m)),
      transparent calc(100% - var(--b))
    );
    mask-image: linear-gradient(
      to bottom,
      transparent var(--b),
      black var(--m),
      black calc(100% - var(--m)),
      transparent calc(100% - var(--b))
    );
  }

  .lg-carousel__content {
    display: flex;
    gap: 1rem;
    width: max-content;
    padding-inline: calc((100cqw - var(--glass-carousel-slide)) / 2);
    user-select: none;
    -webkit-user-select: none;
  }

  .lg-carousel--vertical .lg-carousel__content {
    width: 100%;
    flex-direction: column;
    padding-inline: 0;
    padding-block: calc((100cqh - var(--glass-carousel-slide)) / 2);
  }

  .lg-carousel__item {
    min-width: 0;
    flex: 0 0 var(--glass-carousel-slide);
  }

  .lg-carousel--vertical .lg-carousel__item {
    min-height: 0;
  }

  .lg-carousel__face {
    width: 100%;
    height: 100%;
    transform-origin: 50% 50%;
    will-change: scale, opacity;
  }

  .lg-carousel__item:not([data-active]) > .lg-carousel__face {
    scale: 0.9;
    opacity: 0.5;
  }

  .lg-carousel__item :global(img) {
    -webkit-user-drag: none;
  }

  .lg-carousel__default-slide {
    display: grid;
    place-items: center;
    width: 100%;
    min-height: 12rem;
    border-radius: 20px;
    background: rgb(128 128 128 / 0.12);
    font-weight: 600;
  }

  .lg-carousel__bend-canvas {
    pointer-events: none;
    position: absolute;
    visibility: hidden;
  }

  [data-glass-carousel-bent] > .lg-carousel__bend-canvas {
    visibility: visible;
  }

  .lg-carousel__blur {
    pointer-events: none;
    position: absolute;
    display: none;
    user-select: none;
    -webkit-user-select: none;
  }

  .lg-carousel__blur--left,
  .lg-carousel__blur--right {
    top: 0;
    bottom: 0;
  }

  .lg-carousel__blur--top,
  .lg-carousel__blur--bottom {
    left: 0;
    right: 0;
  }

  @media (min-width: 640px) {
    .lg-carousel__blur {
      display: block;
    }
  }

  .lg-carousel__blur-band {
    position: absolute;
    inset: 0;
  }

  /* Controls */
  .lg-carousel__row {
    position: relative;
    z-index: 1;
    margin-inline: auto;
    display: flex;
    width: fit-content;
    max-width: 100%;
    min-width: var(--glass-carousel-slide);
    align-items: center;
    gap: 0.5rem;
  }

  .lg-carousel__group {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    gap: 0.5rem;
  }

  .lg-carousel__steps {
    position: relative;
    margin-inline-start: auto;
    display: flex;
    flex-shrink: 0;
    gap: 0.5rem;
  }

  .lg-carousel__column {
    position: relative;
    z-index: 1;
    display: flex;
    flex-shrink: 0;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    align-self: center;
    gap: 0.5rem;
  }

  .lg-carousel__column--start {
    order: -1;
  }

  @container (max-width: 340px) {
    .lg-carousel__row {
      min-width: min(100cqw, calc(var(--glass-carousel-slide) + 16px));
      gap: 0.25rem;
    }
    .lg-carousel__group,
    .lg-carousel__steps {
      gap: 0.25rem;
    }
  }

  @container (max-height: 340px) {
    .lg-carousel__column {
      gap: 0.25rem;
    }
  }

  .lg-carousel :global(.lg-carousel__disc.lg-btn) {
    width: 3rem;
    height: 3rem;
    padding: 0;
    -webkit-tap-highlight-color: transparent;
  }

  .lg-carousel :global(.lg-carousel__disc--over) {
    z-index: 1;
  }

  .lg-carousel__svg {
    pointer-events: none;
    display: block;
    width: 18px;
    height: 18px;
  }

  :global([dir='rtl']) .lg-carousel__svg--flip-rtl {
    transform: scaleX(-1);
  }

  @container (max-width: 420px) {
    .lg-carousel--horizontal :global(.lg-carousel__disc.lg-btn) {
      width: 2rem;
      height: 2rem;
    }
    .lg-carousel--horizontal :global(.lg-carousel__disc.lg-btn svg) {
      width: 0.875rem;
      height: 0.875rem;
    }
  }

  @container (max-height: 420px) {
    .lg-carousel--vertical :global(.lg-carousel__disc.lg-btn) {
      width: 2rem;
      height: 2rem;
    }
    .lg-carousel--vertical :global(.lg-carousel__disc.lg-btn svg) {
      width: 0.875rem;
      height: 0.875rem;
    }
  }

  /* Indicator pill & dots */
  .lg-carousel__pill {
    display: flex;
    flex-shrink: 0;
    align-items: center;
    height: 3rem;
    padding-inline: 0.75rem;
    border-radius: 9999px;
  }

  .lg-carousel__pill--vertical {
    width: 3rem;
    height: auto;
    flex-direction: column;
    padding-inline: 0;
    padding-block: 0.75rem;
  }

  .lg-carousel__dot {
    display: grid;
    flex-shrink: 0;
    place-items: center;
    height: 3rem;
    padding-inline: 0.5rem;
    border: 0;
    border-radius: 9999px;
    background: transparent;
    color: inherit;
    cursor: pointer;
    outline: none;
    -webkit-tap-highlight-color: transparent;
  }

  .lg-carousel__pill--vertical .lg-carousel__dot {
    width: 3rem;
    height: auto;
    padding-inline: 0;
    padding-block: 0.5rem;
  }

  .lg-carousel__dot:focus-visible {
    box-shadow: inset 0 0 0 2px #3291ff;
  }

  .lg-carousel__dot-track {
    position: relative;
    display: block;
    overflow: hidden;
    border-radius: 9999px;
    height: 0.5rem;
    width: 8px;
    background: color-mix(in srgb, currentColor 35%, transparent);
    transition:
      width 400ms cubic-bezier(0.645, 0.045, 0.355, 1),
      background-color 150ms ease;
  }

  .lg-carousel__dot:hover .lg-carousel__dot-track {
    background: color-mix(in srgb, currentColor 60%, transparent);
  }

  .lg-carousel__dot[data-selected] .lg-carousel__dot-track {
    width: 24px;
  }

  .lg-carousel--vertical .lg-carousel__dot-track {
    width: 8px;
    height: 8px;
    transition-property: height, background-color;
  }

  .lg-carousel--vertical .lg-carousel__dot[data-selected] .lg-carousel__dot-track {
    width: 8px;
    height: 24px;
  }

  .lg-carousel__dot-fill {
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: currentColor;
    transform: scaleX(0);
    transform-origin: 0 50%;
  }

  :global([dir='rtl']) .lg-carousel__dot-fill {
    transform-origin: 100% 50%;
  }

  .lg-carousel__dot[data-selected] .lg-carousel__dot-fill {
    transform: scaleX(1);
  }

  .lg-carousel--vertical .lg-carousel__dot-fill {
    transform: scaleY(0);
    transform-origin: 50% 0;
  }

  .lg-carousel--vertical .lg-carousel__dot[data-selected] .lg-carousel__dot-fill {
    transform: scaleY(1);
  }

  @keyframes glass-carousel-fill {
    from {
      transform: scaleX(0);
    }
  }

  @keyframes glass-carousel-fill-down {
    from {
      transform: scaleY(0);
    }
  }

  .lg-carousel[data-playing] .lg-carousel__dot[data-selected] .lg-carousel__dot-fill {
    animation: glass-carousel-fill var(--carousel-interval, 5000ms) linear both;
  }

  .lg-carousel--vertical[data-playing] .lg-carousel__dot[data-selected] .lg-carousel__dot-fill {
    animation-name: glass-carousel-fill-down;
  }

  .lg-carousel[data-paused] .lg-carousel__dot-fill {
    animation-play-state: paused;
  }

  @container (max-width: 420px) {
    .lg-carousel--horizontal .lg-carousel__pill {
      height: 2rem;
      padding-inline: 0.5rem;
    }
    .lg-carousel--horizontal .lg-carousel__dot {
      height: 2rem;
      padding-inline: 0.375rem;
    }
    .lg-carousel--horizontal .lg-carousel__dot-track {
      height: 0.375rem;
      width: 6px;
    }
    .lg-carousel--horizontal .lg-carousel__dot[data-selected] .lg-carousel__dot-track {
      width: 18px;
    }
  }

  @container (max-width: 340px) {
    .lg-carousel--horizontal .lg-carousel__pill {
      padding-inline: 0.375rem;
    }
    .lg-carousel--horizontal .lg-carousel__dot {
      padding-inline: 0.25rem;
    }
  }

  @container (max-height: 420px) {
    .lg-carousel--vertical .lg-carousel__pill--vertical {
      width: 2rem;
      padding-block: 0.5rem;
    }
    .lg-carousel--vertical .lg-carousel__dot {
      width: 2rem;
      padding-block: 0.375rem;
    }
    .lg-carousel--vertical .lg-carousel__dot-track {
      width: 6px;
      height: 6px;
    }
    .lg-carousel--vertical .lg-carousel__dot[data-selected] .lg-carousel__dot-track {
      width: 6px;
      height: 18px;
    }
  }

  @container (max-height: 340px) {
    .lg-carousel--vertical .lg-carousel__pill--vertical {
      padding-block: 0.375rem;
    }
    .lg-carousel--vertical .lg-carousel__dot {
      padding-block: 0.25rem;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    .lg-carousel__dot-fill {
      animation: none !important;
    }
    .lg-carousel__dot-track,
    .lg-carousel--vertical .lg-carousel__dot-track {
      transition: background-color 150ms ease;
    }
  }
</style>
