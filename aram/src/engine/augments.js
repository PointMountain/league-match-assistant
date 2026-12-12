// Small auditable mechanism groups. An ID may belong to several groups. The
// values are rule points, never extra wins or percentage points of win rate.
const group = (ids) => new Set(ids.split(' '))
export const tags = {
  crit: group('1047 1048 1077 1080 1092 1118 1328 1336 1415 2009 2010 2016 3018 3123'),
  hit: group('1029 1036 1051 1058 1074 1087 1225 2010 2016 3052 3058 3086 3129'),
  attack: group(
    '1022 1054 1071 1079 1081 1087 1115 1129 1134 1170 1181 1225 1322 1328 1379 2009 2010 2096 2135 3016 3048 3052 3058 3078 3085 3088 3131 3132 3134',
  ),
  growth: group(
    '1136 1152 1154 1156 1204 1320 1353 1361 1375 1388 1390 2055 2083 2100 2102 2103 2116 2141 3016 3048 3053 3081 3132',
  ),
  ap: group('1030 1097 1129 1156 1180 1205 1332 1390 2009 3059 3094'),
  haste: group('1004 1019 1030 1045 1058 1068 1098 1103 1113 1150 1151 1373 1388 2018 2100 2123 3060'),
  hp: group('1001 1013 1041 1056 1134 1152 1181 1353 1375 1401 2102 3053'),
  resist: group('1001 1063 1149 1324 2076 2138 3049 3134 3263 3264 3265'),
  ally: group('1005 1037 1076 1095 1118 1141 1324 1331 1379 1420 2004 2104 2133 2144 3025 3149 3163'),
  burn: group('1036 1045 1092 1319 1361 2102 3086'),
  mana: group('1056 1311 3036 3051 3059'),
  dash: group('1019 1027 1063 1073 1315 2064'),
  snow: group('1329 1358 1392 2088'),
  ult: group('1011 1088 1112 1194 1211 1344 1349 1413 3055 3118'),
  speed: group('1026 1073 1081 1098 1105 1305 1322 1373 2026 2125'),
  pierce: group('1028 1084 1133 1195 2083 2098'),
  shield: group('1018 1057 1180 1314 1315 1333 1344 2131 3051'),
}
const roleTags = {
  法师: ['ap', 'haste', 'burn'],
  射手: ['attack', 'hit', 'crit'],
  坦克: ['hp', 'resist', 'shield'],
  战士: ['hp', 'attack', 'resist'],
  刺客: ['dash', 'speed', 'pierce'],
  辅助: ['ally', 'haste'],
}
const links = [
  ['hit', 'attack', '攻速与攻击特效联动'],
  ['crit', 'crit', '暴击几率与触发收益衔接'],
  ['hit', 'hit', '攻击特效联动'],
  ['ally', 'shield', '治疗与护盾联动'],
  ['hp', 'resist', '生命值与双抗互补'],
  ['hp', 'hp', '放大生命值收益'],
  ['burn', 'burn', '持续伤害联动'],
  ['ally', 'ally', '强化友军治疗与护盾'],
  ['ap', 'haste', '法强与技能频率互补'],
  ['mana', 'mana', '法力消耗与上限联动'],
  ['dash', 'dash', '位移触发联动'],
  ['snow', 'snow', '共享雪球触发条件'],
  ['speed', 'speed', '移速加成联动'],
  ['ult', 'ult', '终极技能联动'],
]
const equipmentTags = {
  crit: 'CriticalStrike',
  hit: 'OnHit',
  attack: 'AttackSpeed',
  ap: 'SpellDamage',
  hp: 'Health',
  haste: 'AbilityHaste',
  mana: 'Mana',
  speed: 'NonbootsMovement',
}
const conflict = (a, b) =>
  (a === '1004' && tags.ult.has(b)) ||
  (a === '2018' && (tags.attack.has(b) || tags.hit.has(b))) ||
  (a === '1205' && b === '1206') ||
  (a === '3063' && tags.hp.has(b)) ||
  (a === '1134' && ['1071', '1115', '1170', '3052'].includes(b))
const synergy = (a, b) =>
  links.find(([x, y]) => (tags[x].has(a) && tags[y].has(b)) || (tags[y].has(a) && tags[x].has(b)))

function timing(id, round) {
  if (!round) return null
  if (id === '12317') return round > 2 ? [4, '后期可转换更多已有强化'] : [-3, '早期可转换的强化较少']
  if (round === 2 && (id === '1390' || id === '1375')) return [5, '第二轮有初始属性补偿']
  if (tags.growth.has(id)) return round <= 2 ? [4, '早拿更有时间积累'] : [-4, '剩余成长时间较短']
  if (round >= 3 && ['1384', '1047', '1034', '1084', '1301', '1305', '1389'].includes(id)) return [3, '后期可立即受益']
  return null
}

export function rankAugments(data, { hero, cards, gear, owned, chosen, candidates, round, scenario }) {
  const rows = new Map(data.augments.map((row) => [row.id, row]))
  const ids = candidates.length ? candidates : [...rows.keys()].filter((id) => !chosen.includes(id))
  return ids
    .map((id) => {
      const row = rows.get(id) ?? { id, games: null, winRate: null, pickRate: null, delta: null, lowSample: true }
      const weight = row.games ? row.games / (row.games + 1500) : 0
      const smoothed = (row.delta ?? 0) * weight
      let points = 47 + 2.8 * smoothed + 5 * weight
      const why = []
      function add(n, message) {
        points += n
        why.push(message + (n > 0 ? ' +' : ' ') + n)
      }

      const block = chosen.find((other) => conflict(id, other) || conflict(other, id))
      if (block) add(-23, '与' + cards.get(block).name + '机制冲突')
      else {
        for (const other of chosen) {
          const link = synergy(id, other)
          if (link) {
            add(8, cards.get(other).name + '·' + link[2])
            break
          }
        }
      }
      const stage = timing(id, round)
      if (stage) add(...stage)
      const required = owned
        .map((k) => gear.get(k))
        .find((item) => item && cards.get(id)?.description.includes(item.name) && item.kind === 'item')
      const equipped = owned
        .map((k) => gear.get(k))
        .find(
          (item) =>
            item && Object.entries(equipmentTags).some(([name, tag]) => tags[name].has(id) && item.tags.includes(tag)),
        )
      if (required) add(7, '已购' + required.name)
      else if (equipped) add(3, '契合' + equipped.name)
      if (scenario === 'armor' && ['3265', '3263', '3049'].includes(id)) add(4, '针对物理伤害')
      if (scenario === 'magic' && ['3264', '3263', '1034'].includes(id)) add(4, '针对魔法伤害')
      if (scenario === 'tanks' && tags.pierce.has(id)) add(4, '对抗前排')
      const role = hero.roles.find((role) => roleTags[role]?.some((k) => tags[k].has(id)))
      if (role) add(role === hero.roles[0] ? 3 : 2, role + '定位')
      const reason = [
        row.games ? '收缩后差值 ' + (smoothed > 0 ? '+' : '') + smoothed.toFixed(1) + ' 点' : '无该英雄样本，仅看机制',
        ...why,
      ].join(' · ')
      return { ...row, scope: 'overall', score: Math.min(100, Math.max(0, Math.round(points))), reason }
    })
    .sort((a, b) => b.score - a.score || b.games - a.games)
}
