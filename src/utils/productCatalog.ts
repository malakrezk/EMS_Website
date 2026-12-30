import type { Product } from '../types/store.types'

/** The maker of every product in the catalogue, as the order request already names it. */
export const PRODUCT_MANUFACTURER = 'Siemens'

/** An order code as it is compared: letters and digits only, so "6ES7 510-1DJ01-0AB0" and "6es75101dj010ab0" are one code. */
export const compactCode = (value: string) => value.toLowerCase().replace(/[^a-z0-9]/g, '')

/** How well a product answers a search; 0 means it does not. An order code outranks a name, a name outranks the description. */
function searchRank(product: Product, phrase: string, terms: string[], code: string) {
  const partNumber = compactCode(product.partNumber)
  const name = product.name.toLowerCase()
  if (code && partNumber === code) return 6
  if (code.length >= 3 && partNumber.startsWith(code)) return 5
  if (name.includes(phrase)) return 4
  if (code.length >= 4 && partNumber.includes(code)) return 3
  if (terms.every(term => name.includes(term))) return 2
  const text = `${name} ${product.partNumber} ${product.category} ${product.shortDescription}`.toLowerCase()
  const compactText = compactCode(text)
  return terms.every(term => text.includes(term) || (compactCode(term).length >= 4 && compactText.includes(compactCode(term)))) ? 1 : 0
}

/**
 * The products that answer a search, best first. A query is read both as words (every word must be found in the name, order code, category
 * or description) and as an order code written with or without its spaces and dashes.
 */
export function searchProducts(list: Product[], query: string): Product[] {
  const phrase = query.trim().toLowerCase()
  if (!phrase) return list
  const terms = phrase.split(/\s+/)
  const code = compactCode(phrase)
  return list
    .map((product, index) => ({ product, index, rank: searchRank(product, phrase, terms, code) }))
    .filter(entry => entry.rank > 0)
    .sort((a, b) => b.rank - a.rank || a.index - b.index)
    .map(entry => entry.product)
}

/** Where a search falls inside an order code as it is printed, so the matching part can be marked; null when it does not. */
export function orderCodeMatch(partNumber: string, query: string): [number, number] | null {
  const wanted = compactCode(query)
  if (wanted.length < 2) return null
  const places: number[] = []
  let compact = ''
  for (let index = 0; index < partNumber.length; index += 1) {
    if (!/[a-z0-9]/i.test(partNumber[index])) continue
    compact += partNumber[index].toLowerCase()
    places.push(index)
  }
  const start = compact.indexOf(wanted)
  return start < 0 ? null : [places[start], places[start + wanted.length - 1] + 1]
}

export interface SpecRow { label: string; value: string }

const FAMILY = /^(SIMATIC|SITOP|SITRANS)(\b[^,;:]{0,22})(?=[,;:]\s)/i
// A series name, wherever the description gives it: "Pressure transmitter SITRANS P200 for …", "SITRANS Probe LU240 …".
const FAMILY_SERIES = /\b(SITOP|SITRANS) (?:Probe )?[A-Z]+\d+/
const NUMBERED_INTERFACE = /(\d(?:st|nd|rd|th) interface): ([^,;]+)/gi

interface SpecExtractor { label: string; pattern: RegExp; value?: (match: RegExpMatchArray) => string }

/**
 * The figures a specification table can show. Each is read out of the manufacturer's own description by a pattern for one stated value;
 * a product whose description does not state it gets no row. Nothing is inferred.
 */
