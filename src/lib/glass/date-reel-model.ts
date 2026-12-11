// The date and time model behind GlassDateReel.
//
// This is the behaviour of UI SDK's Date Input and Time Input (MIT), rebuilt for Svelte so the
// reels work without @ui-sdk: the locale's order and separators, the fields, typing, stepping,
// min/max, unavailable dates and the hidden input the form submits. The numbers are the same as
// in bilalgursen/liquid-glass's glass-date-reel.tsx; see date-reel-model notes below.

export type GlassDateReelMode = 'datetime' | 'date' | 'time'
export type GlassDateReelHourCycle = 12 | 24
export type GlassDateReelValueChangeReason =
  | 'input-change'
  | 'step-key'
  | 'paste'
  | 'reset'
  | 'restore'
  | 'imperative'

export type GlassDateReelChangeDetails = {
  reason: GlassDateReelValueChangeReason
  event?: Event
  /** Keeps the value as it was. */
  cancel(): void
  readonly canceled: boolean
  /** Where the change came from (pointer, keyboard, …). */
  source: string
}

export type GlassDateReelChangeOptions = {
  reason?: GlassDateReelValueChangeReason
  event?: Event
}

export type GlassDateReelControllerTarget = {
  getValue(): string | null
  setValue(value: string | null, options?: GlassDateReelChangeOptions): boolean
  clear(options?: GlassDateReelChangeOptions): boolean
  focus(segment?: string): void
}

export type GlassDateReelController = {
  /** The value, or `null` while empty or partly filled. */
  getValue(): string | null
  /** Sets the value. Returns false when it isn't a value the input can show, or when canceled. */
  setValue(value: string | null, options?: GlassDateReelChangeOptions): boolean
  /** Empties every segment. */
  clear(options?: GlassDateReelChangeOptions): boolean
  /** Focuses a segment, like `"month"`, or the first one. */
  focus(segment?: string): void
  readonly [DATE_REEL_CONTROLLER]?: (target: GlassDateReelControllerTarget) => () => void
}

/** Attaches a controller made by `createDateReelController` to the picker. */
export const DATE_REEL_CONTROLLER: unique symbol = Symbol('glass-date-reel-controller')

/** Creates a controller that drives a GlassDateReel from elsewhere. */
export function createDateReelController(): GlassDateReelController {
  let target: GlassDateReelControllerTarget | null = null
  let value: string | null = null

  const controller: GlassDateReelController = {
    getValue: () => (target ? target.getValue() : value),
    setValue: (next, options) => {
      if (target) return target.setValue(next, options)
      value = next
      return true
    },
    clear: (options) => controller.setValue(null, options),
    focus: (segment) => target?.focus(segment),
    [DATE_REEL_CONTROLLER]: (next) => {
      target = next
      value = next.getValue()
      return () => {
        if (target === next) {
          value = next.getValue()
          target = null
        }
      }
    },
  }

  return controller
}

export type DateMatcher =
  | string
  | { from: string; to: string }
  | { weekday: readonly number[] }
  | { before: string }
  | { after: string }
  | ((date: string) => boolean)

export type GlassDateMatcher = DateMatcher
export type GlassDateMatchers = DateMatcher | readonly DateMatcher[]

export type SegmentType = 'year' | 'month' | 'day' | 'hour' | 'minute' | 'second' | 'dayPeriod'
export type EditableType = SegmentType
export type SegmentData = {
  key: string
  type: SegmentType | 'literal'
  text: string
  value: number | null
  min: number
  max: number
  empty: boolean
  editable: boolean
  label: string
}
export type Fields = Record<EditableType, number | null>
export type Format = {
  kind: 'date' | 'time'
  granularity: 'day' | 'hour' | 'minute' | 'second'
  hourCycle: GlassDateReelHourCycle
  locale: string
}

/** What a reel shows: its entries (`min + i × step`, `i < count`), whether it goes round, and their names. */
export type Spec = {
  type: SegmentType
  min: number
  count: number
  step: number
  cyclic: boolean
  label: (value: number) => string
}

/**
 * The reels' geometry and motion, in rows (one row = `row` px). Measured on Arc UI's Date reel:
 * do not tune casually.
 */
