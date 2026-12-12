import { rankAugments } from './augments.js'
import { equipment } from './equipment.js'

// Public browser API. Cache requests, including concurrent requests for the
// same champion. A transient failure must never poison a subsequent retry.
const cache = new Map()
export async function loadHero(id) {
  id = String(id)
  if (!/^\d+$/.test(id)) throw new TypeError('无效的英雄编号')
  if (!cache.has(id)) {
    const request = fetch('/data/heroes/' + id + '.json')
      .then(async (response) => {
        if (!response.ok) throw new Error('无法读取英雄统计')
        const data = await response.json()
        if (data.id !== id) throw new Error('英雄编号不一致')
        return data
      })
      .catch((e) => {
        cache.delete(id)
        throw e
      })
    cache.set(id, request)
  }
  return cache.get(id)
}

const index = (records) => new Map(records.map((item) => [item.id, item]))
const unique = (values) => [...new Set((values ?? []).map(String))]
export function recommend(catalog, data, options = {}) {
  if (catalog.meta.seq !== data.seq) throw new Error('数据版本不一致，请刷新页面')
  const hero = catalog.heroes.find((h) => h.id === data.id)
  if (!hero) throw new Error('找不到该英雄')
  const cards = index(catalog.augments)
  const gear = index(catalog.items)
  const context = {
    hero,
    cards,
    gear,
    chosen: unique(options.chosenIds).filter((id) => cards.has(id)),
    owned: unique(options.ownedIds).filter((id) => gear.has(id)),
    candidates: unique(options.candidateIds),
    round: [1, 2, 3, 4].includes(options.round) ? options.round : 0,
    scenario: options.scenario,
    build: options.build,
  }
  return { augments: rankAugments(data, context), ...equipment(data, context), spells: data.spells }
}
