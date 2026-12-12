import { createContext, useContext, useMemo, useState } from 'react'
import { Input, Modal, Select, Button } from 'antd'
import { Star, MagnifyingGlass, ArrowsOut, Copy, Checks } from '@phosphor-icons/react'
import { assetUrl, buildSearchTokens, matchesText } from './engine.js'
import { href, isCode } from './model.js'

export const Context = createContext()
export const useApp = () => useContext(Context)

export function Notice({ children }) {
  return <p className="empty" role="status">{children}</p>
}

export function Thumb({ src, name, size = 32 }) {
  const [failed, setFailed] = useState('')
  const path = assetUrl(src)
  const style = { width: size, height: size }
  return path && path !== failed
    ? <img className="thumb" style={style} loading="lazy" src={path} alt="" onError={() => setFailed(path)} />
    : <span className="thumb fallback" aria-hidden style={style}>{name?.slice(0, 1) || '—'}</span>
}

export function Enlarge({ src, title, preview = false, children }) {
  const { setPhoto } = useApp()
  if (!assetUrl(src)) return null
  return <button className={preview ? 'photo' : 'btn'} onClick={() => setPhoto({ src, title })}>
    {preview && <img loading="lazy" src={assetUrl(src)} alt={title} />}
    <span className="flex"><ArrowsOut size={16}/>{children || title}</span>
  </button>
}

export function ImageModal({ photo, close }) {
  const [zoom, setZoom] = useState(1)
  const [failed, setFailed] = useState(false)
  return <Modal open onCancel={close} className="viewer" width={1140} centered title={photo.title}
    footer={null} keyboard focusable={{ trap: true }}>
    <div className="flex controls">
      <Button aria-label="缩小" disabled={zoom <= 1} onClick={() => setZoom(zoom - .5)}>−</Button>
      <output aria-live="polite">{Math.round(zoom * 100)}%</output>
      <Button aria-label="放大" disabled={zoom >= 6} onClick={() => setZoom(zoom + .5)}>＋</Button>
      <Button onClick={() => setZoom(1)}>适应宽度</Button>
    </div>
    {failed ? <Notice>原图加载失败，请核对本地配图。</Notice> :
      <div className="image-scroll" role="region" aria-label="原图，可用方向键移动" tabIndex={0}>
        <img src={assetUrl(photo.src)} style={{ width: (zoom * 100) + '%' }} alt={photo.title} onError={() => setFailed(true)} />
      </div>}
  </Modal>
}

export function Search({ label, placeholder, value, onChange }) {
  return <Input className="search" allowClear aria-label={label} placeholder={placeholder} value={value}
    onChange={e => onChange(e.target.value)} prefix={<MagnifyingGlass size={18}/>} />
}

export function Choice({ label, options, value, onChange, multi, full, disabled, placeholder }) {
  const opts = useMemo(() => options.map(value => {
    const obj = typeof value === 'string' ? { label: value, value } : value
    return { ...obj, tokens: buildSearchTokens([obj.label, ...(obj.aliases || [])]) }
  }), [options])
  return <Select aria-label={label} allowClear placeholder={placeholder || label} mode={multi ? 'multiple' : undefined}
    disabled={disabled} value={value || undefined} options={opts} onChange={x => onChange(x || (multi ? [] : ''))}
    showSearch={{ filterOption: (q, o) => matchesText(o.tokens, q) }}
    maxTagCount={full ? undefined : 1} maxTagTextLength={full ? undefined : 8}
    notFoundContent="无匹配项" />
}

export function Block({ title, extra, children, className = '' }) {
  return <section className={'panel ' + className}>
    <div className="heading flex between"><h2>{title}</h2>{extra}</div>{children}
  </section>
}

export function Favorite({ comp }) {
  const { favs, toggle } = useApp()
  const active = favs.has(comp.row)
  const label = (active ? '取消收藏' : '收藏') + comp.name
  return <button className="star" aria-label={label} title={label} aria-pressed={active} onClick={() => toggle(comp.row)}>
    <Star size={19} weight={active ? 'fill' : 'regular'}/>
  </button>
}

export function CopyCode({ comp }) {
  const [result, setResult] = useState('')
  if (!isCode(comp.code)) return <small>阵容码缺失或格式待核</small>
  async function copy() {
    try {
      await navigator.clipboard.writeText(comp.code)
      setResult('success')
    } catch { setResult('manual') }
  }
  return <div className="copy">
    <button className="btn primary" onClick={copy} aria-live="polite">
      {result === 'success' ? <><Checks size={17}/>已复制阵容码</> : <><Copy size={17}/>复制阵容码</>}
    </button>
    {result === 'manual' && <Modal title="浏览器未允许复制，请手动复制" open footer={null} onCancel={() => setResult('')}>
      <Input.TextArea readOnly value={comp.code} aria-label="阵容码" autoSize onFocus={e => e.target.select()} />
    </Modal>}
  </div>
}

export function UnitLink({ name, size = 30, icon }) {
  const { kb } = useApp()
  const canon = kb.resolver.resolve(name)
  const unit = kb.unitMap.get(canon)
  return unit ? <a className="inline" href={href('units', canon)}>
    {size > 0 && <Thumb src={icon || unit.icon} size={size} name={name}/>}{name}
  </a> : <span>{name || '未标弈子'}</span>
}

export function Item({ name, recipe, size = 24 }) {
  const { kb } = useApp()
  const item = kb.resolveItem(name)
  const parts = item?.parts || []
  return <span className="item">
    <a className="inline" title={[item?.name, parts.join(' + '), item?.description].filter(Boolean).join(' · ')}
      href={href('items', item?.name || name)}>
      <Thumb src={item?.icon} size={size} name={name}/>{name}
    </a>
    {recipe && <small>{parts.length ? parts.join(' + ') : '配方未标'}</small>}
  </span>
}

export function Build({ build, compact = false }) {
  return <div className="loadout">
    <div className="row-wrap items">
      {build.items.length ? build.items.map((name, i) =>
        <Item key={i} name={name} recipe={!compact} size={compact ? 23 : 28} />) : <small>未标核心装备</small>}
    </div>
    {!compact && <>
      <div className="row-wrap alternatives"><small>备选</small>{build.alts.length
        ? build.alts.map((name, i) => <Item key={i} name={name} size={21} recipe />)
        : <small>未标</small>}</div>
      {build.note && <p>{build.note}</p>}
    </>}
  </div>
}

export function Tier({ comp }) {
  return <span className={'tier' + (comp.tierUncertain ? ' unsure' : '')} title={comp.tier}>
    {comp.tierUncertain ? '待核' : comp.tier}
  </span>
}

export function SheetImages({ page }) {
  const { kb } = useApp()
  const label = { runes: '符文', artifacts: '神器', emblems: '纹章', radiants: '光装' }[page]
  const images = kb.reference.sheetImages
  const entries = images[page] || images[label] || kb.reference.charts.filter(x => x.sheet === label)
  const paths = [...new Set([entries].flat().map(x => x?.path || x?.image || x?.file || x).filter(assetUrl))]
  return paths.map((path, i) => <Enlarge key={path} src={path} title={label + '原图' + (paths.length > 1 ? ' ' + (i + 1) : '')} />)
}
