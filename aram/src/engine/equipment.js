import { tags } from './augments.js'

const ids = (str) => str.split(' ')
// Base forms for style inference and to avoid re-buying transformed items.
const baseForm = { 3040: '3003', 3042: '3004', 3121: '3119', 2530: '2526' }
const hydras = ids('3074 6698 3748')
const sunfires = ids('3068 6664')
const wound = ids('3033 3075 3165 6609')
const named = {
  1152: '3084',
  1156: '3089 3157',
  1318: '3157',
  1320: '6676',
  1336: '3031',
  1361: '3068 6664',
  1379: '124011',
  2140: '3074',
  2141: '3074 6698 3748',
  2143: '6610',
  2157: '6333',
  3150: '4646',
}
const hasPair = (list, a, b) => list.includes(a) && list.includes(b)
const finalItem = (id, gear) =>
  gear.get(baseForm[id] ?? id)?.kind === 'item' || ['228002', '223069', '226668'].includes(id)

// Keep AP, AD and front-line alternatives distinct on hybrid champions.
function styleOf(ids, gear) {
  const tags = ids.map((id) => gear.get(baseForm[id] ?? id)?.tags ?? [])
  const count = (tag) => tags.filter((row) => row.includes(tag)).length
  if (count('Health') >= 2 && count('Armor') + count('SpellBlock') > 0 && !count('SpellDamage') && count('Damage') < 2)
    return '坦克'
  if (count('SpellDamage') > count('Damage')) return 'AP'
  if (count('Damage') || count('CriticalStrike') || count('AttackSpeed')) return 'AD'
  return null
}

function fit(item, style) {
  const has = (tag) => item.tags.includes(tag)
  if (style === '坦克') return has('Health') || has('Armor') || has('SpellBlock') ? 5 : -15
  if (style === 'AD')
    return has('Damage') || has('CriticalStrike') || has('AttackSpeed') ? 4 : has('SpellDamage') ? -10 : 0
  if (style === 'AP')
    return has('SpellDamage') || has('ManaRegen') ? 4 : has('Damage') || has('CriticalStrike') ? -10 : 0
  return 0
}

function conflict(a, b, chosen, gear) {
  if (a === b || baseForm[a] === b || baseForm[b] === a) return true
  if (chosen.includes('1361') && hasPair(sunfires, a, b)) return false
  if (chosen.includes('2141') && hasPair(hydras, a, b)) return false
  // An owned component consumed by the recipe isn't an extra final item.
  if (gear.get(a).from.includes(b)) return false
  return gear.get(a).exclusive.includes(b) || hasPair(wound, a, b)
}

