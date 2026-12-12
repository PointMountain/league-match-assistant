import { useMemo, useState } from 'react'
import { ArrowLeft, CaretDown, CaretRight, Star, SlidersHorizontal } from '@phosphor-icons/react'
import { filterAndRankComps, findAlternativeComps, isRealText } from './engine.js'
import { href, startHints, tempo, isCode } from './model.js'
import { Block, Build, Choice, CopyCode, Enlarge, Favorite, Notice, Search, Thumb, Tier, UnitLink, useApp } from './ui.jsx'

const fields = { units: '弈子', items: '装备与散件', traits: '羁绊与节奏', runes: '强化符文', specials: '神器与纹章' }
function Filters() {
  const { kb, r, change, favs, ready } = useApp()
  const count = Object.keys(fields).reduce((n, k) => n + r[k].length, 0)
  const [open, setOpen] = useState(Boolean(count || r.tier))
  const opts = useMemo(() => ({
    ...kb.facets,
    units: kb.units.map(u => ({ label: u.name, value: u.name, aliases: u.aliases })),
    runes: kb.facets.runes.map(n => ({ label: n, value: n, aliases: kb.resolveRune(n)?.aliases || [] })),
    items: kb.facets.items.map(n => ({ label: n, value: n, aliases: kb.resolveItem(n)?.aliases || [] })),
    tiers: kb.facets.tiers.map(tier => ({
      label: ready.some(c => c.tier === tier && c.tierUncertain) ? '档位待核' : tier, value: tier,
    })),
  }), [kb, ready])
  return <section className="panel filters" aria-label="开局筛选">
    <div className="row-wrap search-row">
      <Search label="查找阵容" placeholder="搜阵容、弈子、装备… 空格组合" value={r.query} onChange={query => change({ query })} />
      <button className="btn mobile" aria-expanded={open} onClick={() => setOpen(!open)}><SlidersHorizontal/>筛选{count || ''}</button>
      <button className="btn favs" aria-pressed={r.favoritesOnly} onClick={() => change({ favoritesOnly: !r.favoritesOnly })}>
        <Star weight={r.favoritesOnly ? 'fill' : 'regular'}/>收藏 {favs.size}</button>
      <button className="btn" aria-pressed={r.strict} onClick={() => change({ strict: !r.strict })}>全部命中</button>
      <button className="text-btn" onClick={() => change({}, true)}>清空</button>
    </div>
    <div className={'facets' + (open ? ' open' : '')}>
      {Object.entries(fields).map(([key, label]) => <Choice key={key} label={label} options={opts[key]} multi
        value={r[key]} onChange={values => change({ [key]: values })} />)}
      <Choice label="全部档位" options={opts.tiers} value={r.tier} onChange={tier => change({ tier })}/>
    </div>
    {count > 0 && <div className="chips">{Object.keys(fields).flatMap(k => r[k].map(v =>
      <button className="chip" key={k + v} onClick={() => change({ [k]: r[k].filter(n => n !== v) })}>{v} ×</button>))}</div>}
  </section>
}

function Start({ comp, short }) {
  const { kb } = useApp()
  const words = startHints(comp, kb)
  return <div>
    {isRealText(comp.requires) && <strong className="warning">需 {comp.requires}</strong>}
    {words.length > 0 && <p>{(short ? words.slice(0, 4) : words).join('、')}</p>}
    {!comp.hasHardGate && !words.length && <small>未标条件，详见原图</small>}
    {isRealText(comp.cap) && <small>上限 · {comp.cap}</small>}
  </div>
}

function Row({ result }) {
  const { kb, r } = useApp()
  const { comp: c, matched, missing, totalConditions } = result
  const [expanded, setExpanded] = useState(false)
  const link = href('comps', c.row, r)
  return <li className={'board-line board-grid' + (expanded ? ' expanded' : '')}>
    <div className="line-title">
      <Favorite comp={c}/>
      <a className="row-link" href={link}><Thumb src={c.portrait} name={c.main} size={42}/>
        <div><strong>{c.name}</strong><small><Tier comp={c}/></small></div>
      </a>
      <button className="mobile fold" aria-label={(expanded ? '收起' : '展开') + c.name} aria-expanded={expanded} onClick={() => setExpanded(!expanded)}>
        {expanded ? <CaretDown/> : <CaretRight/>}
      </button>
    </div>
    <div className="start"><Start comp={c} short /></div>
    <div className="carry">
      <strong>{c.mainCarry?.unit || '主C 待核'}</strong>
      {c.mainTank && <small>坦 · {c.mainTank.unit}</small>}
      <span className="mobile">{tempo(c)}</span>
    </div>
    <div className="mobile-details equipment">{c.mainCarry?.items.length
      ? <Build compact build={c.mainCarry}/> : <small>详见原图</small>}</div>
    <div className="pace">{tempo(c)}</div>
    <div className="actions mobile-details">
      <a className="inline" href={link}>看作业<CaretRight size={14}/></a>
    </div>
    {totalConditions > 0 && <div className="match-line">
      <strong>命中 {matched.length}/{totalConditions}</strong>
      {matched.map((m, i) => <span key={i}>{m.kind} · {m.label}</span>)}
      {!!missing.length && <span className="warning">未命中 {missing.map(m => m.label).join('、')}</span>}
      {result.missingGate && <span className="warning">待确认前置 · {result.missingGate}</span>}
    </div>}
    {expanded && <div className="mobile extra"><small>{c.note || '更多运营要点见作业与原图'}</small>
      <div className="row-wrap"><CopyCode comp={c}/><Enlarge src={c.image} title={c.name}>看原图</Enlarge></div></div>}
  </li>
}

