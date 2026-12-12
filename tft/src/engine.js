import { pinyin } from 'pinyin-pro'

export const SITE_NAME = '联盟对局助手'
export const CURRENT_MODE = { id: 'tft-s19', name: '云顶之弈' }
export const OTHER_MODE = { id: 'aram-mayhem', name: '海克斯大乱斗', href: '../#/heroes' }

export const TIER_ORDER = ['S+', 'S', 'S-', 'A+', 'A', 'A-', 'B+', 'B', 'B-', 'C', 'D']

export const STATUS_LABEL = {
  ready: '云顶可用',
  draft: '施工/调试中',
  mobile: '仅金铲铲',
}

export const RUNE_COLOR_MAP = {
  silver: 'silver',
  白银: 'silver',
  银: 'silver',
  银色: 'silver',
  gold: 'gold',
  黄金: 'gold',
  金: 'gold',
  金色: 'gold',
  prismatic: 'prismatic',
  棱彩: 'prismatic',
  彩: 'prismatic',
  彩色: 'prismatic',
}

export const RUNE_COLOR_LABEL = {
  silver: '白银',
  gold: '黄金',
  prismatic: '棱彩',
  unknown: '未标品质',
}

// 常见中文/英文/简称别名词典（仅用于查找匹配，不篡改原表展示名称）
export const COMMON_ALIASES = {
  薇恩: ['VN', 'vn', '维恩', '暗夜猎手'],
  格雷福斯: ['男枪', '法外狂徒'],
  贾克斯: ['武器', '武器大师'],
  泽丽: ['电妹', '祖安花火'],
  弗拉基米尔: ['吸血鬼', '猩红收割者'],
  永恩: ['哥哥', '封魔剑魂'],
  阿狸: ['狐狸', '九尾妖狐'],
  奇亚娜: ['元素女皇'],
  凯尔: ['天使', '正义天使'],
  吉格斯: ['炸弹', '炸弹人', '爆破鬼才'],
  阿利斯塔: ['牛头', '牛牛', '老牛'],
  阿萝拉: ['兔兔', '双界灵兔'],
  烬: ['戏命师'],
  璐璐: ['露露', '仙灵女巫'],
  艾希: ['寒冰', '寒冰射手'],
  德莱文: ['荣耀行刑官'],
  佛耶戈: ['破败王', '破败之王'],
  卡莎: ['虚空之女'],
  妮蔻: ['万花通灵'],
  金克丝: ['暴走萝莉', '萝莉'],
  玛尔扎哈: ['蚂蚱', '虚空先知'],
  拉克丝: ['光辉', '光辉女郎'],
  莎弥拉: ['沙漠玫瑰'],
  赛娜: ['涤魂圣枪'],
  霞: ['逆羽'],
  伊泽瑞尔: ['EZ', 'ez', '探险家', '黄毛'],
  奎桑提: ['老黑', '纳祖芒荣耀'],
  雷克顿: ['鳄鱼', '荒漠屠夫'],
  奥拉夫: ['狂战士'],
  莉莉娅: ['小鹿', '含羞蓓蕾'],
  凯南: ['狂暴之心', '电耗子'],
  萨勒芬妮: ['芬妮', '拉芬妮', '星籁歌姬'],
  厄斐琉斯: ['月男', '残月之肃'],
  亚索: ['快乐风男', '疾风剑豪'],
  巴德: ['星界游神'],
  卡特琳娜: ['卡特', '不祥之刃'],
  凯隐: ['凯影', '影流之镰'],
  瑟提: ['腕豪', '劲夫'],
  伊莉丝: ['蜘蛛', '蜘蛛女皇'],
  安妮: ['黑暗之女', '火女'],
  莫德凯撒: ['铁男', '铁铠冥魂'],
  厄运小姐: ['女枪', '赏金', '好运姐'],
  崔斯特: ['卡牌', '卡牌大师'],
  娑娜: ['琴女', '琴瑟仙女'],
  斯莫德: ['小火龙', '炽炎雏龙'],
  盖伦: ['德玛', '德玛西亚之力'],
  墨菲特: ['石头人', '熔岩巨兽'],
  布里茨: ['机器人', '蒸汽机器人'],
  泰坦: ['诺提勒斯', '深海泰坦'],
  烈娜塔: ['炼金男爵'],
  俄洛伊: ['海兽祭司', '触手妈'],
  约里克: ['掘墓', '牧魂人'],
  锤石: ['魂锁典狱长'],
  阿卡丽: ['离群之刺'],
  卢锡安: ['圣枪游侠', '奥巴马'],
  波比: ['圣锤之毅'],
  // 常见装备简称
  鬼索的狂暴之刃: ['羊刀'],
  无尽之刃: ['无尽'],
  珠光护手: ['法爆'],
  朔极之矛: ['青龙刀'],
  蓝霸符: ['蓝buff', '蓝BUFF'],
  红霸符: ['红buff', '红BUFF'],
  海克斯科技枪刃: ['科技枪'],
  石像鬼石板甲: ['板甲'],
  狂徒铠甲: ['狂徒'],
  棘刺背心: ['反甲'],
  巨龙之爪: ['龙牙'],
  莫雷洛秘典: ['鬼书'],
  最后的轻语: ['轻语'],
  巨人杀手: ['巨杀'],
  正义之手: ['正义'],
  汲取剑: ['饮血', '饮血剑'],
  泰坦的坚决: ['泰坦'],
  斯特拉克的挑战护手: ['血手'],
  圣盾使的誓约: ['冰甲'],
  适应性头盔: ['头盔'],
  纳什之牙: ['纳什'],
  灭世者的死亡之帽: ['大帽', '帽子'],
  斯塔缇克电刃: ['电刀'],
  大天使之杖: ['大天使'],
  日炎斗篷: ['日炎'],
  薄暮法袍: ['薄暮'],
  夜之锋刃: ['夜锋'],
  海妖之怒: ['海妖'],
  强袭者的链枷: ['破防', '破防者'],
  振奋盔甲: ['振奋', '绿甲'],
  虚空之杖: ['法穿棒', '虚空棒'],
  反曲之弓: ['攻速', '弓'],
  暴风大剑: ['大剑'],
  无用大棒: ['大棒'],
  女神之泪: ['眼泪', '水滴'],
  锁子甲: ['护甲'],
  负极斗篷: ['魔抗', '斗篷'],
  巨人腰带: ['腰带'],
  拳套: ['暴击拳套', '暴击'],
  金铲铲: ['铲子'],
  金锅锅: ['锅'],
}

