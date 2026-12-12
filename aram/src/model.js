import { pinyin } from 'pinyin-pro'

export const SITE_NAME = '联盟对局助手'
export const CURRENT_MODE = { id: 'aram-mayhem', name: '海克斯大乱斗' }
export const qualities = { all: '全部品质', prismatic: '棱彩', gold: '黄金', silver: '白银' }
export const scenarios = {
  default: '常规对局',
  armor: '物理伤害多',
  magic: '魔法伤害多',
  healing: '回复强',
  tanks: '坦克多',
}
export const rounds = [1, 2, 3, 4]
export const tiers = ['T0', 'T1', 'T2', 'T3', 'T4']
export const tierInfo = {
  T0: '榜内前 10.5%（强力梯队）',
  T1: '10.5% – 30%',
  T2: '30% – 65%',
  T3: '65% – 95%',
  T4: '后 5%',
}
export const number = (n) => (Number.isFinite(n) ? n.toLocaleString('zh-CN') : '–')
export const percent = (n) => (Number.isFinite(n) ? n.toFixed(2) + '%' : '–')
export const diff = (n) => (Number.isFinite(n) ? (n > 0 ? '+' : '') + n.toFixed(2) : '–')
export const date = (s) =>
  String(s || '未知')
    .replace('T', ' ')
    .slice(0, 16)
