import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import {
  matches,
  route,
  session,
  sharePath,
  indexById,
  tier,
  augTier,
  diff,
  percent,
  candidateSlots,
  placements,
  heroDB,
  setCards,
  updateSession,
} from '../src/model.js'
import { recommend } from '../src/engine/index.js'

const read = (path) => JSON.parse(readFileSync(new URL('../public/data/' + path, import.meta.url)))
const catalog = read('catalog.json')
const db = {
  hero: indexById(catalog.heroes),
  aug: indexById(catalog.augments),
  gear: indexById(catalog.items),
}
const hero = read('heroes/157.json')
test('补充卡按英雄加载、解码与撤销，原始终局目录保持不变', () => {
  const extra = JSON.parse(readFileSync(new URL('../public/hero-insights/157.json', import.meta.url)))
    .extraAugments[0]
  const root = { ...db, catalog, extras: [{ ...extra, heroIds: ['157'] }] }
  const local = heroDB(root, '157')
  const game = session({ chosenIds: [null, null, null, extra.id], slot: 1 }, local)
  assert.equal(game.chosenIds[3], extra.id)
  assert.equal(route(sharePath('157', game), root).game.chosenIds[3], extra.id)
  assert.equal(route(sharePath('44', game), root).game.chosenIds[3], null)
  assert.deepEqual(updateSession(updateSession(game, null, local), 'undo', local), game)
  assert(!db.aug.has(extra.id))
  assert(!hero.augments.some((a) => a.id === extra.id))
})
test('三张和四张识别的空位、重复、未知及已选卡均留在原位', () => {
  const slots = (slotIds, chosen = []) =>
    candidateSlots({ slotIds, candidateIds: slotIds.filter(Boolean) }, db, chosen, 3)
  assert.deepEqual(slots(['1001', null, '1047']), ['1001', null, '1047'])
  assert.deepEqual(slots([null, '1001', null, '3081']), [null, '1001', null, '3081'])
  assert.deepEqual(slots(['1001', '1001', 'bad', '3081']), ['1001', null, null, '3081'])
  assert.deepEqual(slots(['1047', '1001', '3081'], ['1001']), ['1047', null, '3081'])
  assert.deepEqual(candidateSlots({ candidateIds: ['1001', '3081'] }, db, [], 4), [
    '1001',
    '3081',
    null,
    null,
  ])
})
test('真实英雄目录能按名字、称号、别名、拼音和首字母搜索', () => {
  for (const key of ['亚索', '疾风剑豪', 'yasuo', 'YaSuo', 'jifengjianhao', 'jfjh', 'ys', '风男'])
    assert.ok(matches(db.hero.get('157'), key), key)
  assert.equal(matches(db.hero.get('157'), '提莫'), false)
  assert.equal(tier(null, 173), '–')
  assert.equal(tier(1, 173), 'T0')
  assert.equal(tier(18, 173), 'T0')
  assert.equal(tier(19, 173), 'T1')
  assert.equal(tier(173, 173), 'T4')
  assert.equal(augTier(null, 5000), '–')
  assert.equal(augTier(5, 0), '–')
  assert.equal(augTier(7.78, 124933), 'T0')
  assert.equal(augTier(7.49, 142), 'T2')
  assert.equal(augTier(1.46, 107833), 'T1')
  assert.equal(augTier(-2.14, 85175), 'T3')
  assert.equal(augTier(-4.5, 20000), 'T4')
  assert.equal(percent(null), '–')
  assert.equal(percent(undefined), '–')
  assert.equal(percent(NaN), '–')
  assert.equal(diff(null), '–')
})

