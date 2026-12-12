import { useMemo } from 'react'
import { ArrowLeft, CaretRight, Plus } from '@phosphor-icons/react'
import { href, findItemUses, searchItems, searchUnits, specialRows, sourceText } from './model.js'
import { formatDelta, formatNum, formatPct } from './engine.js'
import { Block, Build, Choice, Notice, Search, SheetImages, Thumb, UnitLink, useApp } from './ui.jsx'

function GearTabs() {
  const { r } = useApp()
  return <div className="segments">
    <a aria-current={r.page === 'units' ? 'page' : undefined} href="#/units">按弈子找装备</a>
    <a aria-current={r.page === 'items' ? 'page' : undefined} href="#/items">按装备与散件反查</a>
  </div>
}

function UnitPage({ u }) {
  const { kb, r, ready } = useApp()
  const comps = ready.filter(c => u.compRows.has(c.row))
  const extra = ['artifacts','emblems','radiants'].map((page, i) => ({
    page, label: ['神器','纹章','光装'][i], list: specialRows(kb, page, { unit: u.name }),
  }))
  return <>
    <a className="inline back" href={href('units','',r)}><ArrowLeft/>弈子列表</a>
    <section className="panel intro">
      <div className="flex unit-title">
        <Thumb src={u.icon} name={u.name} size={55}/><div><h1>{u.name}</h1>
          <small>{[u.cost !== null ? u.cost + ' 费' : '', u.role, ...u.traits].filter(Boolean).join(' · ')}</small>
          <small>{[...new Map(u.aliases.map(a => [a.toLowerCase(),a])).values()].join(' / ')}</small></div>
      </div>
      <div className="row-wrap lineup">{comps.map(c => <a className="chip" key={c.row} href={href('comps', c.row)}>{c.name}</a>)}</div>
      {!comps.length && <small>未收录适用阵容</small>}
    </section>
    <div className="columns">
      <div className="stack">
        <Block title="通用出装" extra={<small>核心装备从左到右</small>}>
          <div className="pad">
            <Build build={{ items: u.refItems, alts: u.refAlts, note: u.note }}/>
            <small>{u.basis || (u.refItems.length ? '通用出装建议' : '未提供通用建议，请核对具体攻略。')}</small>
          </div>
        </Block>
        {u.heroBuild && <Block className="hero-build" title="英雄强化出装" extra={<small>仅拿到对应强化时适用</small>}>
          <div className="pad">
            <a className="inline" href={href('runes', '', {chosen:[u.heroBuild.augment]})}>
              <Thumb name={u.heroBuild.augment} src={kb.resolveRune(u.heroBuild.augment)?.icon} size={24}/>
              {u.heroBuild.augment}<CaretRight/>
            </a>
            <Build build={u.heroBuild}/>
            <small>Riot 简中技能说明 · {u.heroBuild.basis}</small>
          </div>
        </Block>}
        <Block title="特殊装备与纹章">{extra.map(({page, label, list}) =>
          <div key={page} className="pad related">
            <a className="inline" href={href(page, '', { unit: u.name })}>{label} · {list.length} <CaretRight/></a>
            {page === 'radiants' && list.some(x => x.ordinary) && <small>同名普通装反查，光装适配待核</small>}
            <div className="row-wrap">{list.map(x => <a className="inline" key={x.name} href={href(page, '', { unit: u.name, query: x.name })}>
              <Thumb name={x.name} src={x.icon} size={24}/>{x.name}</a>)}</div>
            {!list.length && <small>未标适配</small>}
          </div>)}</Block>
      </div>
      <Block title="各阵容出装" extra={<small>按攻略逐套核对角色与取舍</small>}>
        {u.compBuilds.map((b, i) => <div className="pad related" key={i}>
          <h3><a className="inline" href={href('comps', b.compRow)}>{b.compName} · {b.role}<CaretRight/></a></h3>
          <Build build={b}/>
        </div>)}
        {!u.compBuilds.length && <Notice>暂无该弈子的分阵容出装记录。</Notice>}
      </Block>
    </div>
  </>
}