export const DATE_REEL = {
  row: 36,
  angle: (20 * Math.PI) / 180,
  radius: 3.36,
  depth: 4,
  fade: 1.5,
  drag: 42,
  friction: 3,
  spring: { omega: 17.5, zeta: 1.04 },
  set: { omega: 12.75, zeta: 1.04 },
  stretch: { limit: 3, resistance: 0.5 },
  wheel: 60,
  wheelSpring: { omega: 52.5, zeta: 1.18 },
  stagger: 0.07,
  intro: 6,
  reveal: { duration: 0.36, ease: 'cubic-bezier(.22,1,.36,1)', turn: 0.12 },
} as const

export const SIDE = 5
export const NODES = SIDE * 2 + 1
const MONTH_LENGTHS = [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31]

const mod = (a: number, n: number) => ((a % n) + n) % n
const pad = (value: number, length: number) => String(value).padStart(length, '0')
const pad2 = (value: number) => pad(value, 2)
const isLeapYear = (year: number) => year % 4 === 0 && (year % 100 !== 0 || year % 400 === 0)

export function daysInMonth(year: number, month: number): number {
  return month === 2 && isLeapYear(year) ? 29 : (MONTH_LENGTHS[month - 1] ?? 0)
}

function isRealDate(year: number, month: number, day: number): boolean {
  return (
    Number.isInteger(year) &&
    Number.isInteger(month) &&
    Number.isInteger(day) &&
    year >= 1 &&
    year <= 9999 &&
    month >= 1 &&
    month <= 12 &&
    day >= 1 &&
    day <= daysInMonth(year, month)
  )
}

function isoDate(year: number, month: number, day: number): string | undefined {
  return isRealDate(year, month, day) ? `${pad(year, 4)}-${pad2(month)}-${pad2(day)}` : undefined
}

export function weekdayOf(date: string): number {
  const [year, month, day] = date.split('-').map(Number)
  const d = new Date(0)
  d.setUTCHours(0, 0, 0, 0)
  d.setUTCFullYear(year, month - 1, day)
  return d.getUTCDay()
}

const emptyFields = (): Fields => ({
  year: null,
  month: null,
  day: null,
  hour: null,
  minute: null,
  second: null,
  dayPeriod: null,
})

export function typesOf(format: Pick<Format, 'kind' | 'granularity' | 'hourCycle'>): EditableType[] {
  const unit = format.kind === 'time' && format.granularity === 'day' ? 'minute' : format.granularity
  const types: EditableType[] = format.kind === 'date' ? ['year', 'month', 'day'] : []
  if (unit === 'day') return types
  types.push('hour')
  if (unit !== 'hour') types.push('minute')
  if (unit === 'second') types.push('second')
  if (format.hourCycle === 12) types.push('dayPeriod')
  return types
}

const hourCycles = new Map<string, GlassDateReelHourCycle>()
export function hourCycleOf(locale: string): GlassDateReelHourCycle {
  let cycle = hourCycles.get(locale)
  if (!cycle) {
    try {
      const { hourCycle } = new Intl.DateTimeFormat(locale, { hour: 'numeric' }).resolvedOptions()
      cycle = hourCycle === 'h11' || hourCycle === 'h12' ? 12 : 24
    } catch {
      cycle = 24
    }
    hourCycles.set(locale, cycle)
  }
  return cycle
}

const bidiMarks = /[\u200e\u200f\u061c]/g
const layouts = new Map<string, { type: SegmentType | 'literal'; text: string }[]>()
export function layoutOf(format: Format): { type: SegmentType | 'literal'; text: string }[] {
  const key = JSON.stringify(format)
  let layout = layouts.get(key)
  if (layout) return layout

  const types = typesOf(format)
  const has = (type: EditableType) => types.includes(type)
  let formatter: Intl.DateTimeFormat
  try {
    formatter = new Intl.DateTimeFormat(format.locale, {
      timeZone: 'UTC',
      calendar: 'gregory',
      numberingSystem: 'latn',
      ...(has('year') ? { year: 'numeric', month: '2-digit', day: '2-digit' } : {}),
      ...(has('hour')
        ? { hour: '2-digit', hourCycle: format.hourCycle === 12 ? 'h12' : 'h23' }
        : {}),
      ...(has('minute') ? { minute: '2-digit' } : {}),
      ...(has('second') ? { second: '2-digit' } : {}),
    })
  } catch {
    formatter = new Intl.DateTimeFormat('en-US', {
      timeZone: 'UTC',
      calendar: 'gregory',
      numberingSystem: 'latn',
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      ...(has('hour') ? { hour: '2-digit', hourCycle: format.hourCycle === 12 ? 'h12' : 'h23' } : {}),
      ...(has('minute') ? { minute: '2-digit' } : {}),
      ...(has('second') ? { second: '2-digit' } : {}),
    })
  }

  layout = []
  for (const part of formatter.formatToParts(Date.UTC(2001, 1, 3, 16, 5, 6))) {
    if (part.type === 'literal') {
      const text = part.value.replace(bidiMarks, '').replace(/\s/g, ' ')
      const last = layout[layout.length - 1]
      if (last?.type === 'literal') last.text += text
      else if (text) layout.push({ type: 'literal', text })
    } else if (has(part.type as EditableType)) {
      layout.push({ type: part.type as SegmentType, text: '' })
    }
  }
  while (layout[0]?.type === 'literal') layout.shift()
  while (layout[layout.length - 1]?.type === 'literal') layout.pop()
  layouts.set(key, layout)
  return layout
}

