import { SEARCH_SYNONYM_GROUPS } from "./searchSynonyms"

const SYNONYM_MAP = buildSynonymMap()
const MIN_FUZZY_LENGTH = 5
const MAX_FUZZY_DISTANCE = 1

export type CompiledSearch = {
  raw: string
  tokens: string[]
}

function buildSynonymMap (): Map<string, Set<string>> {
  const map = new Map<string, Set<string>>()
  for (const group of SEARCH_SYNONYM_GROUPS) {
    const normalized = group.map((w) => normalizeToken(w))
    for (const word of normalized) {
      let set = map.get(word)
      if (!set) {
        set = new Set<string>()
        map.set(word, set)
      }
      for (const other of normalized) {
        if (other !== word) set.add(other)
      }
    }
  }
  return map
}

export function normalizeToken (value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[_]+/g, " ")
    .replace(/['']/g, "")
}

function tokenize (query: string): string[] {
  return normalizeToken(query)
    .split(/[\s,;/]+/)
    .flatMap((part) => part.split("-"))
    .map((t) => t.replace(/[^a-z0-9]/g, ""))
    .filter(Boolean)
}

function singularize (word: string): string {
  if (word.length < 3) return word
  if (word.endsWith("ies") && word.length > 4) return `${word.slice(0, -3)}y`
  if (/(?:ches|shes|xes|zes|ses)$/.test(word)) return word.slice(0, -2)
  if (word.endsWith("s") && !word.endsWith("ss")) return word.slice(0, -1)
  return word
}

function expandToken (token: string): string[] {
  const base = normalizeToken(token)
  const variants = new Set<string>([base, singularize(base)])

  if (base.includes("-")) {
    for (const part of base.split("-")) {
      if (part) variants.add(part)
      variants.add(singularize(part))
    }
  }

  const addSynonyms = (word: string) => {
    const syns = SYNONYM_MAP.get(word)
    if (!syns) return
    for (const s of syns) {
      variants.add(s)
      variants.add(singularize(s))
    }
  }

  for (const v of [...variants]) {
    addSynonyms(v)
  }

  return [...variants].filter((v) => v.length > 0)
}

function levenshtein (a: string, b: string): number {
  if (a === b) return 0
  if (a.length === 0) return b.length
  if (b.length === 0) return a.length

  let prev = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 0; i < a.length; i++) {
    const curr = [i + 1]
    for (let j = 0; j < b.length; j++) {
      const cost = a[i] === b[j] ? 0 : 1
      curr.push(
        Math.min(curr[j]! + 1, prev[j + 1]! + 1, prev[j]! + cost)
      )
    }
    prev = curr
  }
  return prev[b.length]!
}

function haystackWords (hay: string): string[] {
  return hay
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .split(/\s+/)
    .filter(Boolean)
}

function termMatchesHay (term: string, hay: string, hayWords: string[]): boolean {
  if (term.length === 0) return false
  if (hay.includes(term)) return true

  for (const word of hayWords) {
    if (word.includes(term) || term.includes(word)) return true
    if (word.length >= MIN_FUZZY_LENGTH && term.length >= MIN_FUZZY_LENGTH) {
      if (levenshtein(word, term) <= MAX_FUZZY_DISTANCE) return true
    }
  }
  return false
}

export function compileSearchQuery (query: string): CompiledSearch {
  const raw = query.trim()
  return {
    raw,
    tokens: tokenize(raw)
  }
}

export function textMatchesSearch (haystack: string, compiled: CompiledSearch): boolean {
  if (!compiled.raw) return true

  const hay = normalizeToken(
    haystack.replace(/-/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2")
  )
  const hayWords = haystackWords(hay)

  if (compiled.tokens.length === 0) {
    const terms = expandToken(compiled.raw.replace(/\s+/g, ""))
    return terms.some((t) => termMatchesHay(t, hay, hayWords))
  }

  return compiled.tokens.every((token) => {
    const terms = expandToken(token)
    return terms.some((t) => termMatchesHay(t, hay, hayWords))
  })
}

export function scoreSearchMatch (haystack: string, compiled: CompiledSearch): number {
  if (!compiled.raw) return 0

  const hay = normalizeToken(
    haystack.replace(/-/g, " ").replace(/([a-z])([A-Z])/g, "$1 $2")
  )
  const hayWords = haystackWords(hay)
  let score = 0

  for (const token of compiled.tokens.length ? compiled.tokens : tokenize(compiled.raw)) {
    const terms = expandToken(token)
    let best = 0
    for (const term of terms) {
      if (hay === term) best = Math.max(best, 120)
      else if (hay.startsWith(term)) best = Math.max(best, 100)
      else if (hayWords.some((w) => w === term)) best = Math.max(best, 90)
      else if (hay.includes(term)) {
        const pts = term !== token && SYNONYM_MAP.has(token) ? 55 : 70
        best = Math.max(best, pts)
      } else if (hayWords.some((w) => levenshtein(w, term) <= MAX_FUZZY_DISTANCE)) {
        best = Math.max(best, 40)
      }
    }
    if (best === 0) return 0
    score += best
  }

  return score
}