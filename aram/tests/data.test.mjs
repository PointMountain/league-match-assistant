import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'
import { createHash } from 'node:crypto'
import { recommend } from '../src/engine/index.js'

const hash = (bytes) => createHash('sha256').update(bytes).digest('hex')
const json = async (file) => JSON.parse(await readFile(file))
const validRate = (v) => Number.isFinite(v) && v >= 0 && v <= 100
const sum = (rows, selector) => rows.reduce((n, row) => n + selector(row), 0)
function sample(row) {
  assert(row.games > 0 && validRate(row.winRate))
  if ('pickRate' in row) assert(validRate(row.pickRate))
}
function near(a, b) {
  assert(Math.abs(a - b) < 0.00002, a + ' 不等于 ' + b)
}

export async function verify(out) {
  const catalog = await json(out + '/catalog.json')
  const reverse = await json(out + '/augments.json')
  const sources = await json(out + '/sources.json')
  const { heroes, augments, items, spells, meta } = catalog
  assert.equal(sources.latest.seq, meta.seq)
  assert.equal(sources.latest.matches, meta.matches)
  assert.equal(meta.heroParticipations, meta.matches * 10)
  assert.equal(
    sum(heroes, (h) => h.games),
    meta.heroParticipations,
  )
  assert(Math.abs(sum(heroes, (h) => h.pickRate) - 1000) < 0.002)
  assert(Math.abs(sum(heroes, (h) => h.participationRate) - 100) < 0.002)
  const icons = new Map()
  for (const [key, { webp, sharedWith }] of Object.entries(sources.images)) {
    for (const path of [key, ...sharedWith]) icons.set('/data/icons/' + path, webp)
  }
  for (const group of [heroes, augments, items, spells]) {
    assert.equal(group.length, new Set(group.map((row) => row.id)).size)
    for (const row of group) {
      assert(row.name && typeof row.id === 'string' && /^\d+$/.test(row.id))
      assert(row.icon.startsWith('/data/icons/'))
      const bytes = await readFile(out + row.icon.slice(5))
      assert.equal(bytes.toString('ascii', 8, 12), 'WEBP')
      assert.equal(hash(bytes), icons.get(row.icon), row.icon)
      if ('description' in row)
        assert(row.description && !/[<>{}@]|%i:/.test(row.description), row.name + ' ' + row.description)
    }
  }
  const gear = new Map(items.map((row) => [row.id, row]))
  const cards = new Set(augments.map((row) => row.id))
  for (const item of items) {
    assert(Number.isFinite(item.cost))
    for (const ref of [...item.from, ...item.exclusive]) assert(gear.has(ref), item.id + ' 缺引用 ' + ref)
    for (const ref of item.exclusive) assert(gear.get(ref).exclusive.includes(item.id))
  }
  for (const card of augments) {
    assert(['silver', 'gold', 'prismatic'].includes(card.rarity))
    const r = reverse[card.id]
    assert(r.games > 0 && r.games === sum(r.heroes, (h) => h.games))
    near(r.delta, sum(r.heroes, (h) => h.games * h.delta) / r.games)
  }

  let pairs = 0,
    cores = 0,
    simulations = 0,
    itemRows = 0,
    spellPairs = 0,
    destiny = 0
  for (const h of heroes) {
    assert(h.roles.length > 0 && h.roles.every(Boolean) && h.alias && h.title)
    sample(h)
    near(h.pickRate, (h.games * 100) / meta.matches)
    assert(validRate(h.participationRate))
    near(h.participationRate, (h.games * 100) / meta.heroParticipations)
    const data = await json(out + '/heroes/' + h.id + '.json')
    assert.equal(data.id, h.id)
    assert.equal(data.seq, meta.seq)
    pairs += data.augments.length
    cores += data.builds.length
    itemRows += data.items.length
    spellPairs += data.spells.length
    destiny += data.destiny.length
    for (const a of data.augments) {
      sample(a)
      assert(cards.has(a.id))
      near(a.pickRate, (a.games * 100) / h.games)
      near(a.delta, a.winRate - h.winRate)
      assert.equal(a.lowSample, a.games < meta.lowSample)
      const other = reverse[a.id].heroes.find((row) => row.id === h.id)
      assert(other && other.games === a.games && other.delta === a.delta && other.winRate === a.winRate)
    }
    for (const s of data.spells) {
      sample(s)
      assert(s.ids.length === 2 && s.ids.every((id, i) => spells.find((spell) => spell.id === id)?.name === s.names[i]))
    }
    assert.equal(
      sum(data.spells, (s) => s.games),
      h.games,
    )
    for (const b of data.builds) {
      assert(b.ids.length === 3 && b.ids.every((id) => gear.get(id)?.kind === 'item'))
      if (!b.estimated) sample(b)
    }
    for (const kind of ['items', 'boots', 'starters', 'destiny']) {
      for (const row of data[kind]) {
        sample(row)
        assert.equal(gear.get(row.id)?.kind, { boots: 'boots', starters: 'starter' }[kind] || 'item')
        if (kind !== 'destiny')
          near(row.pickRate, (row.games * 100) / (kind === 'items' ? data.itemBase : data.holdingBase).games)
      }
    }
    for (const state of [
      {},
      { round: 1, scenario: 'armor' },
      { round: 2, scenario: 'magic', chosenIds: ['1048'] },
      { round: 3, scenario: 'healing', ownedIds: ['3036', '3111'] },
      { round: 4, scenario: 'tanks', ownedIds: ['3003'] },
      { chosenIds: ['3081'] },
      { chosenIds: ['1004'], ownedIds: data.builds[0].ids },
      { chosenIds: ['1156'], ownedIds: ['3157'] },
      { chosenIds: ['1029'], ownedIds: ['3153', '3047'] },
      { candidateIds: data.augments.slice(-4).map((a) => a.id) },
    ]) {
      const rec = recommend(catalog, data, state)
      simulations++
      const held = state.ownedIds ?? []
      if (!held.length) assert(rec.builds.length > 0 && rec.starters.length > 0 && rec.boots.length > 0, h.name)
      if (!state.chosenIds && !state.candidateIds) assert.equal(data.augments.length, rec.augments.length)
      for (const [i, row] of rec.augments.entries()) {
        assert(cards.has(row.id) && validRate(row.score) && row.reason && row.scope === 'overall')
        if (i) assert(rec.augments[i - 1].score >= row.score)
      }
      if (state.candidateIds) assert.deepEqual(new Set(rec.augments.map((a) => a.id)), new Set(state.candidateIds))
      function compatible(list) {
        for (const [i, id] of list.entries()) {
          const item = gear.get(id)
          assert(item && !held.includes(id) && !list.slice(0, i).includes(id), h.name + ' ' + id)
          for (const other of [...held, ...list.slice(0, i)]) {
            assert(!item.exclusive.includes(other) || item.from.includes(other), h.name + ' ' + id + ' 互斥 ' + other)
          }
        }
      }
      for (const b of rec.builds) {
        assert(b.ids.length === 3 && b.reason)
        compatible(b.ids)
        const observed =
          !held.some((id) => gear.get(id).kind === 'item') && data.builds.find((row) => row.ids.join() === b.ids.join())
        assert.equal(b.games, observed?.games ?? null)
        assert.equal(b.winRate, observed?.winRate ?? null)
      }
      for (const row of [...rec.items, ...rec.boots, ...rec.starters]) {
        assert(row.reason)
        compatible([row.id])
        if (row.games === null) assert.equal(row.winRate, null)
        else sample(row)
      }
      compatible([...(rec.builds[0]?.ids ?? []), ...rec.items.map((row) => row.id)])
    }
  }
  assert.equal(
    pairs,
    sum(Object.values(reverse), (row) => row.heroes.length),
  )
  return {
    heroes: heroes.length,
    augments: augments.length,
    items: items.length,
    icons: icons.size,
    pairs,
    cores,
    itemRows,
    destiny,
    spellPairs,
    simulations,
  }
}

test('大乱斗全量数据、图标和推荐规则一致', async () => {
  const result = await verify(fileURLToPath(new URL('../public/data', import.meta.url)))
  assert.equal(result.heroes, 173)
  assert.equal(result.augments, 238)
  assert.equal(result.pairs, 24052)
})