const periodNames = new Map<string, [string, string]>()
export function dayPeriodsOf(locale: string): [string, string] {
  let names = periodNames.get(locale)
  if (!names) {
    try {
      const formatter = new Intl.DateTimeFormat(locale, {
        hour: 'numeric',
        hourCycle: 'h12',
        timeZone: 'UTC',
      })
      const name = (hour: number) =>
        formatter.formatToParts(Date.UTC(2001, 0, 1, hour)).find((p) => p.type === 'dayPeriod')?.value
      names = [name(0) ?? 'AM', name(12) ?? 'PM']
    } catch {
      names = ['AM', 'PM']
    }
    periodNames.set(locale, names)
  }
  return names
}

const fieldNames = new Map<string, string>()
const englishNames: Record<SegmentType, string> = {
  year: 'year',
  month: 'month',
  day: 'day',
  hour: 'hour',
  minute: 'minute',
  second: 'second',
  dayPeriod: 'AM/PM',
}
export function labelOf(type: EditableType, locale: string): string {
  const key = `${locale}|${type}`
  let name = fieldNames.get(key)
  if (name === undefined) {
    try {
      name = new Intl.DisplayNames(locale, { type: 'dateTimeField' }).of(type) ?? englishNames[type]
    } catch {
      name = englishNames[type]
    }
    fieldNames.set(key, name)
  }
  return name
}

export function boundsOf(
  type: EditableType,
  fields: Fields,
  hourCycle: GlassDateReelHourCycle,
): [number, number] {
  switch (type) {
    case 'year':
      return [1, 9999]
    case 'month':
      return [1, 12]
    case 'day':
      return [1, fields.month === null ? 31 : daysInMonth(fields.year ?? 2000, fields.month)]
    case 'hour':
      return hourCycle === 12 ? [1, 12] : [0, 23]
    case 'dayPeriod':
      return [0, 1]
    default:
      return [0, 59]
  }
}

const digitsOf = (type: EditableType) => (type === 'year' ? 4 : 2)

export function clampDay(fields: Fields): Fields {
  if (fields.day === null || fields.month === null) return fields
  const last = daysInMonth(fields.year ?? 2000, fields.month)
  return fields.day > last ? { ...fields, day: last } : fields
}

function textOf(type: EditableType, value: number | null, locale: string): string {
  if (value === null) return ''
  if (type === 'dayPeriod') return dayPeriodsOf(locale)[value] ?? ''
  return pad(value, digitsOf(type))
}

export function segmentsOf(
  format: Format,
  fields: Fields,
  buffer: { type: EditableType; text: string } | null,
): SegmentData[] {
  let literals = 0
  return layoutOf(format).map(({ type, text }) => {
    if (type === 'literal') {
      return {
        key: `literal-${literals++}`,
        type,
        text,
        value: null,
        min: 0,
        max: 0,
        empty: false,
        editable: false,
        label: '',
      }
    }
    const value = fields[type]
    const [min, max] = boundsOf(type, fields, format.hourCycle)
    const typing = buffer?.type === type ? buffer.text : null
    return {
      key: type,
      type,
      text: typing ?? textOf(type, value, format.locale),
      value,
      min,
      max,
      empty: value === null && !typing,
      editable: true,
      label: labelOf(type, format.locale),
    }
  })
}

