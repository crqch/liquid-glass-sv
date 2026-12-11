import type { Component } from 'svelte'

/** Live demos and their exact source: the code under a preview IS the demo file. */
const modules = import.meta.glob<{ default: Component }>('./demos/*.svelte', { eager: true })
const sources = import.meta.glob<string>('./demos/*.svelte', { eager: true, query: '?raw', import: 'default' })

const id = (path: string) => path.slice('./demos/'.length, -'.svelte'.length)

export type Demo = { Component: Component; source: string }

export const DEMOS: Record<string, Demo> = Object.fromEntries(
  Object.keys(modules).map((path) => [id(path), { Component: modules[path].default, source: (sources[path] ?? '').trim() }]),
)

export function demoById(id: string): Demo | undefined {
  return DEMOS[id]
}
