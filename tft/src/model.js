import { buildSearchTokens, clean, matchesText } from './engine.js'

export const pages = ['comps', 'units', 'items', 'runes', 'artifacts', 'emblems', 'radiants']
export const listKeys = ['units', 'items', 'traits', 'runes', 'specials', 'chosen', 'options']
export const flagKeys = ['favoritesOnly', 'strict']
export function readRoute(hash) {
  const [path, query] = hash.replace(/^#\/?/, '').split('?')
  const [page, id] = path.split('/')
  const known = pages.includes(page)
  const params = new URLSearchParams(known ? query : '')
  const result = { page: known ? page : 'comps' }
  try { result.id = known ? decodeURIComponent(id || '') : '' } catch { result.id = '' }
  for (const key of listKeys) result[key] = [...new Set(params.getAll(key).filter(Boolean))]
  for (const key of flagKeys) result[key] = params.get(key) === '1'
  for (const key of ['query', 'tier', 'color', 'target', 'compare', 'first', 'second', 'unit', 'comp']) {
    result[key] = params.get(key) || ''
  }
  return result
}

export function href(page, id, fields = {}) {
  const params = new URLSearchParams()
  for (const [k, v] of Object.entries(fields)) {
    if (['page', 'id'].includes(k) || !v) continue
    if (Array.isArray(v)) v.forEach(x => params.append(k, x))
    else params.set(k, v === true ? '1' : String(v))
  }
  return '#/' + page + (id ? '/' + encodeURIComponent(id) : '') + (params.size ? '?' + params : '')
}

export function isCode(code) {
  return /^02[a-f\d]{30}TFTSet19$/.test(code)
}
export function sourceText(src) {
  if (typeof src !== 'string' || /https?:|QQ群|微信群|[?&]sign/i.test(src)) return ''
  return src
}

export function tempo(c) {
  const tags = c.tags.filter(t => /运营|节奏|级|追三|连胜|连败|速[八九89]|赌|慢[搜D]|高难/.test(t))
  return [...new Set([c.difficulty, c.tempo, ...tags].filter(Boolean))].join(' · ') || '节奏未标'
}

export function startHints(c, kb) {
  const seen = new Set()
  return c.start.filter(word => {
    const key = clean(kb.resolveItem(word)?.name || kb.resolver.resolve(word))
    if (seen.has(key) || clean(c.requires).includes(key)) return false
    seen.add(key)
    return true
  })
}

export function searchUnits(kb, query) {
  const key = clean(query)
  const exact = u => [u.name, ...u.aliases].some(n => clean(n) === key)
  const hits = key && kb.units.filter(exact)
  return hits.length ? hits : kb.units.filter(u => matchesText(u.searchTokens, query))
}

export function findItemUses(kb, item) {
  const name = kb.resolveItem(item)?.name || kb.resolver.resolve(item)
  const usage = kb.itemUsage.get(name) || kb.itemUsage.get(item)
  return usage ? [...usage.coreEntries, ...usage.altEntries] : []
}

export function specialRows(kb, page, filters) {
  // Only a listed relationship constitutes evidence for the special item.
  // Same-name ordinary builds stay explicitly separated from radiant statistics.
  return (kb.gear[page] || kb.reference[page]).flatMap(item => {
    const ordinary = page === 'radiants' && !item.matches?.length
    const rows = ordinary
      ? findItemUses(kb, item.baseName || item.name.replace(/^光明版/, '')).filter(use => !use.augment).map(use => ({
          comp: use.compName, unit: use.unit, role: use.role, isAlt: use.isAlt,
          compRow: use.compRow, score: null,
        }))
      : item.matches || []
    const matches = rows.map(m => ({
      ...m, compRow: m.compRow || kb.matchCompRow(m.comp),
      canonical: kb.resolver.resolve(m.unit),
    }))
    const base = buildSearchTokens([item.name, ...(item.aliases || []), item.tier,
      ...(kb.resolveItem(item.name.replace(/^光明版/, ''))?.aliases || [])])
    const filtered = matches.filter(m => {
      if (filters.unit && filters.unit !== m.canonical) return false
      if (filters.comp && filters.comp !== m.comp) return false
      return matchesText(base + ' ' + buildSearchTokens([m.comp, m.unit, m.canonical, ...kb.resolver.aliasesOf(m.canonical)]), filters.query)
    })
    if (!filtered.length && (filters.comp || filters.unit || !matchesText(base, filters.query))) return []
    return [{ ...item, ordinary, matches: filtered }]
  })
}

export function searchItems(kb, query, parts) {
  return [...kb.itemUsage.values()].filter(({ name, item, coreEntries, altEntries }) => {
    const tokens = buildSearchTokens([name, ...(item?.aliases || []), ...(item?.parts || []),
      ...[...coreEntries, ...altEntries].flatMap(m => [m.unit, m.compName, ...kb.resolver.aliasesOf(m.unit)])])
    const partsLeft = [...(item?.parts || [])].map(p => kb.resolver.resolve(p))
    return matchesText(tokens, query) && parts.filter(Boolean).every(part => {
      const i = partsLeft.indexOf(part)
      if (i < 0) return false
      partsLeft.splice(i, 1)
      return true
    })
  })
}

export function runeOptions(kb) {
  return kb.facets.runes.map(name => kb.resolveRune(name) || {
    name, color: 'unknown', tier: '', tags: [], description: '', icon: '',
  })
}