export function typeDigit(
  fields: Fields,
  buffer: { type: EditableType; text: string } | null,
  type: EditableType,
  digit: string,
  hourCycle: GlassDateReelHourCycle,
): { fields: Fields; buffer: { type: EditableType; text: string } | null; done: boolean } {
  const [min, max] = boundsOf(type, fields, hourCycle)
  const digits = digitsOf(type)
  let text = buffer?.type === type ? buffer.text + digit : digit
  if (text.length > digits || Number(text) > max) text = digit
  const number = Number(text)
  const done = text.length >= digits || number * 10 > max
  const value = number >= min && number <= max ? number : null
  const next: Fields = { ...fields, [type]: value }
  return {
    // 2, 20 and 202 aren't leap years, so a year still being typed keeps February 29.
    fields: type === 'year' && !done ? next : clampDay(next),
    buffer: done ? null : { type, text },
    done,
  }
}

export function typePeriod(
  fields: Fields,
  letter: string,
  locale: string,
): Fields | undefined {
  const lower = letter.toLowerCase()
  const index = dayPeriodsOf(locale).findIndex((name, at) =>
    [name, at ? 'pm' : 'am'].some((candidate) => candidate.toLowerCase().startsWith(lower)),
  )
  return index === -1 ? undefined : { ...fields, dayPeriod: index }
}

export function stepField(
  fields: Fields,
  type: EditableType,
  delta: number,
  hourCycle: GlassDateReelHourCycle,
  start: number,
): Fields {
  const [min, max] = boundsOf(type, fields, hourCycle)
  const current = fields[type]
  const span = max - min + 1
  const value = current === null ? start : min + ((((current - min + delta) % span) + span) % span)
  return clampDay({ ...fields, [type]: value })
}

export function stepToEnd(
  fields: Fields,
  type: EditableType,
  end: 'min' | 'max',
  hourCycle: GlassDateReelHourCycle,
): Fields {
  const [min, max] = boundsOf(type, fields, hourCycle)
  return clampDay({ ...fields, [type]: end === 'min' ? min : max })
}

const pageSteps: Record<EditableType, number> = {
  year: 5,
  month: 3,
  day: 7,
  hour: 3,
  minute: 15,
  second: 15,
  dayPeriod: 1,
}
export const pageStepOf = (type: EditableType) => pageSteps[type]

export function valueOf(fields: Fields, format: Format): string | null {
  const types = typesOf(format)
  if (types.some((type) => fields[type] === null)) return null
  let date = ''
  if (format.kind === 'date') {
    date = isoDate(fields.year as number, fields.month as number, fields.day as number) ?? ''
    if (!date) return null
    if (!types.includes('hour')) return date
  }
  const hour =
    format.hourCycle === 12
      ? ((fields.hour as number) % 12) + (fields.dayPeriod === 1 ? 12 : 0)
      : (fields.hour as number)
  let time = `${pad2(hour)}:${pad2(fields.minute ?? 0)}`
  if (types.includes('second')) time += `:${pad2(fields.second as number)}`
  return format.kind === 'date' ? `${date}T${time}` : time
}