export function Comps() {
  const { kb, ready, r, favs, change } = useApp()
  const results = filterAndRankComps(kb, { ...r, tier: r.tier || 'all' }, favs)
  const ambiguous = ready.find(c => c.tierUncertain)
  const numFull = results.filter(x => !x.missing.length).length
  return <>
    <Filters/>
    <Block title={<>{r.favoritesOnly ? '我的收藏' : '开局找阵容'} <small aria-live="polite">{results.length} / {ready.length} 套
      {results[0]?.totalConditions > 0 && ' · 全中 ' + numFull + ' 套'}</small></>}
      extra={<details className="rules"><summary>查找规则</summary>
        <div><p>默认列出全部可用阵容，排除仅限金铲铲和施工中的条目。{ambiguous && '「' + ambiguous.tier + '」分组仍有阵容，档位待核。'}</p>
          <p>空格分词，支持常用别名与拼音。每个关键词或筛选值算一项，命中越多越靠前，同分优先前置完整匹配，再按默认顺序。开启“全部命中”可排除部分匹配。</p>
          <p>关键词会搜备注、备选装备和散件。按羁绊筛选包含成员标签，不代表已激活。散件提示按单件装备计算，前置仍需手动核对。</p>
          <p>神器、纹章的适配阵容简称可能与攻略不同。携带者在阵且名称、主 C 或标签相近时列为“近似阵容待核”，请核对原图。</p></div>
      </details>}>
      <div className="board-grid table-head" aria-hidden="true">
        <span>阵容 / 参考档位</span><span>开局条件与方向</span><span>主 C / 坦</span><span>主 C 核心装备</span><span>难度 / 节奏</span><span>攻略</span>
      </div>
      <ul>{results.map(result => <Row key={result.comp.row} result={result}/>)}</ul>
      {!results.length && <Notice>{r.favoritesOnly && !favs.size ? '点击阵容旁的星标即可收藏。' : '未找到匹配的可用阵容。'}
        <button className="text-btn" onClick={() => change({}, true)}>查看全部</button></Notice>}
    </Block>
  </>
}

function StagePlan({ comp }) {
  return comp.stages.length ? <ol className="timeline">{comp.stages.map((s, i) =>
    <li key={i}><strong>{s.stage || '阶段未标'}</strong><b>{s.level || '—'}</b>
      <p>{s.plan.split(/(\d+\s*(?:金币|块钱|级|人口|利息)|[小大慢]?搜牌|[小大慢]?搜卡|追三|追星|换人|升[4-9])/g)
        .map((fragment, j) => j % 2 ? <mark key={j}>{fragment}</mark> : fragment)}</p></li>)}</ol>
    : <Notice>升本、经济与搜牌计划尚未核实，请核对原图。</Notice>
}

function SideBySide({ comps }) {
  return <Block title="两套阵容对照"><div className="compare">{comps.map(c =>
    <div key={c.row}><h3>{c.name}</h3><small>{tempo(c)}</small>
      <h4>起手与上限</h4><Start comp={c}/>
      <h4>主 C · {c.mainCarry?.unit || '待核'}</h4>{c.mainCarry && <Build compact build={c.mainCarry}/>}
      <h4>主坦 · {c.mainTank?.unit || '待核'}</h4>{c.mainTank && <Build compact build={c.mainTank}/>}
      <h4>阶段与搜牌</h4><StagePlan comp={c}/>
    </div>)}</div></Block>
}