function preferences(data, { hero, gear, cards, chosen, scenario, owned }) {
  const rules = []
  const has = (tag) => chosen.some((id) => tags[tag].has(id))
  const name = (tag) => cards.get(chosen.find((id) => tags[tag].has(id))).name
  const usual = [...owned.map((k) => baseForm[k] ?? k), ...(data.builds[0]?.ids ?? [])].filter(
    (id) => gear.get(id)?.kind === 'item',
  )
  const count = (tag) => usual.filter((id) => gear.get(id).tags.includes(tag)).length
  const ap = count('SpellDamage') > count('Damage') || (!usual.length && hero.roles.includes('法师'))
  const tank = count('Health') >= 2 && (count('Armor') + count('SpellBlock') > 0 || hero.roles[0] === '坦克')
  const support = count('ManaRegen') >= 2 || (hero.roles[0] === '辅助' && !tank && ap)
  const fighter = !ap && hero.roles[0] === '战士'
  const basic = hero.roles.includes('射手') || count('AttackSpeed') > 0 || count('CriticalStrike') >= 2

  // A list means alternatives. Two distinct rules mean independent needs.
  function need(options, priority, why, first = false) {
    const candidates = ids(options).filter((id) => gear.get(id)?.kind === 'item')
    if (candidates.some((id) => owned.includes(id) || owned.some((k) => baseForm[k] === id))) return
    if (candidates.length) rules.push({ candidates, priority, why, first })
  }
  for (const key of chosen) {
    const card = cards.get(key).name
    if (named[key]) {
      for (const id of ids(named[key])) need(id, 50, card + '指定装备', key === '1152')
    }
    if (key === '1319') need(sunfires.join(' '), 46, '献祭持续提供金币')
    if (key === '1996') need(ap ? '3100 2510' : tank ? '6662' : '3078 3508', 46, '强化耀光的咒刃效果')
    if (key === '3081' && !owned.some((id) => finalItem(id, gear))) {
      const best = data.destiny.find((i) => i.style === '不拆' || i.style === styleOf(usual, gear))
      if (best) need(best.id, 48, card + '首件样本 ' + best.games + ' 场，胜率 ' + best.winRate.toFixed(1) + '%', true)
    }
    if (key === '1044' && ap) need('3116', 26, '冰寒强化技能减速')
    if (key === '3049' || key === '3265')
      need(tank ? '6662 2502 3075' : ap ? '3157' : '6333', 27, card + '利用护甲加成')
    if (key === '3264') need(tank ? '2504 4401' : ap ? '3102' : '3156 3091', 27, '秘术卫士放大额外魔抗')
    if (key === '1002') need(ap ? '3157 3152' : tank ? '2502 3190' : '6692 6610', 25, '装备急速缩短触发间隔')
    if (key === '1181') need('3748 3084', 26, '生命值提升攻击附伤')
    if (key === '1029' || key === '3086') need(ap ? '3115 2510' : '3153 6672', 29, card + '可触发攻击特效')
    if (key === '1004') need(ap ? '6655 2503' : '3161 6692', 24, '禁用大招，侧重基础技能')
  }

  if (scenario === 'armor')
    need(tank ? '3143 2502 3075' : support ? '3190 3109' : ap ? '3157' : '6333', 38, '物理伤害多，补护甲')
  if (scenario === 'magic')
    need(tank ? '2504 4401 3065' : support ? '3190' : ap ? '3102' : '3156 3091 3139', 38, '魔法伤害多，补魔抗')
  if (scenario === 'healing' && !owned.some((id) => wound.includes(id))) {
    need(
      tank ? '3075' : ap ? '3165' : fighter ? '6609 3033' : '3033 6609',
      39,
      tank ? '受普攻时施加重伤' : '重伤限制敌方回复',
    )
  }
  if (scenario === 'tanks')
    need(
      tank ? '3084 6664 3068' : ap ? '6653 3135 8010' : basic ? '3153 3036 3302' : '3071 6694 3153',
      38,
      tank ? '对抗前排，优先持续作战' : '对抗前排，补百分比伤害或穿透',
    )

  if (has('burn')) need(tank ? '3068 6664' : ap ? '6653 2503' : '3153 6672', 24, name('burn') + '搭配持续伤害')
  if (has('crit')) need(tank ? '3039' : ap ? '123430' : '3031 6676 3032', 26, name('crit') + '搭配暴击属性')
  if (has('hit') || has('attack'))
    need(
      ap && !basic ? '3115 2510' : tank ? '3748' : '3153 3124 6672',
      22,
      name(has('hit') ? 'hit' : 'attack') + '搭配攻击特效',
    )
  if (has('hp'))
    need(tank ? '3084 3083 2501' : ap ? '4633 6653 6657' : '2501 3748 3053', 22, name('hp') + '搭配生命值装备')
  if (has('mana')) need(tank ? '3119 3110' : ap ? '3003 6657 2522' : '3004', 24, name('mana') + '利用法力值')
  if (has('ap') && ap) need('3089 4645', 21, name('ap') + '搭配高法强')
  if (has('ally') && support) need('6617 6621 3504 6616', 24, name('ally') + '搭配治疗护盾')
  if (has('ult') && !chosen.includes('1004'))
    need(tank ? '3050' : ap ? '3118' : '6696 3073', 21, name('ult') + '搭配终极技能急速')
  return rules.sort((a, b) => b.priority - a.priority)
}