export function clean(str) {
  return String(str || '')
    .toLowerCase()
    .replace(/[\s·.'’\-—–_/\\()（）【】[\]「」!！?？:：,，、;；]+/g, '')
}

export function assetUrl(path) {
  if (!path || typeof path !== 'string') return ''
  const s = path.trim().replace(/^\.?\//, '')
  if (!/^data\/[\w\u3400-\u9fff ./()+-]+\.(png|webp|jpe?g|svg)$/i.test(s) || s.includes('..')) return ''
  return './' + s
}

export function tierRank(tier) {
  const t = String(tier || '').trim().toUpperCase()
  const idx = TIER_ORDER.indexOf(t)
  return idx === -1 ? 99 : idx
}

export function normalizeRuneColor(color) {
  const raw = String(color || '').trim().toLowerCase()
  return RUNE_COLOR_MAP[raw] || RUNE_COLOR_MAP[String(color || '').trim()] || 'unknown'
}

export function isRealText(val) {
  const s = String(val || '').trim()
  return Boolean(s && s !== '/' && s !== '-' && s !== '–' && s !== '无' && s !== '暂无')
}

export function formatNum(n, digits = 2) {
  return typeof n === 'number' && Number.isFinite(n) ? n.toFixed(digits) : '–'
}

export function formatPct(n, digits = 1) {
  return typeof n === 'number' && Number.isFinite(n) ? `${n.toFixed(digits)}%` : '–'
}

export function formatDelta(n, digits = 2) {
  if (typeof n !== 'number' || !Number.isFinite(n)) return '–'
  return `${n > 0 ? '+' : ''}${n.toFixed(digits)}`
}

const pinyinCache = new Map()
const synonyms = new Map()
for (const [name, aliases] of Object.entries(COMMON_ALIASES)) {
  const tokens = [name, ...aliases].map(clean)
  for (const key of tokens) synonyms.set(key, [...(synonyms.get(key) || []), ...tokens])
}
export function buildSearchTokens(texts) {
  const raw = texts.filter(Boolean).map((x) => String(x))
  if (raw.length > 1) return raw.map(item => buildSearchTokens([item])).join(' ')
  const joined = raw.join(' ')
  if (!joined.trim()) return ''
  if (pinyinCache.has(joined)) return pinyinCache.get(joined)
  const parts = []
  for (const item of raw) {
    const c = clean(item)
    if (c) parts.push(c)
    // Add known aliases for any matched key
    parts.push(...(synonyms.get(c) || []))
    if (item.length < 24 && /[\u4e00-\u9fa5]/.test(item)) {
      try {
        parts.push(clean(pinyin(item, { toneType: 'none', type: 'string' })))
        parts.push(clean(pinyin(item, { pattern: 'first', toneType: 'none', type: 'string' })))
      } catch {
        // ignore pinyin edge errors
      }
    }
  }
  const out = [...new Set(parts.filter(Boolean))].join(' ')
  if (pinyinCache.size > 4000) pinyinCache.clear()
  pinyinCache.set(joined, out)
  return out
}

export function matchesText(haystackTokens, query) {
  const terms = String(query || '')
    .trim()
    .split(/[\s,，、;；]+/)
    .map(clean)
    .filter(Boolean)
  if (!terms.length) return true
  return terms.every((t) => haystackTokens.includes(t))
}

export function splitQueryTerms(query) {
  return String(query || '')
    .trim()
    .split(/[\s,，、;；]+/)
    .map((x) => x.trim())
    .filter(Boolean)
}

export function buildAliasResolver(reference) {
  const canonByClean = new Map()
  const aliasesByCanon = new Map()

  const register = (canon, aliasList = []) => {
    const name = String(canon || '').trim()
    if (!name) return
    const key = clean(name)
    if (!canonByClean.has(key)) canonByClean.set(key, name)
    const set = aliasesByCanon.get(name) || new Set()
    for (const a of aliasList) {
      const trimmed = String(a || '').trim()
      if (!trimmed || trimmed === name) continue
      set.add(trimmed)
      const ak = clean(trimmed)
      if (ak && !canonByClean.has(ak)) canonByClean.set(ak, name)
    }
    aliasesByCanon.set(name, set)
  }

  // First register reference.units so official names win
  for (const u of reference?.units || []) register(u.name)
  for (const it of reference?.items || []) register(it.name)
  for (const u of reference?.units || []) {
    const extra = COMMON_ALIASES[u.name] || []
    register(u.name, [...(u.aliases || []), ...extra])
  }
  // Then register common aliases for units/items not yet registered
  for (const [canon, alts] of Object.entries(COMMON_ALIASES)) {
    register(canon, alts)
  }

  return {
    resolve(rawName) {
      const s = String(rawName || '').trim()
      if (!s) return ''
      return canonByClean.get(clean(s)) || s
    },
    aliasesOf(canonName) {
      return [...(aliasesByCanon.get(canonName) || [])]
    },
  }
}

export function normalizeGuides(raw) {
  const data = raw && typeof raw === 'object' ? raw : {}
  const meta = data.meta && typeof data.meta === 'object' ? data.meta : {}
  const comps = Array.isArray(data.comps)
    ? data.comps.map((c, idx) => ({
        row: Number.isFinite(Number(c?.row)) ? Number(c.row) : idx + 1,
        name: String(c?.name || '').trim() || `未命名阵容 #${idx + 1}`,
        tier: String(c?.tier || '').trim() || '未分档',
        status: ['ready', 'draft', 'mobile'].includes(c?.status) ? c.status : 'draft',
        main: String(c?.main || '').trim(),
        aliases: Array.isArray(c?.aliases) ? c.aliases : [],
        tierUncertain: Boolean(c?.tierUncertain),
        requiresImage: c?.requiresImage || '',
        capImage: c?.capImage || '',
        boardNote: c?.boardNote || '',
        codeUnits: Array.isArray(c?.codeUnits) ? c.codeUnits : [],
        code: String(c?.code || '').trim(),
        requires: String(c?.requires || '').trim(),
        cap: String(c?.cap || '').trim(),
        note: String(c?.note || '').trim(),
        image: String(c?.image || '').trim(),
        portrait: String(c?.portrait || '').trim(),
        units: Array.isArray(c?.units) ? c.units.filter(Boolean).map(String) : [],
        start: Array.isArray(c?.start) ? c.start.filter(Boolean).map(String) : [],
        stages: Array.isArray(c?.stages)
          ? c.stages
              .filter((s) => s && (s.stage || s.level || s.plan))
              .map((s) => ({
                stage: String(s.stage || '').trim(),
                level: String(s.level || '').trim(),
                plan: String(s.plan || '').trim(),
              }))
          : [],
        builds: Array.isArray(c?.builds)
          ? c.builds
              .filter((b) => b && b.unit)
              .map((b) => ({
                unit: String(b.unit || '').trim(),
                role: String(b.role || '').trim(),
                items: Array.isArray(b.items) ? b.items.filter(Boolean).map(String) : [],
                alts: Array.isArray(b.alts) ? b.alts.filter(Boolean).map(String) : [],
                artifacts: Array.isArray(b.artifacts) ? b.artifacts.filter(Boolean).map(String) : [],
                emblems: Array.isArray(b.emblems) ? b.emblems.filter(Boolean).map(String) : [],
                note: String(b.note || '').trim(),
              }))
          : [],
        augments: Array.isArray(c?.augments) ? c.augments.filter(Boolean).map(String) : [],
        tags: Array.isArray(c?.tags) ? c.tags.filter(Boolean).map(String) : [],
        // Preserve helpful optional fields if provided by data worker
        positioning: String(c?.positioning || '').trim(),
        difficulty: String(c?.difficulty || '').trim(),
        tempo: String(c?.tempo || '').trim(),
        unverified: Array.isArray(c?.unverified) ? c.unverified : [],
      }))
    : []
  return { meta, comps }
}

export function normalizeReference(raw) {
  const data = raw && typeof raw === 'object' ? raw : {}
  const meta = data.meta && typeof data.meta === 'object' ? data.meta : {}
  const toNumOrNull = (v) => {
    if (v === null || v === undefined || v === '') return null
    const n = Number(v)
    return Number.isFinite(n) ? n : null
  }
  const runes = Array.isArray(data.runes)
    ? data.runes
        .filter((r) => r && r.name)
        .map((r) => ({
          ...r,
          name: String(r.name).trim(),
          tier: String(r.tier || '').trim(),
          color: normalizeRuneColor(r.color),
          rawColor: String(r.color || '').trim(),
          description: String(r.description || '').trim(),
          tags: Array.isArray(r.tags) ? r.tags.filter(Boolean).map(String) : [],
          icon: String(r.icon || '').trim(),
          source: String(r.source || '').trim(),
        }))
    : []
  const normSpecial = (list) =>
    Array.isArray(list)
      ? list
          .filter((x) => x && x.name)
          .map((x) => ({
            ...x,
            name: String(x.name).trim(),
            tier: String(x.tier || '').trim(),
            icon: String(x.icon || '').trim(),
            note: String(x.note || '').trim(),
            matches: Array.isArray(x.matches)
              ? x.matches
                  .filter((m) => m && (m.comp || m.unit))
                  .map((m) => ({
                    ...m,
                    comp: String(m.comp || '').trim(),
                    unit: String(m.unit || '').trim(),
                    score: toNumOrNull(m.score),
                  }))
              : [],
          }))
      : []
  const artifacts = normSpecial(data.artifacts)
  const emblems = normSpecial(data.emblems)
  const radiants = Array.isArray(data.radiants)
    ? data.radiants
        .filter((x) => x && x.name)
        .map((x) => ({
          ...x,
          name: String(x.name).trim(),
          games: String(x.games ?? '').trim(),
          pick: toNumOrNull(x.pick),
          avg: toNumOrNull(x.avg),
          delta: toNumOrNull(x.delta),
          top4: toNumOrNull(x.top4),
          win: toNumOrNull(x.win),
          icon: String(x.icon || '').trim(),
        }))
    : []
  const units = Array.isArray(data.units)
    ? data.units
        .filter((u) => u && u.name)
        .map((u) => ({
          ...u,
          name: String(u.name).trim(),
          aliases: Array.isArray(u.aliases) ? u.aliases.filter(Boolean).map(String) : [],
          cost: toNumOrNull(u.cost),
          traits: Array.isArray(u.traits) ? u.traits.filter(Boolean).map(String) : [],
          icon: String(u.icon || '').trim(),
          items: Array.isArray(u.items) ? u.items.filter(Boolean).map(String) : [],
          alts: Array.isArray(u.alts) ? u.alts.filter(Boolean).map(String) : [],
          note: String(u.note || '').trim(),
          source: String(u.source || '').trim(),
        }))
    : []
  const items = Array.isArray(data.items)
    ? data.items
        .filter((it) => it && it.name)
        .map((it) => ({
          ...it,
          name: String(it.name).trim(),
          icon: String(it.icon || '').trim(),
          parts: Array.isArray(it.parts) ? it.parts.filter(Boolean).map(String) : [],
          description: String(it.description || '').trim(),
        }))
    : []
  const pairs = Array.isArray(data.pairs)
    ? data.pairs
        .filter((p) => p && p.a && p.b)
        .map((p) => ({
          ...p,
          a: String(p.a).trim(),
          b: String(p.b).trim(),
          kind: String(p.kind || '').trim() || '关联',
          reason: String(p.reason || '').trim(),
          source: String(p.source || '').trim(),
        }))
    : []
  const sheetImages =
    data.sheetImages && typeof data.sheetImages === 'object'
      ? data.sheetImages
      : meta.sheetImages && typeof meta.sheetImages === 'object'
        ? meta.sheetImages
        : {}

  const charts = Array.isArray(data.charts) ? data.charts : []
  return { meta, runes, artifacts, emblems, radiants, units, items, pairs, sheetImages, charts }
}

export function buildKnowledgeBase(rawGuides, rawReference) {
  const guides = normalizeGuides(rawGuides)
  const reference = normalizeReference(rawReference)
  const resolver = buildAliasResolver(reference)

  // Item index & component -> crafted items map
  const itemByName = new Map()
  const itemByClean = new Map()
  const componentToItems = new Map()
  const baseComponentsSet = new Set()

  for (const it of reference.items) {
    itemByName.set(it.name, it)
    itemByClean.set(clean(it.name), it)
    for (const al of [...(COMMON_ALIASES[it.name] || []), ...(it.aliases || [])]) {
      if (!itemByClean.has(clean(al))) itemByClean.set(clean(al), it)
    }
    if (it.parts.length >= 2) {
      for (const part of it.parts) {
        const pName = resolver.resolve(part)
        baseComponentsSet.add(pName)
        const list = componentToItems.get(pName) || []
        if (!list.includes(it.name)) list.push(it.name)
        componentToItems.set(pName, list)
      }
    }
  }

  const resolveItem = (rawName) => {
    const s = String(rawName || '').trim()
    if (!s) return null
    return itemByName.get(s) || itemByClean.get(clean(s)) || null
  }

  // Special gear index: comp/unit -> artifacts & emblems
  const artifactsByComp = new Map()
  const emblemsByComp = new Map()
  const artifactsByUnit = new Map()
  const emblemsByUnit = new Map()
  // Attach guide mentions separately. Never borrow a score from a similar lineup.
  const gear = {}
  for (const key of ['artifacts','emblems']) {
    const index = new Map(reference[key].map(item => [item.name,{...item,matches:[...item.matches]}]))
    for (const c of guides.comps.filter(c => c.status === 'ready')) {
      for (const b of c.builds) {
        for (const name of b[key]) {
          if (!index.has(name)) index.set(name,{name,tier:'',icon:resolveItem(name)?.icon, matches:[],guideOnly:true})
          index.get(name).matches.push({comp:c.name,unit:b.unit,compRow:c.row,guide:true,score:null})
        }
      }
    }
    gear[key] = [...index.values()]
  }

  const compNameToRow = new Map()
  for (const c of guides.comps) {
    if (c.status !== 'ready') continue
    for (const key of [c.name, ...c.aliases].map(clean)) {
      if (compNameToRow.has(key) && compNameToRow.get(key) !== c.row) compNameToRow.set(key, null)
      else compNameToRow.set(key, c.row)
    }
  }

  const matchCompRow = (compLabel) => {
    const key = clean(compLabel)
    if (!key) return null
    if (compNameToRow.has(key)) return compNameToRow.get(key)
    return null
  }
  // A shared carrier alone is a search lead, never a verified lineup match.
  const relatedSpecials = (comp, units, list) => list.flatMap(special => {
    if (special.matches.some(m => matchCompRow(m.comp) === comp.row)) return []
    const match = special.matches.find(m => {
      if (!m.comp || matchCompRow(m.comp) || !units.includes(resolver.resolve(m.unit))) return false
      const key = clean(m.comp)
      return [comp.name, ...comp.aliases].some(s => clean(s).includes(key)) ||
        comp.tags.some(t => clean(t + comp.main) === key) ||
        resolver.resolve(m.comp) === comp.main
    })
    return match ? [{ name: special.name, label: match.comp, unit: match.unit }] : []
  })

  const indexSpecialList = (list, byComp, byUnit) => {
    for (const sp of list) {
      for (const m of sp.matches) {
        const row = matchCompRow(m.comp)
        if (row !== null) {
          const arr = byComp.get(row) || []
          arr.push({ name: sp.name, tier: sp.tier, icon: sp.icon, unit: m.unit, comp: m.comp, score: m.score, guide:m.guide })
          byComp.set(row, arr)
        }
        if (m.unit) {
          const uCanon = resolver.resolve(m.unit)
          const arr = byUnit.get(uCanon) || []
          arr.push({
            name: sp.name,
            tier: sp.tier,
            icon: sp.icon,
            comp: m.comp,
            compRow: row,
            score: m.score,
          })
          byUnit.set(uCanon, arr)
        }
      }
    }
  }
  indexSpecialList(gear.artifacts, artifactsByComp, artifactsByUnit)
  indexSpecialList(gear.emblems, emblemsByComp, emblemsByUnit)

  // Unified Unit Catalog (merging reference.units + guides.comps builds & units)
  const unitMap = new Map()
  const ensureUnit = (rawName) => {
    const name = resolver.resolve(rawName)
    if (!name) return null
    if (!unitMap.has(name)) {
      unitMap.set(name, {
        name,
        aliases: [...new Set([...(COMMON_ALIASES[name] || []), ...resolver.aliasesOf(name)])],
        cost: null,
        traits: [],
        icon: '',
        refItems: [],
        refAlts: [],
        note: '',
        source: '',
        compBuilds: [],
        compRows: new Set(),
        artifacts: [],
        emblems: [],
      })
    }
    return unitMap.get(name)
  }

  for (const u of reference.units) {
    const entry = ensureUnit(u.name)
    if (!entry) continue
    entry.aliases = [...new Set([...entry.aliases, ...u.aliases])]
    if (u.cost !== null) entry.cost = u.cost
    if (u.traits.length) entry.traits = [...new Set([...entry.traits, ...u.traits])]
    if (u.icon) entry.icon = u.icon
    if (u.items.length) entry.refItems = [...u.items]
    if (u.alts.length) entry.refAlts = [...u.alts]
    if (u.note) entry.note = u.note
    if (u.source) entry.source = u.source
    entry.basis = u.basis
    entry.skill = u.skill
    entry.role = u.role
    if (u.heroBuild?.augment && Array.isArray(u.heroBuild.items)) {
      entry.heroBuild = { ...u.heroBuild, alts: u.heroBuild.alts || [] }
    }
  }

  for (const comp of guides.comps) {
    if (comp.status !== 'ready') continue
    for (const uRaw of [...comp.units, comp.main].filter(Boolean)) {
      const entry = ensureUnit(uRaw)
      if (entry) entry.compRows.add(comp.row)
      if (entry && !entry.icon && comp.main === uRaw) entry.icon = comp.portrait
    }
    for (const b of comp.builds) {
      const entry = ensureUnit(b.unit)
      if (!entry) continue
      entry.compRows.add(comp.row)
      entry.compBuilds.push({
        compRow: comp.row,
        compName: comp.name,
        compTier: comp.tier,
        compStatus: comp.status,
        role: b.role || '角色未标',
        items: b.items,
        alts: b.alts,
        note: b.note,
      })
    }
  }

  // Build ordered core items & alt items per unit
  const units = []
  for (const entry of unitMap.values()) {
    // Never mix priorities from distinct lineups into one invented build.
    const sample = entry.compBuilds.find(b => b.items.length)
    const orderedItems = entry.refItems.length ? entry.refItems : sample?.items || []
    const altItems = entry.refItems.length ? entry.refAlts : sample?.alts || entry.refAlts
    entry.previewBuild = entry.refItems.length ? null : sample
    const used = [...orderedItems, ...altItems, ...entry.refAlts, ...entry.compBuilds.flatMap(b => [...b.items, ...b.alts]),
      ...(entry.heroBuild?.items || []), ...(entry.heroBuild?.alts || [])]

    entry.artifacts = artifactsByUnit.get(entry.name) || []
    entry.emblems = emblemsByUnit.get(entry.name) || []

    const searchTokens = buildSearchTokens([
      entry.name,
      entry.heroBuild?.augment,
      ...entry.aliases,
      ...entry.traits,
      ...used,
      ...used.flatMap(name => resolveItem(name)?.parts || []),
      ...entry.compBuilds.map(b => b.compName),
    ])
    units.push({
      ...entry,
      compCount: entry.compRows.size,
      orderedItems,
      altItems,
      searchTokens,
    })
  }
  units.sort((a, b) => {
    if (b.compBuilds.length !== a.compBuilds.length) return b.compBuilds.length - a.compBuilds.length
    if (b.compCount !== a.compCount) return b.compCount - a.compCount
    return (b.cost || 0) - (a.cost || 0) || a.name.localeCompare(b.name, 'zh-CN')
  })

  // Build reverse item usage index (which units & comps use each item)
  const itemUsage = new Map()
  const addItemUsage = (itemName, record) => {
    const canon = resolveItem(itemName)?.name || String(itemName || '').trim()
    if (!canon) return
    if (!itemUsage.has(canon)) {
      itemUsage.set(canon, {
        name: canon,
        item: resolveItem(canon),
        coreEntries: [],
        altEntries: [],
      })
    }
    const bucket = itemUsage.get(canon)
    const list = record.isAlt ? bucket.altEntries : bucket.coreEntries
    const dup = list.some(
      (x) => x.unit === record.unit && x.compRow === record.compRow && x.source === record.source,
    )
    if (!dup) list.push(record)
  }

  for (const u of units) {
    for (const it of u.refItems) {
      addItemUsage(it, {
        unit: u.name,
        compRow: null,
        compName: '',
        role: '通用核心',
        note: u.note,
        source: u.source || '通用出装建议',
        isAlt: false,
      })
    }
    for (const it of u.refAlts) {
      addItemUsage(it, {
        unit: u.name,
        compRow: null,
        compName: '',
        role: '通用替代',
        note: u.note,
        source: u.source || '通用出装建议',
        isAlt: true,
      })
    }
    if (u.heroBuild) {
      const { augment, items, alts, note, basis } = u.heroBuild
      for (const it of [...items, ...alts]) {
        addItemUsage(it, {
          unit: u.name, compRow: null, compName: '', role: augment, augment, note,
          source: basis || '英雄强化条件出装', isAlt: !items.includes(it),
        })
      }
    }
    for (const cb of u.compBuilds) {
      for (const it of cb.items) {
        addItemUsage(it, {
          unit: u.name,
          compRow: cb.compRow,
          compName: cb.compName,
          compTier: cb.compTier,
          role: cb.role,
          note: cb.note,
          isAlt: false,
        })
      }
      for (const it of cb.alts) {
        addItemUsage(it, {
          unit: u.name,
          compRow: cb.compRow,
          compName: cb.compName,
          compTier: cb.compTier,
          role: cb.role,
          note: cb.note,
          isAlt: true,
        })
      }
    }
  }
  // Ensure all reference.items exist in itemUsage even if unused yet
  for (const it of reference.items) {
    if (!itemUsage.has(it.name)) {
      itemUsage.set(it.name, { name: it.name, item: it, coreEntries: [], altEntries: [] })
    }
  }

  // Enrich comps with searchable tokens, resolved units, items, specials
  const enrichedComps = guides.comps.map((comp) => {
    const resolvedUnits = [...new Set([...comp.units, comp.main, ...comp.builds.map((b) => b.unit)].filter(Boolean).map((u) => resolver.resolve(u)))]
    const allBuildItems = [
      ...new Set(comp.builds.flatMap((b) => [...b.items, ...b.alts]).map((it) => resolveItem(it)?.name || it)),
    ]
    const coreBuildItems = [
      ...new Set(comp.builds.flatMap((b) => b.items).map((it) => resolveItem(it)?.name || it)),
    ]
    const compArtifacts = artifactsByComp.get(comp.row) || []
    const compEmblems = emblemsByComp.get(comp.row) || []
    const possibleSpecials = relatedSpecials(comp, resolvedUnits, [...gear.artifacts, ...gear.emblems])

    // Derive traits from units + tags + start
    const traitSet = new Set()
    for (const uName of resolvedUnits) {
      const u = unitMap.get(uName)
      if (u) {
        for (const tr of u.traits) traitSet.add(tr)
      }
    }
    for (const t of comp.tags) traitSet.add(t)

    // Derive needed base components from core build items
    const componentCounts = new Map()
    for (const itName of coreBuildItems) {
      const itObj = resolveItem(itName)
      if (itObj?.parts?.length) {
        for (const p of itObj.parts) {
          const pc = resolver.resolve(p)
          componentCounts.set(pc, (componentCounts.get(pc) || 0) + 1)
        }
      }
    }

    const searchTokens = buildSearchTokens([
      comp.name,
      ...comp.aliases,
      comp.tier,
      comp.requires,
      comp.cap,
      comp.note,
      ...resolvedUnits,
      ...resolvedUnits.flatMap((u) => unitMap.get(u)?.aliases || []),
      ...comp.start,
      ...comp.tags,
      ...traitSet,
      ...allBuildItems,
      ...allBuildItems.flatMap(it => resolveItem(it)?.aliases || []),
      ...allBuildItems.flatMap((it) => resolveItem(it)?.parts || []),
      ...comp.augments,
      ...compArtifacts.map((a) => a.name),
      ...compEmblems.map((e) => e.name),
      ...possibleSpecials.map(x => x.name),
    ])

    const mainCarry =
      comp.builds.find((b) => /主C|核心C/i.test(b.role)) ||
      (comp.main ? comp.builds.find(b => resolver.resolve(b.unit) === resolver.resolve(comp.main)) || { unit: comp.main, items: [], alts: [] } : null)
    const mainTank = comp.builds.find((b) => /主坦|前排/i.test(b.role)) || null

    return {
      ...comp,
      resolvedUnits,
      allBuildItems,
      coreBuildItems,
      componentCounts,
      traits: [...traitSet],
      artifacts: compArtifacts,
      emblems: compEmblems,
      possibleSpecials,
      mainCarry,
      mainTank,
      hasHardGate: isRealText(comp.requires),
      searchTokens,
    }
  })

  // Collect facet option lists from ready comps + reference
  const readyComps = enrichedComps.filter((c) => c.status === 'ready')
  const tiers = [...new Set(readyComps.map((c) => c.tier))].sort((a, b) => tierRank(a) - tierRank(b))
  const allUnitOptions = [...new Set(units.map((u) => u.name))]
  const allItemOptions = [
    ...[...baseComponentsSet].sort((a, b) => a.localeCompare(b, 'zh-CN')),
    ...[...itemUsage.keys()].filter((k) => !baseComponentsSet.has(k)).sort((a, b) => a.localeCompare(b, 'zh-CN')),
  ]
  const allTraitOptions = [
    ...new Set([
      ...readyComps.flatMap((c) => c.traits),
      ...units.flatMap((u) => u.traits),
    ]),
  ].sort((a, b) => a.localeCompare(b, 'zh-CN'))
  // A punctuation variant can be a separate augment with a different effect.
  const byName = new Map(reference.runes.map(r => [r.name, r]))
  const ambiguous = new Set()
  const runeByClean = new Map()
  for (const rune of reference.runes) {
    const key = clean(rune.name)
    if (runeByClean.has(key)) ambiguous.add(key)
    runeByClean.set(key, rune)
  }
  const runeKey = name => ambiguous.has(clean(name)) ? name : clean(name)
  const runeAliases = new Map(reference.runes.flatMap(r => (r.aliases || []).map(a => [clean(a),r])))
  const resolveRune = name => byName.get(name) || (!ambiguous.has(clean(name)) && runeByClean.get(clean(name))) || runeAliases.get(clean(name))
  const canonicalRunes = new Map()
  for (const name of [...reference.runes.map(r => r.name), ...readyComps.flatMap(c => c.augments)]) {
    if (!canonicalRunes.has(runeKey(name))) canonicalRunes.set(runeKey(name), name)
  }
  const allRuneOptions = [...canonicalRunes.values()]
  const allSpecialOptions = [
    ...new Set([
      ...gear.artifacts.map((a) => a.name),
      ...gear.emblems.map((e) => e.name),
    ]),
  ]

  const augmentsByComp = new Map(readyComps.map(c => [c.row, new Set(c.augments.map(runeKey))]))
  const pairKey = (a,b) => [runeKey(a),runeKey(b)].sort().join('|')
  const pairIndex = new Map()
  for (const pair of reference.pairs) {
    const key = pairKey(pair.a, pair.b)
    if (!pairIndex.has(key)) pairIndex.set(key, [])
    pairIndex.get(key).push(pair)
  }

  return {
    guides: { ...guides, comps: enrichedComps },
    reference,
    gear,
    resolver,
    units,
    unitMap,
    itemByName,
    resolveItem,
    baseComponents: [...baseComponentsSet],
    componentToItems,
    itemUsage,
    resolveRune,
    runeKey,
    augmentsByComp,
    pairKey,
    pairIndex,
    matchCompRow,
    facets: {
      tiers,
      units: allUnitOptions,
      items: allItemOptions,
      traits: allTraitOptions,
      runes: allRuneOptions,
      specials: allSpecialOptions,
    },
  }
}

export function findAlternativeComps(kb, targetComp, limit = 3) {
  const candidates = kb.guides.comps.filter(
    (c) => c.row !== targetComp.row && c.status === 'ready',
  )
  const targetUnits = new Set(targetComp.resolvedUnits)
  const targetItems = new Set(targetComp.coreBuildItems)
  const targetTraits = new Set(targetComp.traits)

  const scored = candidates
    .map((c) => {
      const sharedUnits = c.resolvedUnits.filter((u) => targetUnits.has(u))
      const sharedItems = c.coreBuildItems.filter((it) => targetItems.has(it))
      const sharedTraits = c.traits.filter((tr) => targetTraits.has(tr))
      const score = sharedUnits.length * 3 + sharedItems.length * 2 + sharedTraits.length
      const reasons = []
      if (sharedUnits.length) reasons.push(`共用棋子: ${sharedUnits.slice(0, 3).join('、')}`)
      if (sharedItems.length) reasons.push(`共用装备: ${sharedItems.slice(0, 2).join('、')}`)
      if (!reasons.length && sharedTraits.length) reasons.push(`同标签/羁绊: ${sharedTraits.slice(0, 2).join('、')}`)
      return { comp: c, score, reason: reasons.join(' · ') }
    })
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score || tierRank(a.comp.tier) - tierRank(b.comp.tier) || a.comp.row - b.comp.row)

  return scored.slice(0, limit)
}

export function filterAndRankComps(kb, filters, favoritesSet = new Set()) {
  const {
    query = '',
    tier = 'all',
    units = [],
    items = [],
    traits = [],
    runes = [],
    specials = [],
    favoritesOnly = false,
    includeDraft = false,
    includeMobile = false,
  } = filters || {}

  const terms = [...new Set(splitQueryTerms(query).filter(t => clean(t)))]
  const hasAnyFilter =
    terms.length > 0 ||
    units.length > 0 ||
    items.length > 0 ||
    traits.length > 0 ||
    runes.length > 0 ||
    specials.length > 0

  const itemNames = items.map(x => kb.resolveItem(x)?.name || kb.resolver.resolve(x))
  const selectedComponents = new Set(itemNames.filter((x) => kb.baseComponents.includes(x)))
  const selectedCompleted = itemNames.filter((x) => !kb.baseComponents.includes(x))

  const results = []
  for (const comp of kb.guides.comps) {
    if (comp.status === 'draft' && !includeDraft) continue
    if (comp.status === 'mobile' && !includeMobile) continue
    if (tier !== 'all' && comp.tier !== tier) continue
    if (favoritesOnly && !favoritesSet.has(comp.row)) continue

    const matched = []
    const missing = []
    let totalConditions = 0

    // 1. Free-text query terms
    for (const term of terms) {
      totalConditions++
      const cTerm = clean(term)
      const possible = comp.possibleSpecials.find(s => clean(s.name) === cTerm)
      if (possible) {
        matched.push({kind:'近似阵容待核', label: [possible.name,possible.label,possible.unit].join(' / ')})
      } else if (comp.searchTokens.includes(cTerm) ||
        kb.augmentsByComp.get(comp.row)?.has(kb.runeKey(kb.resolveRune(term)?.name || term))) {
        matched.push({ kind: '关键词', label: term })
      } else {
        missing.push({ kind: '关键词', label: term })
      }
    }

    // 2. Unit filters
    for (const u of units) {
      totalConditions++
      const canon = kb.resolver.resolve(u)
      const isMain = comp.mainCarry && kb.resolver.resolve(comp.mainCarry.unit) === canon
      const inUnits = comp.resolvedUnits.includes(canon)
      const inStart = comp.start.some((s) => clean(s).includes(clean(canon)))
      if (isMain) {
        matched.push({ kind: '主C', label: canon })
      } else if (inUnits || inStart) {
        matched.push({ kind: '棋子', label: canon })
      } else {
        missing.push({ kind: '棋子', label: canon })
      }
    }

    // 3. Completed item filters
    for (const it of selectedCompleted) {
      totalConditions++
      const canon = kb.resolveItem(it)?.name || it
      const inCore = comp.coreBuildItems.includes(canon)
      const inAlt = comp.allBuildItems.includes(canon)
      const inStart = comp.start.some((s) => clean(s).includes(clean(canon)))
      if (inCore) {
        matched.push({ kind: '核心装', label: canon })
      } else if (inAlt || inStart) {
        matched.push({ kind: '备选装', label: canon })
      } else {
        missing.push({ kind: '装备', label: canon })
      }
    }

    // 4. Component (散件) filters
    for (const part of selectedComponents) {
      totalConditions++
      const craftableForComp = comp.coreBuildItems.filter((itName) => {
        const obj = kb.resolveItem(itName)
        return obj?.parts?.some((p) => kb.resolver.resolve(p) === part)
      })
      const directStart = comp.start.some((s) => clean(s).includes(clean(part)))
      if (craftableForComp.length > 0) {
        // Check if user has BOTH components for any craftable item
        const fullCraft = craftableForComp.find((itName) => {
          const obj = kb.resolveItem(itName)
          return obj?.parts?.length === 2 && new Set(obj.parts).size === 2 &&
            obj.parts.every((p) => selectedComponents.has(kb.resolver.resolve(p)))
        })
        matched.push({
          kind: fullCraft ? '散件直合' : '散件可用',
          label: fullCraft ? `${part} → ${fullCraft}` : `${part} → ${craftableForComp[0]}`,
        })
      } else if (directStart) {
        matched.push({ kind: '开局散件', label: part })
      } else {
        missing.push({ kind: '散件', label: part })
      }
    }

    // 5. Trait / Tag filters
    for (const tr of traits) {
      totalConditions++
      const cTr = clean(tr)
      const hit =
        comp.traits.some((t) => clean(t) === cTr || clean(t).includes(cTr)) ||
        comp.start.some((s) => clean(s).includes(cTr)) ||
        clean(comp.name).includes(cTr)
      if (hit) matched.push({ kind: '羁绊/标签', label: tr })
      else missing.push({ kind: '羁绊/标签', label: tr })
    }

    // 6. Rune filters
    for (const rn of runes) {
      totalConditions++
      const inAug = kb.augmentsByComp.get(comp.row)?.has(kb.runeKey(kb.resolveRune(rn)?.name || rn))
      const inReq = mentionsRune(comp.requires, rn)
      if (inReq) matched.push({ kind: '前置提及', label: rn })
      else if (inAug) matched.push({ kind: '推荐符文', label: rn })
      else missing.push({ kind: '符文', label: rn })
    }

    // 7. Artifact / Emblem filters
    for (const sp of specials) {
      totalConditions++
      const cSp = clean(sp)
      const hitArt = comp.artifacts.find((a) => clean(a.name) === cSp)
      const hitEmb = comp.emblems.find((e) => clean(e.name) === cSp)
      const possible = comp.possibleSpecials.find(s => clean(s.name) === cSp)
      const inReq = clean(comp.requires).includes(cSp) || clean(comp.cap).includes(cSp)
      if (hitArt) {
        matched.push({
          kind: hitArt.guide ? '攻略神器' : '适配神器',
          label: `${sp}${hitArt.unit ? `(${hitArt.unit})` : ''}`,
        })
      } else if (hitEmb) {
        matched.push({
          kind: hitEmb.guide ? '攻略纹章' : '适配纹章',
          label: `${sp}${hitEmb.unit ? `(${hitEmb.unit})` : ''}`,
        })
      } else if (inReq) {
        matched.push({ kind: '开局/上限需求', label: sp })
      } else if (possible) {
        matched.push({kind:'近似阵容待核', label: [sp,possible.label,possible.unit].join(' / ')})
      } else {
        missing.push({ kind: '神器/纹章', label: sp })
      }
    }

    // When user entered filters, require at least 1 hit
    if (hasAnyFilter && (!matched.length || (filters.strict && missing.length))) continue

    // Check whether comp's own prerequisite gate is satisfied or still missing
    let gateMet = !comp.hasHardGate
    if (comp.hasHardGate) {
      const cReq = clean(comp.requires)
      gateMet = [...terms, ...runes, ...specials, ...traits, ...units].some(t => clean(t) === cReq)
    }
    const missingGate = comp.hasHardGate && !gateMet ? comp.requires : ''

    const reasonParts = []
    if (hasAnyFilter) {
      reasonParts.push(`命中 ${matched.length}/${totalConditions} 项`)
      reasonParts.push(matched.slice(0, 3).map((m) => `${m.kind}:${m.label}`).join('、'))
      if (missingGate) reasonParts.push(`仍需前置「${missingGate}」`)
    } else {
      if (!comp.hasHardGate) reasonParts.push('未标前置')
      else reasonParts.push(`需前置「${comp.requires}」`)
      if (isRealText(comp.cap)) reasonParts.push(`上限：${comp.cap}`)
    }

    results.push({
      comp,
      matched,
      missing,
      hitCount: matched.length,
      totalConditions,
      hasHardGate: comp.hasHardGate,
      gateMet,
      missingGate,
      reason: reasonParts.join(' · '),
    })
  }

  results.sort((a, b) => {
    if (hasAnyFilter) {
      if (b.hitCount !== a.hitCount) return b.hitCount - a.hitCount
      const ratioA = a.totalConditions ? a.hitCount / a.totalConditions : 0
      const ratioB = b.totalConditions ? b.hitCount / b.totalConditions : 0
      if (ratioB !== ratioA) return ratioB - ratioA
      if (Number(b.gateMet) !== Number(a.gateMet)) return Number(b.gateMet) - Number(a.gateMet)
    }
    return a.comp.row - b.comp.row
  })

  return results
}

export function extractStageHighlights(stage) {
  const text = `${stage.level || ''} ${stage.plan || ''}`
  const badges = []
  const levelMatch = text.match(/(?:拉|升|上|到|跳)?\s*[3-9]\s*(?:级|人口|本)/g)
  if (levelMatch) badges.push({ type: 'level', text: [...new Set(levelMatch.map((x) => x.trim()))].slice(0, 2).join('/') })
  const ecoMatch = text.match(/(?:卡|攒|存|留|保)\s*\d+\s*(?:金|块|利息)?|连胜|连败|吃利息|卖血|不D/g)
  if (ecoMatch) badges.push({ type: 'eco', text: [...new Set(ecoMatch.map((x) => x.trim()))].slice(0, 2).join('/') })
  const rollMatch = text.match(/(?:大|小|慢|猛|直接)?[Dd搜刷](?:牌|卡|出|到|干|光)|追三|三星|3星|找\S{1,4}/g)
  if (rollMatch) badges.push({ type: 'roll', text: [...new Set(rollMatch.map((x) => x.trim()))].slice(0, 2).join('/') })
  const swapMatch = text.match(/(?:换|转|补|开出?|下掉|替代)\S{1,5}/g)
  if (swapMatch) badges.push({ type: 'swap', text: [...new Set(swapMatch.map((x) => x.trim()))].slice(0, 2).join('/') })
  return badges
}

export function classifyPairSource(source) {
  const s = String(source || '')
  if (/规则|推断|机制|逻辑/i.test(s)) return { code: 'rule', label: '规则推断' }
  if (/攻略|推荐/i.test(s)) return { code: 'guide', label: '攻略推荐' }
  if (/统计|样本|datatft|大数据/i.test(s) && !/非|无|未|不/.test(s)) return { code: 'stat', label: '统计样本' }
  return { code: 'note', label: s || '标注说明' }
}

function mentionsRune(text, name) {
  return text.split(/[、，,\/]/).some(x => clean(x) === clean(name)) || clean(text) === clean(name)
}

export function analyzeRunes(kb, { selected = [], candidates = [], targetCompRow = null }) {
  selected = selected.map(name => kb.resolveRune(name)?.name || name)
  candidates = candidates.map(name => kb.resolveRune(name)?.name || name)
  const activeNames = [...new Set([...selected, ...candidates].filter(Boolean))]
  const selectedSet = new Set(selected)
  const targetComp =
    targetCompRow !== null
      ? kb.guides.comps.find((c) => c.status === 'ready' && c.row === Number(targetCompRow)) || null
      : null

  const lookupRune = (name) => {
    const found = kb.resolveRune(name)
    if (found) return found
    return {
      name,
      tier: '',
      color: 'unknown',
      rawColor: '',
      description: '',
      tags: [],
      icon: '',
      source: '',
    }
  }

  const readyComps = kb.guides.comps.filter((c) => c.status === 'ready')

  // Pairwise analysis across ALL active runes
  const pairs = []
  for (let i = 0; i < activeNames.length; i++) {
    for (let j = i + 1; j < activeNames.length; j++) {
      const a = activeNames[i]
      const b = activeNames[j]
      const ca = kb.runeKey(a)
      const cb = kb.runeKey(b)
      const matchedPairs = kb.pairIndex.get(kb.pairKey(a,b)) || []

      const sharedComps = readyComps
        .filter((comp) => {
          const augments = kb.augmentsByComp.get(comp.row)
          return augments.has(ca) && augments.has(cb)
        })
        .map((c) => ({ row: c.row, name: c.name, tier: c.tier }))

      const roleLabel =
        selectedSet.has(a) && selectedSet.has(b)
          ? '已选 × 已选'
          : !selectedSet.has(a) && !selectedSet.has(b)
            ? '候选 × 候选'
            : '已选 × 候选'

      if (matchedPairs.length > 0) {
        const primary = matchedPairs[0]
        pairs.push({
          a: primary.a,
          b: primary.b,
          stages: primary.stageOptions || [],
          sameStageOnly: primary.sameStageOnly,
          reverseOrder: selectedSet.has(primary.b) && !selectedSet.has(primary.a),
          roleLabel,
          status: /冲突|互斥|排斥/.test(primary.kind)
            ? 'conflict'
            : /重叠|冗余|重复/.test(primary.kind)
              ? 'overlap'
              : /互补|联动|协同|增益/.test(primary.kind) ? 'synergy' : 'conditional',
          kind: primary.kind,
          reason: primary.reason,
          source: primary.source,
          sourceBadge: classifyPairSource(primary.source),
          extraRecords: matchedPairs.slice(1),
          sharedComps,
        })
      } else if (sharedComps.length > 0) {
        pairs.push({
          a,
          b,
          roleLabel,
          status: 'cooccur',
          kind: '同攻略提及',
          reason: `在 ${sharedComps.length} 套攻略中同时出现，仅反映预设思路，无法据此推断组合胜率。`,
          source: '同一攻略推荐',
          sourceBadge: { code: 'cooccur', label: '同攻略推荐（非统计）' },
          extraRecords: [],
          sharedComps,
        })
      } else {
        pairs.push({
          a,
          b,
          roleLabel,
          status: 'unknown',
          kind: '未知',
          reason: '现有规则和攻略中均无该组合的明确联动、冗余或冲突证据。',
          source: '无记录',
          sourceBadge: { code: 'unknown', label: '暂无依据' },
          extraRecords: [],
          sharedComps: [],
        })
      }
    }
  }

  // Evaluate each candidate rune (or selected rune if no candidates yet)
  const evalList = activeNames.map((name) => {
    const info = lookupRune(name)
    const cn = kb.runeKey(name)
    const compsRecommending = readyComps
      .filter((c) => kb.augmentsByComp.get(c.row).has(cn) || mentionsRune(c.requires, name))
      .map((c) => ({
        row: c.row,
        name: c.name,
        tier: c.tier,
        isGate: mentionsRune(c.requires, name),
      }))

    let targetFit = null
    if (targetComp) {
      const isGate = mentionsRune(targetComp.requires, name)
      const inAugs = kb.augmentsByComp.get(targetComp.row).has(cn)
      const tagOverlap = info.tags.filter((t) =>
        targetComp.tags.some((ct) => clean(ct).includes(clean(t)) || clean(t).includes(clean(ct))),
      )
      if (isGate) targetFit = { level: 'gate', label: '目标前置提及，需核对完整条件' }
      else if (inAugs) targetFit = { level: 'recommended', label: '目标阵容推荐符文' }
      else if (tagOverlap.length)
        targetFit = { level: 'tag', label: `标签相近（${tagOverlap.join('、')}）` }
      else targetFit = { level: 'none', label: '目标阵容未提及（需结合对局判断）' }
    }

    const relatedPairs = pairs.filter((p) => p.a === name || p.b === name)
    const vsSelected = relatedPairs.filter((p) => {
      const other = p.a === name ? p.b : p.a
      return selectedSet.has(other)
    })

    const hasConflict = vsSelected.some((p) => p.status === 'conflict')
    const hasOverlap = vsSelected.some((p) => p.status === 'overlap')
    const hasSynergy = vsSelected.some((p) => p.status === 'synergy' && !p.reverseOrder && !p.sameStageOnly)

    const notes = []
    if (info.tier && info.variants?.length) notes.push('仅首个阶段有评级，未按档位排序')
    else if (info.tier) notes.push(`参考评级 ${info.tier} 档`)
    else notes.push('未评级')
    if (targetFit) notes.push(targetFit.label)
    if (hasConflict) notes.push('与已选存在冲突/条件限制')
    if (hasOverlap) notes.push('与已选存在功能重叠')
    if (vsSelected.some(p => p.sameStageOnly)) notes.push('同轮二选一，不能叠选')
    if (hasSynergy) notes.push('与已选有联动依据，核对阶段条件')
    if (vsSelected.some(p => p.reverseOrder && p.stages.length)) notes.push('已选顺序与记录不同，勿直接套用')
    if (vsSelected.some(p => p.status === 'conditional')) notes.push('另有条件需核对')
    if (vsSelected.some(p => ['unknown', 'cooccur'].includes(p.status))) {
      notes.push('与已选关系未知或仅同攻略出现')
    }

    const order = [Number(selectedSet.has(name)), Number(vsSelected.some(p=>p.sameStageOnly)), Number(hasConflict), Number(hasOverlap),
      ({gate: 0, recommended: 1})[targetFit?.level] ?? 2, Number(!hasSynergy), tierRank(info.variants?.length ? '' : info.tier)]

    return {
      info,
      isSelected: selectedSet.has(name),
      compsRecommending,
      targetFit,
      vsSelected,
      summary: notes.join(' · '),
      order,
    }
  })

  evalList.sort((a, b) => a.order.reduce((n, v, i) => n || v - b.order[i], 0))

  return {
    targetComp,
    activeNames,
    pairs,
    evaluations: evalList,
  }
}

export function craftFromTwoComponents(kb, partA, partB) {
  if (!partA || !partB) return []
  const ca = clean(kb.resolver.resolve(partA))
  const cb = clean(kb.resolver.resolve(partB))
  return kb.reference.items.filter((it) => {
    if (it.parts.length < 2) return false
    const p0 = clean(kb.resolver.resolve(it.parts[0]))
    const p1 = clean(kb.resolver.resolve(it.parts[1]))
    return (p0 === ca && p1 === cb) || (p0 === cb && p1 === ca)
  })
}