export const indexById = (list) => new Map(list.map((item) => [item.id, item]))
export const clean = (s) => (s || '').toLowerCase().replace(/[\s·.'’\-!！?？]/g, '')
const nicknames = {
  Yasuo: '快乐风男 亚索 亚锁',
  Yone: '永恩 哥哥',
  LeeSin: '盲仔 瞎子 李青',
  Malphite: '石头人',
  Teemo: '提莫 蘑菇',
  MonkeyKing: '猴子 齐天大圣 孙悟空 wukong',
  Wukong: '猴子 齐天大圣',
  Jinx: '金克丝 萝莉',
  Lux: '光辉 拉克丝',
  Blitzcrank: '机器人',
  Amumu: '木木',
  MissFortune: '女枪 好运姐',
  Caitlyn: '女警',
  Ezreal: 'ez 黄毛',
  TwistedFate: '卡牌',
  Vladimir: '吸血鬼',
  Fizz: '小鱼人',
  Warwick: '狼人',
  DrMundo: '蒙多',
  MasterYi: '剑圣',
  Garen: '盖伦 德玛',
  LeBlanc: '妖姬',
  Leblanc: '妖姬',
  Thresh: '锤石',
  Nasus: '狗头',
  Riven: '瑞雯',
  Darius: '诺手',
  Renekton: '鳄鱼',
  JarvanIV: '皇子',
  Katarina: '卡特',
  Chogath: '大虫子',
  Tristana: '小炮',
  Ahri: '狐狸',
  Aatrox: '剑魔',
  Kayle: '天使',
  Morgana: '莫甘娜',
  Corki: '飞机',
  Zed: '劫',
  Vayne: 'vn 薇恩',
  Hecarim: '人马',
  Akali: '阿卡丽',
  Volibear: '狗熊',
  Leona: '日女 曙光',
  Aphelios: '月男',
  Kindred: '千珏',
  AurelionSol: '龙王',
  KogMaw: '大嘴',
  Nunu: '雪人',
  Nautilus: '泰坦',
  Pantheon: '潘森',
  Sona: '琴女',
  Lulu: '露露',
  Soraka: '奶妈',
  Malzahar: '蚂蚱',
  Karthus: '死歌',
  Gangplank: '船长',
  Kaisa: '卡莎',
  KhaZix: '螳螂',
  Khazix: '螳螂',
  Ashe: '寒冰',
  Rumble: '兰博',
  Orianna: '发条',
  Gragas: '酒桶',
  Ryze: '瑞兹 流浪',
  Brand: '火男',
  Draven: '德莱文',
  Jhin: '烬 戏命师',
  Varus: '韦鲁斯 维鲁斯',
  Veigar: '小法',
  Ziggs: '炸弹人',
  Alistar: '牛头',
  TahmKench: '蛤蟆 塔姆',
  Kled: '克烈',
  Shaco: '小丑',
  Jax: '武器',
  Anivia: '冰鸟',
  Twitch: '老鼠',
  XinZhao: '赵信',
  Tryndamere: '蛮王 蛮子',
  Rengar: '狮子狗',
  Irelia: '刀妹',
  Fiddlesticks: '稻草人 末日',
}
const keywordCache = new WeakMap()
export function matches(item, query) {
  const term = clean(query)
  if (!term) return true
  if (!keywordCache.has(item)) {
    const fields = [item.name, item.title, item.alias, nicknames[item.alias], item.id].filter(Boolean)
    const names = [item.name, item.title].filter(Boolean).map(clean).join(' ')
    const full = pinyin(names, { toneType: 'none', type: 'array', nonZh: 'consecutive' })
    keywordCache.set(
      item,
      [...fields.map(clean), clean(full.join('')), clean(full.map((x) => x[0]).join(''))].join('|'),
    )
  }
  return keywordCache.get(item).includes(term)
}

// 英雄档位按榜内名次占比分层，缺失名次不伪造。
export function tier(rank, total) {
  if (!Number.isFinite(rank) || rank < 1 || !total) return '–'
  const ratio = rank / total
  return tiers[[0.105, 0.3, 0.65, 0.95, 1].findIndex((edge) => ratio <= edge)] || '–'
}

// 海克斯档位按样本量向零收缩后的胜率差分层：shrunk = delta * games / (games + 1500)，缺失不伪造。
export function augTier(delta, games) {
  if (!Number.isFinite(delta) || !Number.isFinite(games) || games <= 0) return '–'
  const shrunk = delta * (games / (games + 1500))
  if (shrunk >= 2.2) return 'T0'
  if (shrunk >= 0.8) return 'T1'
  if (shrunk >= -0.8) return 'T2'
  if (shrunk >= -2.5) return 'T3'
  return 'T4'
}

export function uniqueIds(value, map, limit) {
  return Array.isArray(value) ? [...new Set(value.filter((id) => map.has(id)))].slice(0, limit) : []
}
// 显示与截图一一对应的槽位，确认前不把空位送入推荐引擎。
export function candidateSlots(result, db, chosenIds, size) {
  const slots =
    Array.isArray(result.slotIds) && [3, 4].includes(result.slotIds.length) ? result.slotIds : null
  const source = slots ?? result.candidateIds ?? []
  const count = slots?.length ?? (source.length >= 4 ? 4 : size)
  const seen = new Set(chosenIds)
  return Array.from({ length: count }, (_, i) => {
    const id = source[i]
    if (!db.aug.has(id) || seen.has(id)) return null
    seen.add(id)
    return id
  })
}
// 选卡用四个固定位置保存，只有传入引擎时才滤掉空位。兼容旧版顺序数组。
function snapshot(value, db) {
  const seen = new Set()
  const chosenIds = rounds.map((n) => {
    const id = Array.isArray(value?.chosenIds) ? value.chosenIds[n - 1] : null
    if (!db.aug.has(id) || seen.has(id)) return null
    seen.add(id)
    return id
  })
  const candidateIds = uniqueIds(value?.candidateIds, db.aug, 4).filter((id) => !seen.has(id))
  return {
    chosenIds,
    slot: rounds.includes(value?.slot) ? value.slot : chosenIds.indexOf(null) + 1 || 4,
    candidateIds: seen.size === 4 ? [] : candidateIds,
    ownedIds: uniqueIds(value?.ownedIds, db.gear, 6),
    scenario: Object.hasOwn(scenarios, value?.scenario) ? value.scenario : 'default',
    build: typeof value?.build === 'string' && /^\d+,\d+,\d+$/.test(value.build) ? value.build : '',
    size: value?.size === 4 || candidateIds.length > 3 ? 4 : 3,
  }
}
export function session(value, db) {
  const undo = Array.isArray(value?.undo) ? value.undo.slice(-15).map((v) => snapshot(v, db)) : []
  return { ...snapshot(value, db), undo }
}
export function updateSession(game, changes, db) {
  const { undo, ...current } = game
  if (changes === 'undo') {
    return undo.length ? { ...undo.at(-1), undo: undo.slice(0, -1) } : game
  }
  const next = snapshot(changes ? { ...current, ...changes } : null, db)
  const selectingSlot = changes && Object.keys(changes).every((k) => k === 'slot')
  return { ...next, undo: selectingSlot ? undo : [...undo.slice(-14), current] }
}
// 组合先用当前空位，再按轮次补空。空间不足必须由用户指定替换位置。
export function placements(game, ids) {
  const missing = ids.filter((id) => !game.chosenIds.includes(id))
  const empty = rounds.filter((n) => !game.chosenIds[n - 1])
  if (empty.includes(game.slot)) {
    empty.splice(empty.indexOf(game.slot), 1)
    empty.unshift(game.slot)
  }
  return missing.map((id, i) => ({ id, slot: empty[i] ?? null }))
}
export function setCards(game, changes) {
  if (!changes.length || new Set(changes.map((c) => c.slot)).size !== changes.length) return null
  const chosenIds = [...game.chosenIds]
  for (const { slot, id } of changes) {
    if (!rounds.includes(slot) || (id && chosenIds.includes(id))) return null
    chosenIds[slot - 1] = id
  }
  const last = changes.at(-1)
  const slot = last.id ? chosenIds.indexOf(null) + 1 || last.slot : last.slot
  return { chosenIds, slot, candidateIds: [], build: '' }
}
export function heroPath(id, mini = false) {
  return '#/hero/' + id + (mini ? '?mini=1' : '')
}
// 只在有对应记录的英雄上下文补充卡片。终局数据、原图鉴与其他英雄共用的目录保持原状。
export function heroDB(db, id) {
  const extra = db.extras?.filter((card) => card.heroIds.includes(id))
  if (!extra?.length) return db
  const augments = [...db.catalog.augments, ...extra]
  return { ...db, catalog: { ...db.catalog, augments }, aug: indexById(augments) }
}
export function sharePath(id, game, mini = false) {
  const query = new URLSearchParams()
  for (const key of ['chosenIds', 'slot', 'candidateIds', 'ownedIds', 'scenario', 'size', 'build']) {
    const value = game[key]
    if (value != null && String(value)) query.set(key, String(value))
  }
  if (mini) query.set('mini', '1')
  return heroPath(id) + '?' + query
}
export function route(hash, db) {
  const [path, params] = hash.slice(1).split('?')
  const [, page = 'heroes', id] = path.split('/')
  if (['play', 'compact', 'hero'].includes(page) && db.hero.has(id)) {
    const q = new URLSearchParams(params)
    const result = { page: 'hero', id, mini: page === 'compact' || q.get('mini') === '1' }
    if (['chosenIds', 'candidateIds', 'ownedIds', 'scenario', 'size', 'build'].some((k) => q.has(k))) {
      const ids = (k) => (q.get(k) || '').split(',')
      result.game = session(
        {
          chosenIds: ids('chosenIds'),
          slot: Number(q.get('slot')),
          candidateIds: ids('candidateIds'),
          ownedIds: ids('ownedIds'),
          scenario: q.get('scenario'),
          size: Number(q.get('size')),
          build: q.get('build'),
        },
        heroDB(db, id),
      )
    }
    return result
  }
  if (page === 'augments') return { page, id: db.aug.has(id) ? id : null }
  return { page: ['about', 'heroes'].includes(page) ? page : 'heroes' }
}
export function load(key, initial) {
  try {
    return JSON.parse(localStorage.getItem('xq.v1.' + key)) ?? initial
  } catch {
    return initial
  }
}
export function save(key, value) {
  try {
    localStorage.setItem('xq.v1.' + key, JSON.stringify(value))
    return true
  } catch {
    return false
  }
}