const specExtractors: SpecExtractor[] = [
  { label: 'Work memory', pattern: /(\d+(?:[.,]\d+)? ?[KM]B)(?: work memory)? for program and (\d+(?:[.,]\d+)? ?[KM]B) for data/i, value: match => `${match[1]} program, ${match[2]} data` },
  { label: 'Memory', pattern: /memory: program (\d+ ?[KM]B) data: (\d+ ?[KM]B)/i, value: match => `${match[1]} program, ${match[2]} data` },
  { label: 'Program/data memory', pattern: /program\/data memory (\d+ ?[KM]B)/i },
  { label: 'Retentivity', pattern: /retentivity: (\d+ ?[KM]B)/i },
  { label: 'Bit performance', pattern: /(\d+ ns) bit performance/i },
  { label: 'Onboard I/O', pattern: /onboard I\/O: (.+?)(?=, power supply|; memory|$)/i },
  { label: 'Inputs', pattern: /(?:^|[,;:] )inputs: (.+)$/i },
  { label: 'Outputs', pattern: /(?:^|[,;:] )outputs: (.+)$/i },
  { label: 'Interface', pattern: /(?:^|[,;] )interface: ([^,;]+)/i },
  { label: 'Power supply', pattern: /power supply: ([^,;]+)/i },
  { label: 'Input', pattern: /\bInput: (.+?)(?= Output:|$)/ },
  { label: 'Output', pattern: /\bOutput: (.+?)(?= with\b|$)/ },
  { label: 'Display', pattern: /(\d+"? TFT display, \d+ colors)/i },
  { label: 'Measuring range', pattern: /Measuring range for gauge: ([^,;]+)/i },
  { label: 'Output signal', pattern: /Output signal: (\d+ to \d+ mA)/i },
  { label: 'BaseUnit type', pattern: /BU[- ]type:? ?(A\d(?:, ?A\d)*)/i },
  { label: 'Colour code', pattern: /colou?r code (CC\d+)/i },
  { label: 'Packing unit', pattern: /pack(?:ing)? ?(?:unit|quantity): (\d+ ?[a-z]+)/i },
  { label: 'Dimensions (W × H)', pattern: /WxH: ([^,;]+)/i },
]

/** The product line a description names, such as "SIMATIC ET 200SP" or "SITRANS P200", when it names one. */
export function productFamily(product: Product): string | null {
  const text = product.shortDescription.trim()
  const named = text.match(FAMILY)
  if (named) return `${named[1].toUpperCase()}${named[2]}`.trim()
  return text.match(FAMILY_SERIES)?.[0] ?? null
}

/** The rows of a product's specification table: what the catalogue holds for it, then what its description states. */
export function productSpecs(product: Product): SpecRow[] {
  const text = product.shortDescription.trim()
  const family = productFamily(product)
  const stated: SpecRow[] = [...text.matchAll(NUMBERED_INTERFACE)].map(match => ({ label: match[1].toLowerCase(), value: match[2].trim() }))
  for (const { label, pattern, value } of specExtractors) {
    const match = text.match(pattern)
    if (match) stated.push({ label, value: (value ? value(match) : match[1]).trim() })
  }
  return [
    { label: 'Order code', value: product.partNumber },
    { label: 'Manufacturer', value: PRODUCT_MANUFACTURER },
    ...(family ? [{ label: 'Product family', value: family }] : []),
    { label: 'Category', value: product.category },
    ...stated.map(row => ({ ...row, label: row.label.charAt(0).toUpperCase() + row.label.slice(1) })),
    { label: 'Availability', value: product.stock },
  ]
}

export interface CompatibilityNote {
  /** What the note is about, such as "BaseUnit". */
  subject: string
  /** The words of the product's own description that the note rests on. */
  statement: string
  /** Catalogue products whose own descriptions state the matching half. */
  matches: Product[]
}

const BASE_UNIT_TYPES = /BU[- ]type:? ?(A\d(?:, ?A\d)*)/i
const baseUnitTypes = (product: Product) => product.shortDescription.match(BASE_UNIT_TYPES)?.[1].split(/, ?/) ?? []
const isBaseUnit = (product: Product) => /^BaseUnit\b/i.test(product.name)
const states = (pattern: RegExp) => (product: Product) => pattern.test(product.shortDescription)
const needsMemoryCard = states(/SIMATIC Memory Card required/i)
const isMemoryCard = states(/MEMORY CARDS? FOR S7-1X00 CPU/i)
const needsBusAdapter = states(/BusAdapter required/i)
const isBusAdapter = states(/\bBUSADAPTER BA\b/i)
const plugsIntoG2Cpu = states(/plugs into S7[- ]1200 G2 CPU/i)
const isG2Cpu = states(/^SIMATIC S7-1200 G2: compact CPU/i)

/**
 * What a product's own description says about what it works with, each note with the catalogue products whose descriptions state the other
 * half: a module that "fits to BU-type A0" is matched with the BaseUnits described as "BU type A0", and so on. A product whose description
 * says nothing of the kind gets no notes.
 */
export function productCompatibility(product: Product, list: Product[]): CompatibilityNote[] {
  const text = product.shortDescription
  const others = list.filter(other => other.id !== product.id)
  const notes: CompatibilityNote[] = []
  const types = baseUnitTypes(product)
  if (types.length) {
    const shares = (other: Product) => baseUnitTypes(other).some(type => types.includes(type))
    notes.push(isBaseUnit(product)
      ? { subject: 'I/O and communication modules', statement: `BU type ${types.join(', ')}`, matches: others.filter(other => !isBaseUnit(other) && shares(other)) }
      : { subject: 'BaseUnit', statement: text.match(/(?:fits to|suitable for) BU[- ]type:? ?A\d(?:, ?A\d)*/i)?.[0] ?? `BU type ${types.join(', ')}`, matches: others.filter(other => isBaseUnit(other) && shares(other)) })
  }
  if (needsMemoryCard(product)) notes.push({ subject: 'Memory card', statement: text.match(/SIMATIC Memory Card required/i)?.[0] ?? '', matches: others.filter(isMemoryCard) })
  if (isMemoryCard(product)) notes.push({ subject: 'CPUs', statement: text.match(/MEMORY CARDS? FOR S7-1X00 CPU(?:\/SINAMICS)?/i)?.[0] ?? '', matches: others.filter(needsMemoryCard) })
  if (needsBusAdapter(product)) notes.push({ subject: 'BusAdapter', statement: text.match(/BusAdapter required[^,;]*/i)?.[0] ?? '', matches: others.filter(isBusAdapter) })
  if (isBusAdapter(product)) notes.push({ subject: 'CPUs', statement: text.match(/BUSADAPTER BA [^,;]+/i)?.[0] ?? '', matches: others.filter(needsBusAdapter) })
  if (plugsIntoG2Cpu(product)) notes.push({ subject: 'CPU', statement: text.match(/plugs into S7[- ]1200 G2 CPU\/backplane/i)?.[0] ?? '', matches: others.filter(isG2Cpu) })
  return notes.filter(note => note.statement)
}

/** The controller series a product's name places it in, such as "1200 G2" or "1500". */
const nameSeries = (product: Product) => product.name.match(/\b1200 G2\b|\b1[25]00\b/)?.[0] ?? null

/** Other catalogue products a buyer of this one is likely to want beside it: the same series first, then the same category. */
export function relatedProducts(product: Product, list: Product[], limit = 4): Product[] {
  const series = nameSeries(product)
  const family = productFamily(product)
  return list
    .filter(other => other.id !== product.id)
    .map((other, index) => ({
      other, index,
      score: (series && nameSeries(other) === series ? 4 : 0) + (other.category === product.category ? 2 : 0) + (family && productFamily(other) === family ? 1 : 0),
    }))
    .filter(entry => entry.score >= 2)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .slice(0, limit)
    .map(entry => entry.other)
}