// Score single items on prevalence and stabilized lift, not raw late-game win
// rate. A missing observation is only eligible if a specific rule calls for it.
function rankItems(data, context, rules, allowed) {
  const { gear, owned } = context
  const samples = new Map(data.items.map((row) => [row.id, row]))
  const ranks = []
  for (const item of gear.values()) {
    if (item.kind !== 'item' || !allowed(item.id, owned)) continue
    const id = item.id,
      row = samples.get(id)
    const match = rules.filter((rule) => rule.candidates.includes(id))
    if (!row && !match.length) continue
    const share = row?.pickRate ?? 0
    const lift = row ? ((row.winRate - data.itemBase.winRate) * row.games) / (row.games + 10000) : 0
    const component = owned.find((part) => item.from.includes(part))
    const value = 3 * Math.sqrt(share) + Math.max(-3, Math.min(3, lift)) - item.cost / 1000 + (component ? 8 : 0)
    const bonus = match.reduce((n, rule) => n + rule.priority, 0)
    const reason =
      match[0]?.why ||
      (component ? '可由' + gear.get(component).name + '合成' : '该英雄成装持有率 ' + share.toFixed(1) + '%')
    ranks.push({ id, games: row?.games ?? null, winRate: row?.winRate ?? null, reason, value, priority: value + bonus })
  }
  return ranks.sort((a, b) => b.priority - a.priority)
}

function routes(data, context, rules, ranked, allowed) {
  const { gear, owned } = context
  const preferred = []
  // For choices such as two valid armor buys, favor the better-supported one.
  for (const rule of rules) {
    if (preferred.some((p) => rule.candidates.includes(p.id))) continue
    const option = ranked
      .filter(
        (i) =>
          rule.candidates.includes(i.id) &&
          allowed(
            i.id,
            preferred.map((p) => p.id),
          ),
      )
      .sort((a, b) => b.value - a.value)[0]
    if (option && !preferred.some((p) => p.id === option.id)) preferred.push({ ...rule, id: option.id })
  }
  const plans = []
  const continuing = owned.some((id) => finalItem(id, gear))
  function push(ids, reason) {
    if (ids.length !== 3 || plans.some((row) => row.ids.join() === ids.join())) return
    // The source observes precisely the FIRST three. Even a matching triple
    // cannot carry those figures once a different legendary is in inventory.
    const exact = !continuing && data.builds.find((row) => row.ids.join() === ids.join())
    const note = exact?.estimated ? '外部估算路线，隐藏统计' : exact ? '按实测成装顺序' : '推算顺序'
    plans.push({
      ids,
      games: exact?.games ?? null,
      winRate: exact?.winRate ?? null,
      reason: reason ? reason + ' · ' + note : note,
      adjusted: !exact,
    })
  }
  const paths = data.builds
    .map((build, index) => ({
      ...build,
      priority:
        -index * 2 +
        preferred.reduce((n, p) => n + (build.ids.includes(p.id) ? p.priority : 0), 0) +
        build.ids.filter((i) => owned.includes(i)).length * 9 +
        build.ids.filter((i) => gear.get(i).from.some((id) => owned.includes(id))).length * 6,
    }))
    .sort((a, b) => b.priority - a.priority)
  const fixed = preferred.filter((p) => p.priority >= 35)
  const targets = [...fixed, ...preferred.filter((p) => p.priority < 35).slice(0, 1)].slice(0, 3)
  for (const path of paths.length ? paths : [{ ids: [] }]) {
    const result = []
    const take = (id) => {
      if (result.length < 3 && allowed(id, [...owned, ...result])) result.push(id)
    }
    const first = targets.filter((t) => t.first)
    for (const t of first) take(t.id)
    // Reserve desired slots and preserve the order of the surviving real core.
    const keep = path.ids
      .filter((id) => !targets.some((t) => id === t.id) && allowed(id, [...owned, ...targets.map((t) => t.id)]))
      .slice(0, 3 - targets.length)
    for (const id of path.ids) if (keep.includes(id) || targets.some((t) => t.id === id)) take(id)
    for (const t of targets) take(t.id)
    for (const item of ranked) {
      if (result.length === 3) break
      take(item.id)
    }
    const reasons = [...new Set(targets.filter((t) => result.includes(t.id)).map((t) => t.why))]
    if (continuing) reasons.push('已购成装，列出后续三件')
    else if (owned.length && !reasons.length) reasons.push('根据已购装备调整')
    const swap = result.find((id) => !path.ids.includes(id))
    const old = path.ids.find((id) => !result.includes(id) && !owned.includes(id))
    if (swap && old) reasons.push(gear.get(swap).name + '替换' + gear.get(old).name)
    push(result, reasons.join('，'))
  }
  // Keep alternative unmodified, legal observed orders for comparison.
  for (const path of paths) {
    if (path.ids.every((id, i) => allowed(id, [...owned, ...path.ids.slice(0, i)])))
      push(path.ids, continuing ? '基于原始路线续购' : '原始路线参考')
  }
  return plans.slice(0, 3)
}

