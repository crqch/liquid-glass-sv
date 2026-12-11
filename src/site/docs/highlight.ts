export type Token = { text: string; kind?: string }
export type CodeLang = 'svelte' | 'ts' | 'bash' | 'text' | 'css'

const SVELTE = new RegExp(
  [
    String.raw`(?<comment><!--[\s\S]*?-->|\/\/[^\n]*|\/\*[\s\S]*?\*\/)`,
    String.raw`(?<string>'[^'\n]*'|"[^"\n]*"|\`[^\`]*\`)`,
    String.raw`(?<svelte>\{[#:/@][a-zA-Z][\s\S]*?\}|<\/?[A-Za-z][\w.:-]*|\/?>)`,
    String.raw`(?<keyword>\b(?:import|from|export|const|let|var|function|return|if|else|for|of|in|each|snippet|render|await|async|new|true|false|null|undefined|type|interface|class|default|as|onMount|onDestroy)\b)`,
    String.raw`(?<attr>\b[a-zA-Z_][\w-]*)(?==)`,
  ].join('|'),
  'g',
)

const TS = new RegExp(
  [
    String.raw`(?<comment>\/\/[^\n]*|\/\*[\s\S]*?\*\/)`,
    String.raw`(?<string>'[^'\n]*'|"[^"\n]*"|\`[^\`]*\`)`,
    String.raw`(?<keyword>\b(?:import|from|export|const|let|var|function|return|if|else|for|of|in|await|async|new|true|false|null|undefined|type|interface|class|default|as|extends|implements|satisfies)\b)`,
  ].join('|'),
  'g',
)

const CSS = new RegExp(
  [
    String.raw`(?<comment>\/\*[\s\S]*?\*\/)`,
    String.raw`(?<string>'[^'\n]*'|"[^"\n]*")`,
    String.raw`(?<keyword>@[\w-]+)`,
    String.raw`(?<attr>--?[a-zA-Z][\w-]*)(?=:)`,
  ].join('|'),
  'g',
)

const BASH = new RegExp([String.raw`(?<comment>#[^\n]*)`, String.raw`(?<string>'[^'\n]*'|"[^"\n]*")`].join('|'), 'g')

export const langOf = (title?: string): CodeLang =>
  title === 'terminal' ? 'bash' : title === 'prompt' ? 'text' : title?.endsWith('.css') ? 'css' : title?.endsWith('.ts') ? 'ts' : 'svelte'

export function highlight(code: string, lang: CodeLang): Token[] {
  if (lang === 'text') return [{ text: code }]
  const re = lang === 'bash' ? BASH : lang === 'css' ? CSS : lang === 'ts' ? TS : SVELTE
  re.lastIndex = 0
  const out: Token[] = []
  let last = 0
  for (const match of code.matchAll(re)) {
    const index = match.index ?? 0
    const kind = Object.entries(match.groups ?? {}).find(([, value]) => value !== undefined)?.[0]
    if (!kind) continue
    if (index > last) out.push({ text: code.slice(last, index) })
    out.push({ text: match[0], kind })
    last = index + match[0].length
  }
  if (last < code.length) out.push({ text: code.slice(last) })
  return out
}
