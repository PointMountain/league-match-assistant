import { useMemo, useState, useEffect } from 'react'
import { Pagination } from 'antd'
import { CaretRight } from '@phosphor-icons/react'
import { analyzeRunes, buildSearchTokens, matchesText, RUNE_COLOR_LABEL } from './engine.js'
import { href, runeOptions, sourceText } from './model.js'
import { Block, Choice, Notice, Search, SheetImages, Thumb, useApp } from './ui.jsx'

function RuneName({ rune }) {
  return <div className="flex rune-name">
    <Thumb name={rune.name} src={rune.icon} size={35}/>
    <div><strong>{rune.name}</strong><small className={rune.color}>
      {RUNE_COLOR_LABEL[rune.color] || rune.rawColor} · {rune.tier ? (rune.variants?.length ? '仅 ' + rune.variants[0].stages.join('/') + ' ' : '') + rune.tier + ' 档' : '未评级'}
    </small></div>
  </div>
}

function RuneInfo({ rune }) {
  if (rune.variants?.length) return <div className="variants">
    {rune.variants.map((v,i) => <div className="flex" key={v.id}>
      <Thumb name={rune.name} src={v.icon} size={24}/>
      <div><strong>{v.stages.join(' / ')} · {i === 0 && rune.tier ? rune.tier + ' 档' : '未评级'}</strong> {v.description}</div>
    </div>)}
    <small>{rune.note}</small>
  </div>
  return <div><p>{rune.description || '仅攻略提及，具体效果待核对。'}</p>
    <small>{rune.stages?.length > 0 && '阶段 ' + rune.stages.join(' / ') + ' · '}{rune.tags?.join('、')}</small>
    {rune.note && <small className="warning">{rune.note}</small>}
  </div>
}

function PairList({ pairs }) {
  const [page, setPage] = useState(1)
  const current = Math.min(page, Math.ceil(pairs.length / 12))
  useEffect(() => { setPage(1) }, [pairs.length])
  return <Block title={<>逐对核对 <small>{pairs.length} 组</small></>}
    extra={<small>阶段为规则推断，未核验同局互斥。共同推荐不能证明联动或胜率。</small>}>
    {pairs.slice((current-1)*12, current*12).map(p => <div className="pair" key={p.a + '|' + p.b}>
      <div><strong>{p.a} × {p.b}</strong><small>{p.roleLabel}</small></div>
      <div>
        <span className={'kind ' + p.status}>{p.kind}</span> {p.reason}
        {p.stages?.length > 0 && <small>记录顺序 · {p.stages.join('、')}</small>}
        {p.reverseOrder && p.stages.length > 0 && <p className="warning">当前已选顺序与记录相反，效果需另核对。</p>}
        {p.sameStageOnly && <p className="warning">同轮二选一，不能叠选。</p>}
        <small>{sourceText(p.source) || p.sourceBadge.label}</small>
        {p.extraRecords.map((other,i) => <p key={i}>{other.kind} · {other.reason} {sourceText(other.source)}</p>)}
        <div className="row-wrap"><small>共同攻略</small>
          {p.sharedComps.length ? p.sharedComps.map(c => <a key={c.row} className="inline" href={href('comps', c.row)}>{c.name}</a>) : <small>未见同现</small>}</div>
      </div>
    </div>)}
    {pairs.length > 12 && <Pagination align="center" simple current={current} pageSize={12} total={pairs.length} onChange={setPage}/>}
  </Block>
}

function Comparison({ analysis, set }) {
  return <>
    <Block title="选择顺序参考" extra={<small>按条件与评级排序，未评级不代表弱</small>}>
      <p className="caption">优先无冲突、无重叠的候选，再依次看目标前置、目标推荐、与已选的联动和参考档位。同条件沿用选择顺序，近似标签只作提示。</p>
      {analysis.evaluations.map((e, i) => <div className="eval table-row" key={e.info.name}>
        <strong>{e.isSelected ? '已选' : '候选 ' + (i+1)}</strong>
        <RuneName rune={e.info}/>
        <div>{e.summary}{e.info.variants?.length ? <RuneInfo rune={e.info}/> : <small>{e.info.description || '效果待核'} {e.info.note}</small>}
          {e.compsRecommending.length > 0 && <details><summary>推荐或前置提及 · {e.compsRecommending.length} 套</summary>
            {e.compsRecommending.map(c => <a className="chip" key={c.row} href={href('comps',c.row)}>{c.name}</a>)}</details>}</div>
        <button className="btn" onClick={() => set(e.info.name, e.isSelected ? 'options' : 'chosen')}>{e.isSelected ? '转候选' : '设为已选'}</button>
      </div>)}
    </Block>
    {analysis.pairs.length ? <PairList pairs={analysis.pairs}/> : <p className="tip">再加入一个符文即可逐对查看联动、重叠或冲突。</p>}
  </>
}