export function equipment(data, context) {
  const { chosen, gear, owned, scenario, build } = context
  const hasKind = (kind) => owned.some((id) => gear.get(id)?.kind === kind)
  const completed = owned.filter((id) => finalItem(id, gear) || gear.get(id)?.kind === 'boots')
  if (completed.length >= 6) return { builds: [], starters: [], boots: [], items: [] }
  function allowed(id, others) {
    return (
      gear.get(id)?.kind === 'item' &&
      !(chosen.includes('1004') && ['3118', '6696', '3050', '3073'].includes(id)) &&
      !others.some((key) => conflict(id, key, chosen, gear))
    )
  }
  const rules = preferences(data, context)
  const ranked = rankItems(data, context, rules, allowed)
  const builds = completed.length > 3 ? [] : routes(data, context, rules, ranked, allowed)
  const plan = (builds.find((b) => b.ids.join() === build) ?? builds[0])?.ids ?? []
  const style = styleOf([...completed, ...plan], gear)
  const score = (row) => row.priority + fit(gear.get(row.id), style)
  ranked.sort((a, b) => score(b) - score(a))
  const items = []
  for (const { id, games, winRate, reason } of ranked) {
    if (items.length === 8) break
    if (allowed(id, [...plan, ...items.map((i) => i.id)])) items.push({ id, games, winRate, reason })
  }
  const preferredBoot =
    scenario === 'armor'
      ? '3047'
      : scenario === 'magic'
        ? '3111'
        : chosen.some((id) => tags.attack.has(id) || tags.hit.has(id))
          ? '3006'
          : chosen.some((id) => tags.haste.has(id))
            ? '3158'
            : null
  const boots = hasKind('boots')
    ? []
    : data.boots
        .map((b) => ({
          ...b,
          reason:
            b.id === preferredBoot
              ? {
                  3047: '补护甲，应对普攻',
                  3111: '魔抗与韧性',
                  3006: '攻速配合所选强化',
                  3158: '技能急速配合所选强化',
                }[b.id]
              : '鞋子终局持有统计',
        }))
        .sort((a, b) => (b.id === preferredBoot) - (a.id === preferredBoot))
        .slice(0, 3)
  const starters =
    hasKind('starter') || completed.some((id) => finalItem(id, gear))
      ? []
      : data.starters.slice(0, 2).map((s) => ({
          ...s,
          reason: '守护者装备终局持有统计，无法判断购买时间',
        }))
  return { builds, starters, boots, items }
}