test('全 173 名英雄出场率按有效对局数由原始计数直算，保留原始席位占比且不改其他分母', () => {
  const { heroes, meta } = catalog
  assert.equal(heroes.length, 173)
  assert.equal(meta.matches, 4769761)
  assert.equal(meta.heroParticipations, meta.matches * 10)
  const yasuo = db.hero.get('157')
  const tf = db.hero.get('4')
  const fiora = db.hero.get('114')
  assert.equal(yasuo.pickRate, 11.68732)
  assert.equal(percent(yasuo.pickRate), '11.69%')
  assert.equal(yasuo.participationRate, 1.16873)
  assert.equal(tf.pickRate, 11.78929)
  assert.equal(percent(tf.pickRate), '11.79%')
  assert.equal(fiora.pickRate, 6.57607)
  assert.equal(percent(fiora.pickRate), '6.58%')
  let sumPick = 0
  let sumPart = 0
  for (const h of heroes) {
    assert(Math.abs(h.pickRate - (h.games * 100) / meta.matches) < 0.00002, h.name)
    assert(Math.abs(h.participationRate - (h.games * 100) / meta.heroParticipations) < 0.00002, h.name)
    sumPick += h.pickRate
    sumPart += h.participationRate
  }
  assert(Math.abs(sumPick - 1000) < 0.002)
  assert(Math.abs(sumPart - 100) < 0.002)
  // 确认海克斯终局持有率、装备、鞋子、出门装与召唤师技能分母均未被意外改动
  const aug = hero.augments[0]
  assert(Math.abs(aug.pickRate - (aug.games * 100) / yasuo.games) < 0.00002)
  const item = hero.items[0]
  assert(Math.abs(item.pickRate - (item.games * 100) / hero.itemBase.games) < 0.00002)
  const boot = hero.boots[0]
  assert(Math.abs(boot.pickRate - (boot.games * 100) / hero.holdingBase.games) < 0.00002)
  const spell = hero.spells[0]
  assert(Math.abs(spell.pickRate - (spell.games * 100) / yasuo.games) < 0.00002)
})
test('分享保留四选一、敌方类型、已购和核心分支，并剔除不可用 ID', () => {
  const input = {
    size: 4,
    scenario: 'tanks',
    chosenIds: ['1152', '1152', 'bad'],
    candidateIds: ['1001', '1047', '3081', '1002', '1152'],
    ownedIds: ['3084', '3084', 'bad'],
    build: '3084,123430,2501',
  }
  const g = session(input, db)
  assert.deepEqual(g.chosenIds, ['1152', null, null, null])
  assert.deepEqual(g.ownedIds, ['3084'])
  assert.deepEqual(g.candidateIds, ['1001', '1047', '3081', '1002'])
  assert.deepEqual(route(sharePath('157', g), db), { page: 'hero', mini: false, id: '157', game: g })
  assert.equal(route('#/hero/invalid', db).page, 'heroes')
  assert.equal(session({ scenario: '__proto__' }, db).scenario, 'default')
  assert.deepEqual(session({ ...g, chosenIds: g.candidateIds }, db).candidateIds, [])
})
test('连用真实亚索样本，联动改变装备且不会补造统计', () => {
  const base = recommend(catalog, hero)
  const after = recommend(catalog, hero, {
    chosenIds: ['1152'],
    round: 2,
    candidateIds: ['1001', '1047', '3081'],
  })
  assert.equal(after.augments.length, 3)
  assert(after.augments.every((a) => a.scope === 'overall'))
  assert.match(after.augments.find((a) => a.id === '1001').reason, /钢化你心/)
  assert.notDeepEqual(base.builds[0].ids, after.builds[0].ids)
  assert.equal(after.builds[0].ids[0], '3084')
  assert.equal(after.builds[0].winRate, null)
  assert.equal(after.builds[0].games, null)
  assert.match(after.builds[0].reason, /心之钢/)
})

test('旧版地址和数据兼容，不丢空位或把精简模式当成构筑', () => {
  const old = route('#/play/157?chosenIds=1152,1047&scenario=magic&ownedIds=3084&size=4', db)
  assert.equal(old.page, 'hero')
  assert.deepEqual(old.game.chosenIds, ['1152', '1047', null, null])
  assert.equal(old.game.slot, 3)
  assert.equal(old.game.scenario, 'magic')
  assert.deepEqual(route('#/compact/157', db), { page: 'hero', id: '157', mini: true })
  assert.deepEqual(route('#/hero/157?mini=1', db), route('#/compact/157', db))
  assert.deepEqual(route('#/play', db), { page: 'heroes' })
  assert.deepEqual(session({ chosenIds: ['bad', '1047', '1047', '1152'] }, db).chosenIds, [
    null,
    '1047',
    null,
    '1152',
  ])
})

test('从第4格回填、替换、删除、撤销、重开、分享，保持原卡位和显式操作格', () => {
  let g = session({ slot: 4 }, db)
  function apply(changes) {
    g = updateSession(g, changes, db)
  }
  function change(slot, id) {
    apply(setCards(g, [{ id, slot }]))
  }
  change(4, '3131')
  assert.equal(g.slot, 1)
  change(1, '1001')
  change(2, '1047')
  assert.equal(setCards(g, [{ id: '3131', slot: 3 }]), null)
  change(2, '1152')
  change(2, null)
  const sparse = ['1001', null, null, '3131']
  assert.deepEqual(g.chosenIds, sparse)
  assert.equal(g.slot, 2)
  for (const mini of [true, false]) {
    const decoded = route(sharePath('157', g, mini), db)
    assert.deepEqual(decoded.game, { ...g, undo: [] })
    assert.equal(decoded.mini, mini)
  }
  g = session(JSON.parse(JSON.stringify(g)), db)
  apply('undo')
  assert.deepEqual(g.chosenIds, ['1001', '1152', null, '3131'])
  apply('undo')
  assert.equal(g.chosenIds[1], '1047')
  change(2, null)
  apply(null)
  assert.equal(g.chosenIds.filter(Boolean).length, 0)
  apply('undo')
  assert.deepEqual(g.chosenIds, sparse)
})

test('双卡优先匹配当前空位并保留已选，空位不足必须指定替换', () => {
  const g = session({ chosenIds: [null, '1001', null, '1047'], slot: 3 }, db)
  const ids = ['1058', '3048']
  assert.deepEqual(placements(g, ids), [
    { id: '1058', slot: 3 },
    { id: '3048', slot: 1 },
  ])
  const filled = updateSession(g, setCards(g, placements(g, ids)), db)
  assert.deepEqual(filled.chosenIds, ['3048', '1001', '1058', '1047'])
  assert.deepEqual(placements(filled, ids), [])
  assert.deepEqual(placements(filled, ['1058', '1152']), [{ id: '1152', slot: null }])
  assert.equal(setCards(filled, placements(filled, ['1058', '1152'])), null)
  assert.equal(
    setCards(filled, [
      { id: '1152', slot: 4 },
      { id: '3131', slot: 4 },
    ]),
    null,
  )
})