const datePattern = /^(\d{4})-(\d{2})-(\d{2})$/
const timePattern = /^(\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?$/

function partsOf(value: string): { date?: { year: number; month: number; day: number }; hour?: number; minute?: number; second?: number } | undefined {
  const [datePart, timePart] = value.includes('T')
    ? value.split('T')
    : timePattern.test(value)
      ? ['', value]
      : [value, '']
  const parts: { date?: { year: number; month: number; day: number }; hour?: number; minute?: number; second?: number } = {}
  if (datePart) {
    const match = datePattern.exec(datePart)
    if (!match) return undefined
    const year = Number(match[1])
    const month = Number(match[2])
    const day = Number(match[3])
    if (!isRealDate(year, month, day)) return undefined
    parts.date = { year, month, day }
  }
  if (timePart) {
    const match = timePattern.exec(timePart)
    if (!match) return undefined
    const hour = Number(match[1])
    const minute = Number(match[2])
    const second = Number(match[3] ?? 0)
    if (hour > 23 || minute > 59 || second > 59) return undefined
    Object.assign(parts, { hour, minute, second })
  }
  return parts.date || parts.hour !== undefined ? parts : undefined
}

export function fieldsOf(value: string | null | undefined, format: Format): Fields {
  const fields = emptyFields()
  const parts = typeof value === 'string' ? partsOf(value) : undefined
  if (!parts) return fields

  const types = typesOf(format)
  if (format.kind === 'date') {
    if (!parts.date) return fields
    Object.assign(fields, parts.date)
  }
  if (types.includes('hour')) {
    if (parts.hour === undefined) {
      if (format.kind === 'time') return fields
      Object.assign(parts, { hour: 0, minute: 0, second: 0 })
    }
    const hour = parts.hour as number
    fields.hour = format.hourCycle === 12 ? hour % 12 || 12 : hour
    if (format.hourCycle === 12) fields.dayPeriod = hour >= 12 ? 1 : 0
    if (types.includes('minute')) fields.minute = parts.minute ?? 0
    if (types.includes('second')) fields.second = parts.second ?? 0
  }
  return fields
}

export function normalizeValue(value: string | null | undefined, format: Format): string | null {
  return valueOf(fieldsOf(typeof value === 'string' ? value : null, format), format)
}

function sortKey(parts: { date?: { year: number; month: number; day: number }; hour?: number; minute?: number; second?: number }): string {
  const time =
    parts.hour === undefined
      ? ''
      : `${pad2(parts.hour)}:${pad2(parts.minute ?? 0)}:${pad2(parts.second ?? 0)}`
  if (!parts.date) return time
  const { year, month, day } = parts.date
  return `${pad(year, 4)}-${pad2(month)}-${pad2(day)}${time ? `T${time}` : ''}`
}

export function compareTo(value: string, bound: string): number {
  const a = partsOf(value)
  const b = partsOf(bound)
  if (!a || !b) return 0
  let left = sortKey(a)
  let right = sortKey(b)
  if (a.date && b.date && (b.hour === undefined || a.hour === undefined)) {
    left = left.slice(0, 10)
    right = right.slice(0, 10)
  }
  return left < right ? -1 : left > right ? 1 : 0
}

export function dateOf(value: string): string | undefined {
  return datePattern.test(value.slice(0, 10)) ? value.slice(0, 10) : undefined
}

export function matchesDate(date: string, matchers: GlassDateMatchers | null | undefined): boolean {
  if (!matchers) return false
  const list = Array.isArray(matchers) ? matchers : [matchers]
  return list.some((matcher) => {
    if (typeof matcher === 'string') return date === matcher
    if (typeof matcher === 'function') return matcher(date)
    if ('from' in matcher) return date >= matcher.from && date <= matcher.to
    if ('weekday' in matcher) return matcher.weekday.includes(weekdayOf(date))
    if ('before' in matcher) return date < matcher.before
    return date > matcher.after
  })
}

export type DateReelProblem = 'rangeUnderflow' | 'rangeOverflow' | 'unavailable' | undefined

export function problemOf(
  value: string | null,
  min: string | null,
  max: string | null,
  unavailable: GlassDateMatchers | null | undefined,
): DateReelProblem {
  if (value === null) return undefined
  if (min !== null && compareTo(value, min) < 0) return 'rangeUnderflow'
  if (max !== null && compareTo(value, max) > 0) return 'rangeOverflow'
  const date = dateOf(value)
  if (date && matchesDate(date, unavailable)) return 'unavailable'
  return undefined
}

export function nowValue(mode: GlassDateReelMode, step: number): string {
  const d = new Date()
  d.setMinutes(Math.round(d.getMinutes() / step) * step, 0, 0)
  const time = `${pad2(d.getHours())}:${pad2(d.getMinutes())}`
  const date = `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`
  return mode === 'time' ? time : mode === 'date' ? date : `${date}T${time}`
}

/** The ISO value for these segments with one of them changed (empty ones take now). */
export function compose(
  segments: readonly SegmentData[],
  mode: GlassDateReelMode,
  change: Partial<Record<SegmentType, number>>,
): string {
  const now = new Date()
  const f: Partial<Record<SegmentType, number>> = {}
  for (const s of segments) {
    if (s.editable) f[s.type as SegmentType] = change[s.type as SegmentType] ?? s.value ?? undefined
  }
  const has = (type: SegmentType) => segments.some((s) => s.type === type)
  const twelve = has('dayPeriod')
  const hour24 = !has('hour')
    ? 0
    : twelve
      ? ((f.hour ?? (now.getHours() % 12 || 12)) % 12) +
        ((f.dayPeriod ?? (now.getHours() >= 12 ? 1 : 0)) === 1 ? 12 : 0)
      : (f.hour ?? now.getHours())
  let time = `${pad2(hour24)}:${pad2(f.minute ?? 0)}`
  if (has('second')) time += `:${pad2(f.second ?? 0)}`
  if (mode === 'time') return time
  const year = f.year ?? now.getFullYear()
  const month = f.month ?? now.getMonth() + 1
  const day = Math.min(f.day ?? now.getDate(), daysInMonth(year, month))
  const date = `${String(year).padStart(4, '0')}-${pad2(month)}-${pad2(day)}`
  return mode === 'date' ? date : `${date}T${time}`
}

export const indexOfValue = (spec: Spec, value: number) => Math.round((value - spec.min) / spec.step)
export const valueAt = (spec: Spec, i: number) =>
  spec.min + (spec.cyclic ? mod(i, spec.count) : Math.max(0, Math.min(spec.count - 1, i))) * spec.step

const monthReelNames = new Map<string, string[]>()
const periodReelNames = new Map<string, string[]>()

/** The names of a segment's entries in this locale. */
export function specOf(
  segment: SegmentData,
  locale: string | undefined,
  step: number,
  years: [number, number],
): Spec {
  const type = segment.type as SegmentType
  if (type === 'month') {
    const key = locale ?? ''
    let names = monthReelNames.get(key)
    if (!names) {
      const fmt = new Intl.DateTimeFormat(locale, { month: 'short', timeZone: 'UTC' })
      names = Array.from({ length: 12 }, (_, m) => fmt.format(Date.UTC(2001, m, 1)))
      monthReelNames.set(key, names)
    }
    return { type, min: 1, count: 12, step: 1, cyclic: true, label: (v) => names[v - 1] ?? '' }
  }
  if (type === 'year') {
    return {
      type,
      min: years[0],
      count: years[1] - years[0] + 1,
      step: 1,
      cyclic: false,
      label: String,
    }
  }
  if (type === 'dayPeriod') {
    const key = locale ?? ''
    let names = periodReelNames.get(key)
    if (!names) {
      const fmt = new Intl.DateTimeFormat(locale, { hour: 'numeric', hour12: true, timeZone: 'UTC' })
      const name = (h: number) =>
        fmt.formatToParts(Date.UTC(2001, 0, 1, h)).find((p) => p.type === 'dayPeriod')?.value ??
        (h < 12 ? 'AM' : 'PM')
      names = [name(9), name(21)]
      periodReelNames.set(key, names)
    }
    return { type, min: 0, count: 2, step: 1, cyclic: false, label: (v) => names[v] ?? '' }
  }
  const s = type === 'minute' ? step : 1
  const twoDigits = type === 'minute' || type === 'second' || (type === 'hour' && segment.min === 0)
  return {
    type,
    min: segment.min,
    count: Math.floor((segment.max - segment.min) / s) + 1,
    step: s,
    cyclic: true,
    label: (v) => (twoDigits ? pad2(v) : String(v)),
  }
}

const latinDigits = new Map<string, Map<string, string>>()
function toLatinDigits(text: string, locale: string): string {
  let map = latinDigits.get(locale)
  if (!map) {
    map = new Map()
    try {
      const native = new Intl.NumberFormat(locale, { useGrouping: false }).format(9876543210)
      ;[...native].forEach((digit, index) => map?.set(digit, String(9 - index)))
    } catch {
      // Latin digits.
    }
    latinDigits.set(locale, map)
  }
  return text.replace(/\p{Nd}/gu, (digit) => map?.get(digit) ?? digit.normalize('NFKC'))
}

const monthLookups = new Map<string, Map<string, number>>()
function monthLookup(locale: string): Map<string, number> {
  let lookup = monthLookups.get(locale)
  if (lookup) return lookup
  lookup = new Map()
  const add = (name: string, month: number) =>
    lookup?.set(name.toLocaleLowerCase(locale).replace(/\.$/, ''), month)
  for (const width of ['long', 'short'] as const) {
    try {
      const fmt = new Intl.DateTimeFormat(locale, { month: width, timeZone: 'UTC' })
      for (let m = 0; m < 12; m++) {
        const part = fmt
          .formatToParts(Date.UTC(2026, m, 16))
          .find((p) => p.type === 'month')
        if (part) add(part.value, m + 1)
      }
      // Months take another form inside a date in some languages.
      const inDate = new Intl.DateTimeFormat(locale, {
        day: 'numeric',
        month: width,
        timeZone: 'UTC',
      })
      for (let m = 0; m < 12; m++) {
        const part = inDate
          .formatToParts(Date.UTC(2026, m, 16))
          .find((p) => p.type === 'month')
        if (part) add(part.value, m + 1)
      }
    } catch {
      // No month names for this locale.
    }
  }
  monthLookups.set(locale, lookup)
  return lookup
}

const fullYearOf = (text: string, referenceYear: number): number => {
  const year = Number(text)
  if (text.length > 2) return year
  const century = Math.floor((referenceYear + 20) / 100) * 100
  return century + year > referenceYear + 20 ? century - 100 + year : century + year
}

/** Reads a typed or pasted date in the locale's order. ISO values win. */
export function parseDate(text: string, locale: string): string | undefined {
  let normalized = toLatinDigits(text.replace(bidiMarks, '').trim(), locale)
  if (!normalized) return undefined
  if (datePattern.test(normalized)) return normalized

  const layout = layoutOf({ kind: 'date', granularity: 'day', hourCycle: 24, locale })
  const fields = layout
    .filter((part) => part.type !== 'literal')
    .map((part) => part.type as EditableType)

  const words = normalized.toLocaleLowerCase(locale)
  let namedMonth: number | undefined
  for (const [name, month] of monthLookup(locale)) {
    const at = words.indexOf(name)
    if (at < 0) continue
    const before = words[at - 1] ?? ''
    const after = words[at + name.length] ?? ''
    if (/[\p{L}\p{M}\p{N}]/u.test(after) || /[\p{L}\p{M}]/u.test(before)) continue
    namedMonth = month
    normalized = `${words.slice(0, at)} ${words.slice(at + name.length)}`
    break
  }

  const numbers = normalized.match(/\p{N}+/gu) ?? []
  if (namedMonth !== undefined) {
    if (numbers.length > 2 || numbers.length === 0) return undefined
    if (numbers.length === 1) {
      // A month name and a day take the current year.
      const day = Number(numbers[0])
      return isoDate(new Date().getFullYear(), namedMonth, day)
    }
    const values: Record<string, number> = { month: namedMonth }
    fields
      .filter((field) => field !== 'month')
      .forEach((field, index) => {
        values[field] = Number(numbers[index])
      })
    return isoDate(values.year ?? new Date().getFullYear(), values.month, values.day)
  }

  const values: Partial<Record<EditableType, number>> = {}
  if (numbers.length === 1) {
    const digits = numbers[0]
    if (digits.length !== 8 && digits.length !== 6) return undefined
    const yearLength = digits.length - 4
    let offset = 0
    for (const field of fields) {
      const length = field === 'year' ? yearLength : 2
      values[field] = Number(digits.slice(offset, (offset += length)))
    }
  } else if (numbers.length === 2 || numbers.length === 3) {
    const order = numbers.length === 3 ? fields : fields.filter((field) => field !== 'year')
    order.forEach((field, index) => {
      values[field] = Number(numbers[index])
    })
  } else {
    return undefined
  }

  const referenceYear = new Date().getFullYear()
  const year =
    values.year === undefined ? referenceYear : fullYearOf(String(values.year), referenceYear)
  return isoDate(year, values.month as number, values.day as number)
}

function sourceOf(reason: GlassDateReelValueChangeReason, event?: Event): string {
  if (event) {
    if (event.type.startsWith('key')) return 'keyboard'
    if (event.type.startsWith('touch')) return 'touch'
    const pointerType = (event as PointerEvent).pointerType
    if (pointerType === 'mouse' || pointerType === 'touch' || pointerType === 'pen') {
      return pointerType
    }
    if (reason === 'input-change' || reason === 'step-key') return 'keyboard'
  }
  return 'programmatic'
}

export function makeChangeDetails(
  reason: GlassDateReelValueChangeReason,
  event?: Event,
): GlassDateReelChangeDetails {
  let canceled = false
  return {
    reason,
    event,
    cancel: () => {
      canceled = true
    },
    get canceled() {
      return canceled
    },
    source: sourceOf(reason, event),
  }
}

