import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { loadHero, recommend } from '../src/engine/index.js'

const read = (path) => JSON.parse(readFileSync(new URL('../public/data/' + path + '.json', import.meta.url)))
const catalog = read('catalog')
const hero = (id) => read('heroes/' + id)
const simulate = (id, options) => recommend(catalog, hero(id), options)
const card = (id, aug, options) => simulate(id, { ...options, candidateIds: [aug] }).augments[0]
const forSale = (rec) =>
  [...rec.items, ...rec.starters, ...rec.boots].map((row) => row.id).concat(rec.builds.flatMap((row) => row.ids))

test('读取失败可重试，并发及后续读取复用同一份真实英雄数据', async (t) => {
  let count = 0
  t.mock.method(globalThis, 'fetch', async (path) => {
    assert.equal(path, '/data/heroes/99.json')
    return ++count === 1 ? new Response(null, { status: 503 }) : Response.json(hero('99'))
  })
  await assert.rejects(loadHero('../index'))
  await assert.rejects(loadHero('99'))
  const [first, second] = await Promise.all([loadHero('99'), loadHero('99')])
  assert.equal(first, second)
  assert.equal(await loadHero('99'), first)
  assert.deepEqual(first, hero('99'))
  assert.equal(count, 2)
})

test('拒绝跨序号拼接，推荐过程不修改缓存', () => {
  const data = hero('99'),
    saved = structuredClone(data)
  const rec = recommend(catalog, data, { chosenIds: ['1048'], ownedIds: ['6655'] })
  assert.deepEqual(data, saved)
  assert(!rec.augments.some((row) => row.id === '1048'))
  assert.throws(() => recommend(catalog, { ...data, seq: -1 }))
})

test('四选一保留缺样本候选且按分数排序', () => {
  const data = hero('99')
  const missing = catalog.augments.find((a) => !data.augments.some((b) => a.id === b.id))
  const candidateIds = [missing.id, ...data.augments.slice(0, 3).map((a) => a.id)]
  const result = recommend(catalog, data, { candidateIds }).augments
  assert.equal(result.length, 4)
  assert.deepEqual(new Set(result.map((a) => a.id)), new Set(candidateIds))
  for (const k of ['games', 'winRate', 'delta', 'pickRate'])
    assert.equal(result.find((a) => a.id === missing.id)[k], null)
  assert(result.every((row, i) => !i || row.score <= result[i - 1].score))
})

test('小样本的极端胜率向英雄均值收缩，原始统计不改写', () => {
  // A controlled edge case in memory only. All shipped input is real data.
  const data = hero('99')
  const id = '1048',
    base = catalog.heroes.find((h) => h.id === data.id).winRate
  const score = (games) =>
    recommend(catalog, { ...data, augments: [{ id, games, delta: 100 - base, winRate: 100, lowSample: games < 3000 }] })
      .augments[0]
  assert.equal(score(1).winRate, 100)
  assert(score(1).score < 60)
  assert(score(5000).score > score(1).score)
  assert(score(5000).score <= 100)
})

test('轮次与机制只影响评分，保留终局胜率、差值和分母', () => {
  const early = card('99', '1390', { round: 1 }),
    late = card('99', '1390', { round: 4 })
  assert(early.score > late.score)
  for (const k of ['games', 'winRate', 'pickRate', 'delta']) assert.equal(early[k], late[k])
  assert.equal(late.scope, 'overall')
  assert(card('222', '1225', { chosenIds: ['1029'] }).score > card('222', '1225').score)
  assert(card('99', '1088', { chosenIds: ['1004'] }).score < card('99', '1088').score)
  assert(card('99', '1318', { ownedIds: ['3157'] }).score > card('99', '1318').score)
})

test('法师、射手、坦克各有联动，推算路线不继承原三件套样本', () => {
  for (const [id, aug, expected] of [
    ['99', '1048', ['123430']],
    ['222', '1225', ['3153']],
    ['14', '1361', ['3068', '6664']],
  ]) {
    const before = simulate(id).builds[0],
      after = simulate(id, { chosenIds: [aug] }).builds[0]
    assert(before.games > 0 && before.winRate > 0)
    assert.notDeepEqual(before.ids, after.ids)
    assert(expected.every((key) => after.ids.includes(key)))
    assert.equal(after.games, null)
    assert.equal(after.winRate, null)
    assert.match(after.reason, /替换/)
  }
})

test('命运之武器仅用第一件记录，已完成首件不推断下一件有同样统计', () => {
  const head = hero('99').destiny[0]
  const result = simulate('99', { chosenIds: ['3081'] }).builds[0]
  assert.equal(result.ids[0], head.id)
  assert(result.reason.includes(String(head.games)))
  assert(!simulate('99', { chosenIds: ['3081'], ownedIds: ['6655'] }).builds[0].reason.includes('首件样本'))
})

test('真实三件套保留样本，原表估算局数不伪装为实测', () => {
  const observed = simulate('222', { chosenIds: ['1320'] }).builds[0]
  const exact = hero('222').builds.find((b) => b.ids.join() === observed.ids.join())
  assert(exact && exact.games === observed.games && exact.winRate === observed.winRate)
  for (const b of hero('234').builds.filter((row) => row.estimated)) {
    assert.equal(b.games, null)
    assert.equal(b.winRate, null)
  }
})

test('物理、魔法、重伤和前排情境选不同装备，鞋子随场景变化', () => {
  const run = (scenario) => simulate('99', { scenario })
  assert(run('armor').builds[0].ids.includes('3157'))
  assert.equal(run('armor').boots[0].id, '3047')
  assert(run('magic').builds[0].ids.includes('3102'))
  assert.equal(run('magic').boots[0].id, '3111')
  assert(run('healing').builds[0].ids.includes('3165'))
  assert(run('tanks').builds[0].ids.some((id) => ['6653', '3135', '8010'].includes(id)))
})

test('排除已有、互斥和已升级装备，散件仍可合成，六格成装时停止建议', () => {
  const ownedIds = ['3040', '3036', '3111']
  const rec = simulate('222', { ownedIds, scenario: 'healing' })
  for (const id of [...ownedIds, '3003', '6673', '3156', '3033', '3071', '3302', '6694'])
    assert(!forSale(rec).includes(id), id)
  assert.deepEqual(rec.boots, [])
  assert.deepEqual(rec.starters, [])
  assert(!rec.items.some((i) => rec.builds[0].ids.includes(i.id)))
  assert(simulate('99', { ownedIds: ['1001'] }).boots.length > 0)
  assert(simulate('99', { ownedIds: ['3070'], chosenIds: ['1311'] }).builds[0].ids.includes('3003'))
  assert.equal(forSale(simulate('222', { ownedIds: ['3006', '3032', '3085', '3031', '3036', '3153'] })).length, 0)
})

test('任务专属合成仅在对应卡片解锁，回归基本功时排除大招装', () => {
  const hydras = ['3074', '6698', '3748']
  assert(hydras.every((id) => simulate('64', { chosenIds: ['2141'] }).builds[0].ids.includes(id)))
  assert(!forSale(simulate('64', { ownedIds: ['3074'] })).some((id) => hydras.includes(id)))
  assert(!forSale(simulate('14', { ownedIds: ['3068'] })).includes('6664'))
  const result = simulate('1', { chosenIds: ['1004'] })
  assert(!forSale(result).some((id) => ['3118', '6696', '3050', '3073'].includes(id)))
})