export function Units() {
  const { kb, r, change } = useApp()
  const ambiguous = r.id && kb.units.filter(u => u.aliases.includes(r.id)).length > 1
  const list = searchUnits(kb, ambiguous ? r.id : r.query)
  const u = !ambiguous && kb.units.find(u => u.name === kb.resolver.resolve(r.id))
  if (u) return <UnitPage u={u}/>
  return <>
    <div className="panel filters row-wrap search-row">
      <GearTabs/>
      <Search label="查找弈子" placeholder="弈子、别名、羁绊或装备" value={ambiguous ? r.id : r.query} onChange={query => change({ query, id: '' })}/>
      <button className="text-btn" onClick={() => change({}, true)}>清空</button>
    </div>
    <Block title={<>弈子出装 <small aria-live="polite">{list.length} 名</small></>} extra={<small>优先展示通用建议，缺项取首套有记录的攻略</small>}>
      {r.id && <Notice>{ambiguous ? '同名弈子有不同羁绊，请选择对应形态。' : '未找到指定弈子，请重新选择。'}</Notice>}
      <div className="units-grid table-head"><span>弈子与羁绊</span><span>核心优先顺序</span><span>角色 / 取舍</span><span>阵容</span></div>
      {list.map(u => <div className="units-grid table-row" key={u.name}>
        <a className="row-link" href={href('units', u.name, r)}><Thumb name={u.name} src={u.icon} size={40}/>
          <div><strong>{u.name}</strong><small>{[u.cost != null && u.cost + ' 费', ...u.traits].filter(Boolean).join(' · ')}</small></div></a>
        <Build compact build={{ items: u.orderedItems }}/>
        <div className="unit-note">{u.heroBuild && <a className="inline warning" href={href('units',u.name,r)}>另有强化出装 · {u.heroBuild.augment}<CaretRight/></a>}
          {u.previewBuild && <strong>{u.previewBuild.compName} · {u.previewBuild.role} </strong>}
          {u.previewBuild?.note || (!u.previewBuild && u.note) || '未标说明'}</div>
        <a className="inline" href={href('units', u.name, r)}>{u.compCount} 套<CaretRight/></a>
      </div>)}
      {!list.length && <Notice>没有匹配的弈子或出装记录。</Notice>}
    </Block>
  </>
}

function Uses({ uses }) {
  const byKind = [
    ['核心', uses.filter(x => !x.isAlt)],
    ['备选', uses.filter(x => x.isAlt)],
  ]
  return byKind.map(([name, rows]) => rows.length ? <div className="row-wrap use" key={name}>
    <small>{name}</small>{[...new Set(rows.map(x => x.unit))].map(n => <UnitLink key={n} name={n} size={22}/>)}</div> : null)
}

export function Items() {
  const { kb, r, change } = useApp()
  const list = searchItems(kb, r.query, [r.first, r.second])
  const item = kb.resolveItem(r.id)
  const entries = findItemUses(kb, r.id)
  if (r.id) return <>
    <a className="inline back" href={href('items', '', r)}><ArrowLeft/>装备反查</a>
    <section className="panel intro"><div className="flex">
      <Thumb name={r.id} src={item?.icon} size={50}/><h1>{item?.name || r.id}</h1></div>
      <div className="row-wrap">{item?.parts?.length ? item.parts.map((p, i) =>
        <a className="inline" key={i} href={href('items','',{ first: kb.resolver.resolve(p) })}>{i === 1 && <Plus/>}
          <Thumb name={p} src={kb.resolveItem(p)?.icon} size={24}/>{p}</a>) :
        kb.baseComponents.includes(r.id) ? <a className="inline" href={href('items', '', { first: r.id })}>可合成的装备<CaretRight/></a> : <small>未标配方</small>}</div>
      <p>{item?.description || '暂无效果说明'}</p>
    </section>
    <Block title="哪些弈子适用" extra={<small>同一弈子在不同阵容中的需求可能不同</small>}>
      {entries.map((e,i) => <div className="table-row uses-grid" key={i}>
        <UnitLink name={e.unit}/><strong>{e.isAlt ? '备选' : '核心'} · {e.augment ? '仅限强化「' + e.augment + '」' : kb.unitMap.get(e.unit)?.role && !e.compRow ? kb.unitMap.get(e.unit).role : e.role}</strong>
        <div>{e.compName ? <a className="inline" href={href('comps', e.compRow)}>{e.compName}<CaretRight/></a>
          : <small>{sourceText(e.source) || kb.unitMap.get(e.unit)?.basis || '通用出装建议'}</small>}</div><p>{e.note || '未标理由'}</p>
      </div>)}
      {!entries.length && <Notice>暂无弈子适配记录。</Notice>}
    </Block>
  </>
  return <>
    <div className="panel filters row-wrap search-row">
      <GearTabs/>
      <Search label="查找装备" placeholder="装备、弈子、别名或阵容" value={r.query} onChange={query => change({ query })}/>
      <div className="parts flex">{['first','second'].map((key, i) =>
        <Choice key={key} label={i ? '第二件散件' : '第一件散件'} options={kb.baseComponents}
          value={r[key]} onChange={value => change({ [key]: value })}/>)}</div>
      <button className="text-btn" onClick={() => change({}, true)}>清空</button>
    </div>
    <Block title={<>装备反查 <small aria-live="polite">{list.length} 件</small></>} extra={<small>选两件散件可查配方，允许重复</small>}>
      {list.map(({ name, item, coreEntries, altEntries }) => {
        const uses = coreEntries.concat(altEntries)
        return <div key={name} className="table-row item-grid">
          <a className="row-link" href={href('items', name, r)}>
            <Thumb name={name} src={item?.icon} size={38}/>
            <div><strong>{name}</strong><small>{item?.parts.length ? item.parts.join(' + ') : kb.baseComponents.includes(name) ? '散件' : '未标配方'}</small></div>
          </a>
          <p>{item?.description || '未标效果'}</p>
          <div>{uses.length ? <Uses uses={uses}/> : <small>暂无直接出装记录</small>}</div>
          <a className="inline" href={href('items', name, r)}>详情<CaretRight/></a>
        </div>
      })}
      {!list.length && <Notice>未找到对应配方或记录。</Notice>}
    </Block>
  </>
}

