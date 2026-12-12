import { createRoot } from 'react-dom/client'
import { useEffect, useMemo, useState } from 'react'
import { ConfigProvider, Modal } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import { BookOpen, UsersThree, Sword, MagicWand, ShieldCheck, Diamond, Info } from '@phosphor-icons/react'
import { buildKnowledgeBase, OTHER_MODE, SITE_NAME, CURRENT_MODE } from './engine.js'
import { readRoute, href } from './model.js'
import { Context, ImageModal, Notice } from './ui.jsx'
import { Comps, Detail } from './Comps.jsx'
import { Items, Units, Special } from './Equipment.jsx'
import { Runes } from './Runes.jsx'
import './style.css'

const favoritesKey = 'lol-assist:tft:s19:favorite-rows:v1'
const nav = [
  ['comps', '开局找阵容', BookOpen], ['units', '弈子出装', UsersThree], ['runes', '强化符文', MagicWand],
  ['artifacts', '神器', Sword], ['emblems', '纹章', ShieldCheck], ['radiants', '光装', Diamond],
]
function DataNotes({ kb, close }) {
  const g = kb.guides.meta
  const m = kb.reference.meta
  return <Modal open title="数据说明" footer={null} onCancel={close} width={650}>
    <div className="stack data-notes">
      <strong>{[g.version || m.version || 'S19 · 19.1C 热补', g.date || m.date].filter(Boolean).join(' · ')}</strong>
      {[g.note, g.reading, g.lineup, m.note, m.scope, m.unitMethod, m.itemMethod, m.runeMethod, m.pairMethod]
        .filter(Boolean).map(s => <p key={s}>{s}</p>)}
      <small>本机版和线上站点的星标按来源分开保存，不会自动同步。手动查询，不读游戏，只有点击复制时才写入阵容码。</small>
      <small>英雄、弈子、装备与图像归 Riot Games 等权利人所有。游戏资料参考 Data Dragon、国服资料及版本公告。图示和运营建议归各自作者所有。<a href="../licenses.txt">开源许可</a></small>
      <small lang="en">{SITE_NAME} was created under Riot Games' "Legal Jibber Jabber" policy using assets owned by Riot Games. Riot Games does not endorse or sponsor this project. {SITE_NAME} isn&apos;t endorsed by Riot Games and doesn&apos;t reflect the views or opinions of Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.</small>
    </div>
  </Modal>
}

function App({ kb, errors }) {
  const [r, setRoute] = useState(() => readRoute(location.hash))
  const [photo, setPhoto] = useState(null)
  const [notes, showNotes] = useState(false)
  const ready = useMemo(() => kb.guides.comps.filter(c => c.status === 'ready'), [kb])
  const [favs, setFavs] = useState(() => {
    try {
      const rows = JSON.parse(localStorage.getItem(favoritesKey) || '[]')
      return new Set(rows.filter(id => ready.some(c => c.row === id)))
    } catch { return new Set() }
  })
  const [memoryOnly, setMemoryOnly] = useState(false)
  function toggle(id) {
    const next = new Set(favs)
    if (next.has(id)) next.delete(id)
    else next.add(id)
    setFavs(next)
    try { localStorage.setItem(favoritesKey, JSON.stringify([...next])) } catch { setMemoryOnly(true) }
  }
  function change(fields, clear = false) {
    const state = clear ? {} : { ...r, ...fields }
    const hash = href(r.page, state.id, state)
    history.replaceState(null, '', hash)
    setRoute(readRoute(hash))
  }
  useEffect(() => {
    const navigate = () => {
      setRoute(readRoute(location.hash))
      setPhoto(null)
      showNotes(false)
      window.scrollTo(0,0)
      document.querySelector('main')?.focus({ preventScroll: true })
    }
    window.addEventListener('hashchange', navigate)
    return () => window.removeEventListener('hashchange', navigate)
  }, [])
  const active = r.page === 'items' ? 'units' : r.page
  const date = kb.guides.meta.date || kb.reference.meta.date
  const Current = { comps: r.id ? Detail : Comps, units: Units, items: Items, runes: Runes }[r.page] || Special
  useEffect(() => {
    const label = nav.find(n => n[0] === active)?.[1] || ''
    document.title = (r.page === 'comps' && r.id ? ready.find(c => c.row === +r.id)?.name || label : label) + ' · 云顶之弈 S19 · ' + SITE_NAME
  }, [r.page, r.id, ready, active])
  return <Context.Provider value={{ kb, ready, r, change, favs, toggle, setPhoto }}>
    <header>
      <div className="shell bar">
        <a href="#/comps" className="brand flex"><img src="./star.svg" width="22" height="22" alt=""/>{SITE_NAME}</a>
        <nav className="modes flex" aria-label="切换模式">
          <a href={OTHER_MODE.href}>{OTHER_MODE.name}</a><a aria-current="page" href="#/comps">{CURRENT_MODE.name}</a>
        </nav>
        <button className="flex version" onClick={() => showNotes(true)}><span>19.1C 热补 · 快照</span><Info size={16}/>数据说明</button>
      </div>
    </header>
    <main className="shell" tabIndex="-1">
      <nav className="nav" aria-label="云顶工具">{nav.map(([id, name, Icon]) =>
        <a key={id} href={href(id)} aria-current={active === id ? 'page' : undefined}><Icon size={18} weight={active === id ? 'bold' : 'regular'}/>{name}</a>)}</nav>
      {errors.length > 0 && <Notice>{errors.join('、')} 未载入。请检查网络后 <button className="text-btn" onClick={() => location.reload()}>重新读取</button></Notice>}
      {memoryOnly && <Notice>本地存储不可用，收藏仅本页有效。</Notice>}
      <Current key={r.page + '/' + r.id} />
    </main>
    <footer className="shell row-wrap between">
      <span>{[kb.guides.meta.version || 'S19 · 19.1C 热补', date && date + ' 快照'].filter(Boolean).join(' · ')}</span>
      <span>非官方攻略 · 仅供非商业参考</span>
    </footer>
    {notes && <DataNotes kb={kb} close={() => showNotes(false)}/>}
    {photo && <ImageModal photo={photo} close={() => setPhoto(null)}/>}
  </Context.Provider>
}

const root = createRoot(document.getElementById('root'))
root.render(<Notice>正在读取阵容与资料…</Notice>)
async function load(file) {
  try {
    const response = await fetch('./data/' + file + '.json', { cache: 'no-store', credentials: 'omit' })
    if (!response.ok) return null
    const result = await response.json()
    return Array.isArray(result[file === 'guides' ? 'comps' : 'units']) ? result : null
  } catch { return null }
}

Promise.all([load('guides'), load('reference')]).then(([g, ref]) => {
  const kb = buildKnowledgeBase(g, ref)
  const errors = [!g && '阵容攻略', !ref && '参考资料'].filter(Boolean)
  root.render(<ConfigProvider locale={zhCN} theme={{ token: {
    colorPrimary: '#14624f', colorText: '#14191e', colorTextPlaceholder: '#65717e',
    borderRadius: 3, controlHeight: 36, fontFamily: 'inherit', colorBorder: '#ced4db',
  } }}><App kb={kb} errors={errors}/></ConfigProvider>)
}).catch(() => root.render(<Notice>资料格式不完整，请刷新后重试。</Notice>))