export function Detail() {
  const { r, kb, ready, favs, change } = useApp()
  const c = ready.find(c => c.row === Number(r.id))
  const back = href('comps', '', { ...r, compare: '' })
  if (!c) return <Notice>这条记录未收录或不适用于云顶。<a className="inline" href={back}>返回阵容列表</a></Notice>
  const options = ready.map(x => ({ label: (favs.has(x.row) ? '★ ' : '') + x.name, value: String(x.row), aliases: x.aliases }))
    .sort((a,b) => Number(favs.has(+b.value)) - Number(favs.has(+a.value)))
  const compare = ready.find(x => x.row === Number(r.compare) && x.row !== c.row)
  const alts = findAlternativeComps(kb, c)
  const runes = [...new Set(c.augments.map(n => kb.resolveRune(n)?.name || n))]
  const choose = id => href('comps', id, { ...r, compare: id === r.compare ? r.id : r.compare })
  return <>
    <div className="row-wrap switch">
      <a className="inline" href={back}><ArrowLeft/>返回阵容列表</a>
      <Choice label="切换阵容" value={r.id} options={options} onChange={id => { location.hash = id ? choose(id) : back }}/>
      <Choice label="选择阵容对照" value={compare && r.compare} options={options.filter(x => x.value !== r.id)} onChange={compare => change({ compare })}/>
      {compare && <a className="btn" href={choose(r.compare)}>交换</a>}
    </div>
    <section className="panel intro">
      <div className="row-wrap between"><div className="flex"><Thumb src={c.portrait} size={52} name={c.main}/>
        <div><h1>{c.name}</h1><small><Tier comp={c}/> · {tempo(c)}</small></div><Favorite comp={c}/></div>
        <div className="row-wrap"><Enlarge src={c.image} title={c.name + ' · 站位与原图'}>站位与原图</Enlarge><CopyCode key={c.row} comp={c}/></div>
      </div>
      <div className="summary"><Start comp={c}/>{c.note && <p>{c.note}</p>}</div>
      {(c.requiresImage || c.capImage) && <div className="row-wrap"><Enlarge src={c.requiresImage} title="前置原图"/><Enlarge src={c.capImage} title="上限原图"/></div>}
      <div className="row-wrap lineup">{c.units.map(n => <UnitLink key={n} name={n} size={25}/>)}</div>
      {c.boardNote && <p>{c.boardNote}</p>}
      {c.codeUnits.length > 0 && c.codeUnits.join() !== c.units.join() &&
        <details><summary>原码槽位与示例有差异，含替换或顺序变化</summary><p>{c.codeUnits.join('、')}</p></details>}
      {(c.artifacts.length + c.emblems.length + c.possibleSpecials.length > 0) && <details>
        <summary>核对神器与纹章 · 含相近阵容线索</summary>
        <div className="row-wrap">
        {[...c.artifacts, ...c.emblems, ...c.possibleSpecials].map((s, i) =>
          <a className="chip" key={i} href={href(kb.gear.artifacts.some(a => a.name === s.name) ? 'artifacts' : 'emblems', '',
            { query: s.name, comp: s.label || s.comp })}>
            {s.name} · {s.unit}{s.label && '（' + s.label + '，近似待核）'}
          </a>)}
        </div>
      </details>}
      {c.tierUncertain && <small className="warning">分组标题为「{c.tier}」，档位待核</small>}
      {isCode(c.code) && <code>{c.code}</code>}
    </section>
    {compare && <SideBySide comps={[c, compare]}/>}
    <div className="columns">
      <div className="stack">
        <Block title="阶段运营" extra={<small>升本 · 经济 · 搜牌 · 换人</small>}><StagePlan comp={c}/></Block>
        <Block title="强化符文" extra={<a className="inline" href={href('runes', '', { target: c.row })}>对比候选<CaretRight/></a>}>
          <p className="caption">按攻略配图顺序列出，未按强度排序。</p>
          {runes.length ? <div className="row-wrap pad">{runes.map(n =>
            <a className="inline" key={n} href={href('runes','',{ target: c.row, options: [n] })}>
              <Thumb name={n} src={kb.resolveRune(n)?.icon} size={24}/>{n}
            </a>)}</div> : <Notice>未提取明确符文，请查原图。</Notice>}
        </Block>
        <Block title="可转阵容" extra={<small>按共用弈子、核心装与标签查找</small>}>
          {alts.map(x => <a key={x.comp.row} className="relation" href={choose(String(x.comp.row))}>
            <strong>{x.comp.name}</strong><small>{x.reason}</small><CaretRight/>
          </a>)}
          {!alts.length && <Notice>暂无可核对的共同项。</Notice>}
        </Block>
      </div>
      <div className="stack">
        <Block title="弈子出装" extra={<small>攻略图示搭配，合成顺序看备注</small>}>
          {c.builds.map((b, i) => <div key={i} className="build-row">
            <div><UnitLink name={b.unit}/><small>{b.role || '角色未标'}</small></div><Build build={b}/>
          </div>)}
          {!c.builds.length && <Notice>出装尚未核实。{c.main && <a className="inline" href={href('units', kb.resolver.resolve(c.main))}>查看{c.main}通用出装</a>}</Notice>}
        </Block>
        <Block title="站位与攻略原图">
          <div className="pad"><p>{c.positioning || '请按原图核对站位、替换与未标细节。'}</p>
            {c.unverified.length > 0 && <p className="warning">待核对 · {c.unverified.join('、')}</p>}
            {c.image ? <Enlarge src={c.image} title={c.name} preview>放大原图</Enlarge> : <small>暂无原图</small>}</div>
        </Block>
      </div>
    </div>
  </>
}