export function Runes() {
  const { kb, ready, r, change } = useApp()
  const names = useMemo(() => runeOptions(kb), [kb])
  const options = useMemo(() => names.map(n => ({ label: n.name, value: n.name, aliases: n.aliases })), [names])
  const normalize = arr => [...new Set(arr.map(n => kb.resolveRune(n)?.name || n))]
  const selected = normalize(r.chosen)
  const candidates = normalize(r.options).filter(n => !selected.includes(n))
  const analysis = useMemo(() => analyzeRunes(kb, { selected, candidates, targetCompRow: r.target }),
    [kb, r.chosen.join('|'), r.options.join('|'), r.target])
  const target = analysis.targetComp
  const recs = normalize(target?.augments || [])
  function update(key, values) {
    const other = key === 'chosen' ? 'options' : 'chosen'
    change({ [key]: values, [other]: (key === 'chosen' ? candidates : selected).filter(n => !values.includes(n)) })
  }
  function set(name, key) {
    const list = key === 'chosen' ? selected : candidates
    update(key, list.includes(name) ? list.filter(n => n !== name) : [...list, name])
    if (window.scrollY > 360) window.scrollTo(0,0)
  }
  const filtered = names.filter(n => (!r.tier || (n.tier || '未评级') === r.tier) && (!r.color || r.color === n.color) &&
    matchesText(buildSearchTokens([n.name, ...(n.aliases || []), ...n.tags, n.description]), r.query))
  const colors = Object.entries(RUNE_COLOR_LABEL).map(([value,label]) => ({ label, value }))
  const [page, setPage] = useState(1)
  const current = Math.max(1, Math.min(page, Math.ceil(filtered.length / 24)))
  function filter(o) { setPage(1); change(o) }
  return <>
    <Block title="强化符文比较" extra={<button className="text-btn" onClick={() => { setPage(1); change({}, true) }}>全部清空</button>}>
      <div className="rune-picks">
        <div>目标阵容<Choice label="目标阵容" placeholder="可选，按攻略核对" options={ready.map(c => ({
          value: String(c.row), label: c.name, aliases: c.aliases,
        }))} value={r.target} onChange={target => change({ target })}/></div>
        <div>已选符文<Choice label="已选符文" placeholder="已拿到的强化" options={options} full multi
          value={selected} onChange={arr => update('chosen',arr)}/></div>
        <div>候选符文<Choice label="候选符文" placeholder="添加多个候选逐对比较" options={options} full multi
          value={candidates} onChange={arr => update('options',arr)}/></div>
      </div>
      {target && <div className="pad target">
        <a className="inline" href={href('comps',target.row)}>{target.name}<CaretRight/></a>
        {target.hasHardGate && <p className="warning">前置 · {target.requires}</p>}
        <div className="chips"><small>点击攻略推荐加入候选</small>{recs.length ? recs.map(name =>
          <button key={name} className="chip" aria-pressed={candidates.includes(name)} disabled={selected.includes(name)}
            onClick={() => set(name, 'options')}>{name}</button>) : <small>暂无明确推荐</small>}</div>
      </div>}
    </Block>
    {!!analysis.activeNames.length && <Comparison analysis={analysis} set={set}/>}
    <Block title={<>符文表 <small>{filtered.length} 个</small></>} extra={<SheetImages page="runes"/>}>
      <div className="row-wrap search-row pad">
        <Search label="查找符文" placeholder="名称、标签、效果" value={r.query} onChange={query => filter({query})}/>
        <div className="parts flex"><Choice label="全部品质" options={colors} value={r.color} onChange={color => filter({color})}/>
          <Choice label="全部档位" options={[...new Set(names.map(n => n.tier || '未评级'))]} value={r.tier} onChange={tier => filter({tier})}/></div>
        <button className="text-btn" onClick={() => filter({ query: '', tier: '', color: '' })}>清除筛选</button>
      </div>
      <p className="caption">DataTFT 评级仅收录 S、A 两档。攻略图示顺序不代表优先级，未评级不代表弱。阶段为外服参考，组合以文字条件推断。</p>
      {filtered.slice((current-1)*24, current*24).map(n => <div key={n.name} className="table-row rune-grid">
        <RuneName rune={n}/><RuneInfo rune={n}/>
        <div className="flex">{['chosen','options'].map((k, i) => {
          const active = (i ? candidates : selected).includes(n.name)
          const label = i ? '候选' : '已选'
          return <button key={k} aria-label={n.name + ' ' + label} className="btn" aria-pressed={active}
            onClick={() => set(n.name,k)}>{active ? '移除' : '+' + label}</button>
        })}</div>
      </div>)}
      {!filtered.length && <Notice>未找到匹配的符文。</Notice>}
      {filtered.length > 24 && <Pagination simple align="center" current={current} pageSize={24} total={filtered.length}
        onChange={p => { setPage(p); document.querySelector('.rune-picks')?.closest('main')?.querySelector('.panel:last-child')?.scrollIntoView() }}/>}
    </Block>
  </>
}