const labels = { artifacts: '神器', emblems: '纹章', radiants: '光装' }
function Radiant({ item }) {
  const stats = [
    ['样本', item.games || '–'], ['选择率', formatPct(item.pick)], ['平均名次', formatNum(item.avg)],
    ['名次差', formatDelta(item.delta)], ['前四率', formatPct(item.top4)], ['登顶率', formatPct(item.win)],
  ]
  return <dl className="stats">{stats.map(([label, val]) => <div key={label}><dt>{label}</dt><dd>{val}</dd></div>)}</dl>
}

function Matches({ item }) {
  const { change } = useApp()
  if (!item.matches.length) return <small>未标适配阵容或弈子</small>
  return <div className="matches">{item.matches.map((m, i) =>
    <div key={i}>
      {m.comp ? <button className="text-btn" title="按阵容筛选" onClick={() => change({ comp: m.comp })}>{m.comp}</button> : <small>未标阵容</small>}
      {m.unit ? <button className="text-btn" title="按弈子筛选" onClick={() => change({ unit: m.canonical })}>{m.unit}</button> : <small>未标弈子</small>}
      <b>{m.guide ? <small>图示</small> : formatNum(m.score)}</b>
      {m.compRow && <a className="inline" href={href('comps', m.compRow)}>作业<CaretRight/></a>}
    </div>)}</div>
}

export function Special() {
  const { kb, r, change } = useApp()
  const label = labels[r.page]
  const rad = r.page === 'radiants'
  const all = useMemo(() => specialRows(kb, r.page, {}), [kb, r.page])
  const matches = all.flatMap(x => x.matches)
  const distinct = a => [...new Set(a.filter(Boolean))].sort((a,b) => a.localeCompare(b,'zh-CN'))
  const units = distinct(matches.map(x => x.canonical))
  const comps = distinct(matches.map(x => x.comp))
  const list = specialRows(kb, r.page, r).filter(x => !r.tier || r.tier === x.tier)
  return <>
    <div className="panel filters row-wrap search-row">
      <Search label={'查找' + label} placeholder={label + '名称、阵容或弈子'} value={r.query} onChange={query => change({query})}/>
      <div className="reverse">
        <Choice label="适配阵容" value={r.comp} options={comps} onChange={comp => change({comp})}/>
        <Choice label="适配弈子" value={r.unit} options={units.map(n => ({ label: n, value: n, aliases: kb.resolver.aliasesOf(n) }))} onChange={unit => change({unit})}/>
        {!rad && <Choice label="参考档位" value={r.tier} options={distinct(all.map(x => x.tier))} onChange={tier => change({tier})}/>}
      </div>
      <button className="text-btn" onClick={() => change({}, true)}>清空</button>
    </div>
    <Block title={<>{label}{rad ? '数据' : '适配'} <small aria-live="polite">{list.length} / {all.length} 件</small></>} extra={<div className="row-wrap"><SheetImages page={r.page}/></div>}>
      <p className="caption">{rad ? '均次与胜率属于光装整体。下方同名普通装只供查找出装，不代表光装适配或该弈子胜率。' :
        '收录 ' + kb.reference[r.page].length + ' 件' + label + '的适配数据。适配分不代表胜率，标为“图示”的攻略搭配没有适配分。点击阵容或弈子可反查。'}</p>
      {!rad && <div className="special-grid table-head"><span>{label} / 档位</span><span>适配阵容</span><span>弈子</span><span>适配分</span></div>}
      {list.map(x => <div className={'table-row ' + (rad ? 'radiant' : 'special-grid')} key={x.name}>
        <div className="flex"><Thumb src={x.icon} name={x.name} size={40}/>
          <div><strong>{x.name}</strong>{!rad && <small>{x.guideOnly ? '仅攻略图示' : x.tier || '未分档'}</small>}</div></div>
        {rad ? <><Radiant item={x}/><details><summary>{x.ordinary ? '同名普通装备记录' : '适配记录'} · {x.matches.length}</summary>
          {x.ordinary ? x.matches.length ? <Uses uses={x.matches}/> : <small>无同名出装，光装适配未知</small> : <Matches item={x}/>}
          {x.ordinary && x.matches.map((m,i) => m.compRow && <a key={i} className="chip" href={href('comps', m.compRow)}>{m.comp} · {m.unit}</a>)}
        </details></> : <Matches item={x}/>}
        {x.note && <small className="span-all">{x.note}</small>}
      </div>)}
      {!list.length && <Notice>未收录匹配的{label}记录。请核对原图或清空条件。</Notice>}
    </Block>
  </>
}
