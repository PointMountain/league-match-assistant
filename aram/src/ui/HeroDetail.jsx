import { useState, useMemo, useRef, useEffect } from 'react'
import {
  ArrowUUpLeft,
  ArrowsLeftRight,
  Link,
  CornersOut,
  CornersIn,
  Plus,
  Images,
  Check,
  X,
  CaretDown,
  Books,
  ArrowCounterClockwise,
  Sparkle,
  DotsThree,
} from '@phosphor-icons/react'
import { Dropdown, Tooltip } from 'antd'
import { Art, Modal, Delta, Favorite, Select, TierBadge } from './common'
import {
  percent,
  number,
  date,
  qualities,
  rounds,
  sharePath,
  heroPath,
  placements,
  setCards,
  tier,
} from '../model'
import { recommend } from '../engine'
import Picker from './Picker'
import { Equipment } from './Equipment'
import { useInsights, Ranking, Associations } from './Insights'

function Card({ aug, data, choose, featured, position, slot, replacing }) {
  return (
    <article className={'card ' + aug.rarity + (featured ? ' top-pick' : '')}>
      <div className="row card-head">
        <Art item={aug} size={40} />
        <div className="card-title">
          <div className="row card-name-row">
            {aug.heroIds ? <b>{aug.name}</b> : <a href={'#/augments/' + aug.id}>{aug.name}</a>}
            {featured && <span className="top-badge">最高适配</span>}
          </div>
          <small>
            {position && '第 ' + position + ' 张 · '}
            {qualities[aug.rarity]}
            {data.games == null ? ' · 暂无样本' : data.lowSample ? ' · 样本少' : ''}
          </small>
        </div>
        <span className="score" title="规则适配分（满分 100，仅作排序参考）">
          <small>适配分</small>
          {data.score ?? '–'}
        </span>
      </div>
      <p className="effect">{aug.description || '暂无技能说明'}</p>
      <div className="stats">
        <span>
          <small>终局胜率</small>
          <strong>{percent(data.winRate)}</strong>
        </span>
        <span>
          <small>胜率增加</small>
          <Delta value={data.delta} />
        </span>
        <span>
          <small>场次</small>
          <span>{number(data.games)}</span>
        </span>
      </div>
      <p className="reason">{data.reason}</p>
      <button
        type="button"
        className={'btn ' + (featured ? 'primary' : '')}
        onClick={() => choose(data.id)}
        aria-label={'选定' + aug.name}
      >
        <Check size={14} /> {replacing ? '替换第 ' + slot + ' 格' : '选入第 ' + slot + ' 格'}
      </button>
    </article>
  )
}

function Replace({ db, game, request, close, confirm }) {
  const [changes, setChanges] = useState(request.changes)
  const valid =
    changes.every((c) => c.slot) && new Set(changes.map((c) => c.slot)).size === changes.length
  return (
    <Modal title="确认替换海克斯？" close={close}>
      <div className="replace-list">
        {changes.map(({ id, slot }, i) => {
          const aug = db.aug.get(id)
          const slotOptions = rounds
            .filter((n) => !request.keep.includes(game.chosenIds[n - 1]))
            .map((n) => ({
              value: String(n),
              label: '第 ' + n + ' 格 · ' + (db.aug.get(game.chosenIds[n - 1])?.name || '空位'),
              disabled: changes.some((c, j) => i !== j && c.slot === n),
            }))
          return (
            <div className="row wrap between replace-row" key={id}>
              <span className="row">
                <Art size={30} item={aug} />
                <b>{aug.name}</b>
              </span>
              <Select
                label={'为' + aug.name + '选择位置'}
                placeholder="请选择替换位置"
                value={slot ? String(slot) : ''}
                options={slotOptions}
                change={(val) =>
                  setChanges(changes.map((r, j) => (j === i ? { id, slot: Number(val) } : r)))
                }
              />
            </div>
          )
        })}
      </div>
      <small>所选位置的旧卡将被替换，其余位置不变，随时可撤销。</small>
      <div className="row between modal-foot-row">
        <button type="button" className="btn" onClick={close}>
          取消
        </button>
        <button type="button" className="btn primary" disabled={!valid} onClick={() => confirm(changes)}>
          确认替换
        </button>
      </div>
    </Modal>
  )
}

export function HeroDetail({ stopSharing, db, hero, stats, game, patch, mini, toast, favorites, toggle }) {
  const [picker, setPicker] = useState(null)
  const [fallback, setFallback] = useState('')
  const [request, setRequest] = useState(null)
  const data = useInsights(db, hero.id)
  const rail = useRef(null)
  const wrap = useRef(null)
  const { candidateIds, chosenIds, slot } = game
  const comparing = candidateIds.length > 0
  const selected = chosenIds.filter(Boolean)
  const current = chosenIds[slot - 1]
  const heroTier = tier(hero.rank, db.catalog.heroes.length)

  useEffect(() => {
    const el = rail.current
    const host = wrap.current
    if (!el || !host) return
    const syncHeight = () => {
      const sticky = getComputedStyle(el).position === 'sticky'
      host.style.setProperty('--rail-h', (sticky ? el.offsetHeight : 0) + 'px')
    }
    syncHeight()
    const ro = new ResizeObserver(syncHeight)
    ro.observe(el)
    window.addEventListener('resize', syncHeight)
    return () => {
      ro.disconnect()
      window.removeEventListener('resize', syncHeight)
    }
  }, [mini, comparing])

  const baseRec = useMemo(
    () =>
      recommend(db.catalog, stats, {
        chosenIds: [],
        ownedIds: [],
        scenario: 'default',
        round: 1,
      }),
    [db, stats],
  )
  const rec = useMemo(
    () =>
      recommend(db.catalog, stats, {
        ...game,
        chosenIds: game.chosenIds.filter(Boolean),
        round: game.slot,
      }),
    [db, stats, game],
  )
  const candidates = useMemo(
    () =>
      comparing && current
        ? recommend(db.catalog, stats, {
            ...game,
            chosenIds: game.chosenIds.filter((id) => id && id !== current),
            round: slot,
          }).augments
        : rec.augments,
    [db, stats, game, slot, current, comparing, rec],
  )

  const plan = rec.builds.find((b) => b.ids.join(',') === game.build) || rec.builds[0]
  const basePlan = baseRec.builds[0]
  const baseIds = basePlan?.ids || []
  const changedIds = useMemo(
    () => new Set((plan?.ids || []).filter((id) => !baseIds.includes(id))),
    [plan, baseIds],
  )
  const replacedIds = useMemo(
    () => baseIds.filter((id) => !(plan?.ids || []).includes(id)),
    [plan, baseIds],
  )
  const buildChanged =
    changedIds.size > 0 || Boolean(plan && basePlan && plan.ids.join(',') !== basePlan.ids.join(','))

  function jump(id) {
    const section = document.getElementById(id)
    if (!section) return
    const offset =
      rail.current && getComputedStyle(rail.current).position === 'sticky' ? rail.current.offsetHeight : 0
    window.scrollTo({
      top: Math.max(0, window.scrollY + section.getBoundingClientRect().top - offset - 10),
      behavior: 'instant',
    })
  }
  function commit(changes) {
    const next = setCards(game, changes)
    if (next) patch(next)
    setRequest(null)
  }
  function choose(id) {
    const changes = [{ id, slot }]
    if (current) setRequest({ changes, keep: [] })
    else commit(changes)
  }
  function apply(ids) {
    const changes = placements(game, ids)
    if (changes.some((c) => !c.slot)) setRequest({ changes, keep: ids })
    else if (changes.length) commit(changes)
  }
  async function copy() {
    const url = new URL(sharePath(hero.id, game, mini), location.href).href
    try {
      await navigator.clipboard.writeText(url)
      toast('已复制构筑分享链接')
    } catch {
      setFallback(url)
    }
  }
  const reset = picker === 'reset'

  const moreItems = [
    { key: 'library', label: '图鉴选卡', onClick: () => setPicker(slot - 1) },
    { key: 'copy', label: '复制构筑', onClick: () => copy() },
    {
      key: 'mini',
      label: mini ? '完整版' : '精简版',
      onClick: () => {
        location.hash = heroPath(hero.id, !mini)
      },
    },
    { type: 'divider' },
    { key: 'reset', label: '重开本局', danger: true, onClick: () => setPicker('reset') },
  ]

  return (
    <div className="hero-page" ref={wrap}>
      <div className="row between wrap play-head">
        <div className="row hero-ident">
          <Art item={hero} size={mini ? 44 : 60} />
          <div className="hero-title-group">
            <div className="row hero-kicker">
              <span className="kicker-tag">英雄</span>
              <a className="crumb-link" href="#/heroes">
                英雄排行
              </a>
              <span className="crumb-sep">/</span>
              <span>{hero.name}</span>
            </div>
            <div className="row wrap hero-name-line">
              <h1>{hero.name}</h1>
              {!mini && <span className="hero-sub">{hero.title}</span>}
              <TierBadge value={heroTier} />
              {hero.rank && (
                <span className="hero-rank-meta">
                  第 <b>{hero.rank}</b> 名 / {db.catalog.heroes.length}
                </span>
              )}
              <Favorite
                name={hero.name}
                active={favorites.includes(hero.id)}
                toggle={() => toggle(hero.id)}
              />
              <a className="link switch-hero" href="#/heroes">
                <ArrowsLeftRight size={13} /> 换英雄
              </a>
            </div>
          </div>
        </div>

        <div className="row wrap hero-right-cluster">
          {!mini && (
            <div className="hero-kpi-strip" aria-label="英雄概览指标">
              <div>
                <small>胜率</small>
                <strong>{percent(hero.winRate)}</strong>
              </div>
              <Tooltip
                title={
                  '英雄出场率 = 该英雄出场次数 ÷ 同源有效对局数（AramHex V' +
                  db.catalog.meta.patch +
                  ' · 截至 ' +
                  date(db.catalog.meta.asOf).slice(0, 10) +
                  ' · ' +
                  number(db.catalog.meta.matches) +
                  ' 场，10 人同局合计 1000%）。AramHex 原始席位占比：' +
                  percent(hero.participationRate) +
                  '。'
                }
              >
                <div className="kpi-with-tip">
                  <small>出场率</small>
                  <strong>{percent(hero.pickRate)}</strong>
                </div>
              </Tooltip>
              <div>
                <small>场次</small>
                <strong>{number(hero.games)}</strong>
              </div>
            </div>
          )}
          <div className="row actions">
            <button
              type="button"
              className={'btn ' + (comparing ? 'primary' : 'primary')}
              disabled={selected.length === 4}
              onClick={() => setPicker('cards')}
            >
              <Images size={14} />
              {comparing ? '编辑候选 (' + candidateIds.length + ')' : '添加候选 / 截图'}
            </button>
            <button type="button" className="btn desktop-action" onClick={() => setPicker(slot - 1)}>
              <Books size={14} />
              图鉴选卡
            </button>
            <button type="button" className="btn desktop-action" onClick={copy}>
              <Link size={14} />
              复制构筑
            </button>
            <a className="btn desktop-action" href={heroPath(hero.id, !mini)}>
              {mini ? (
                <>
                  <CornersOut size={14} />
                  完整版
                </>
              ) : (
                <>
                  <CornersIn size={14} />
                  精简版
                </>
              )}
            </a>
            <button
              type="button"
              className="btn danger-subtle desktop-action"
              onClick={() => setPicker('reset')}
            >
              <ArrowCounterClockwise size={14} />
              重开
            </button>
            <Dropdown menu={{ items: moreItems }} trigger={['click']} placement="bottomRight">
              <button type="button" className="btn mobile-more-btn" aria-label="更多操作">
                <DotsThree size={16} weight="bold" /> 更多
              </button>
            </Dropdown>
          </div>
        </div>
      </div>

      <hr className="ink-rule hero-divider" />

      <div className="rail" ref={rail}>
        {stopSharing && (
          <div className="row between rail-sharing">
            <span>窗口识别中 · 自动更新可撤销</span>
            <button type="button" className="rail-stop" onClick={stopSharing}>停止共享</button>
          </div>
        )}
        <section className="progress" aria-label="本局海克斯卡槽">
          <div className="row between progress-head">
            <div className="row progress-title">
              <span className="dock-hero">
                <Art item={hero} size={20} />
                <b>{hero.name}</b>
              </span>
              <h2>
                本局海克斯 <small>{selected.length}/4</small>
              </h2>
              <span className={'target' + (current ? ' replacing' : '')}>
                {current ? '替换第 ' + slot + ' 格' : '填入第 ' + slot + ' 格'}
              </span>
            </div>
            <div className="row progress-ops">
              <button
                type="button"
                className="link"
                disabled={!game.undo.length}
                onClick={() => patch('undo')}
              >
                <ArrowUUpLeft size={13} />
                撤销
                {game.undo.length > 0 && (
                  <span className="undo-count" aria-hidden="true">
                    {game.undo.length}
                  </span>
                )}
              </button>
              <button
                type="button"
                className="link"
                disabled={!selected.length}
                onClick={() => setPicker('clear')}
              >
                清空
              </button>
            </div>
          </div>
          <div className="slots">
            {rounds.map((n) => {
              const aug = db.aug.get(chosenIds[n - 1])
              const isNow = slot === n
              return (
                <div
                  className={
                    'slot ' + (aug ? 'filled ' + aug.rarity : 'empty-slot') + (isNow ? ' now' : '')
                  }
                  key={n}
                >
                  <button
                    type="button"
                    className="slot-target"
                    aria-label={'第' + n + '格' + (aug ? '，替换' + aug.name : '，空位')}
                    aria-pressed={isNow}
                    onClick={() => patch({ slot: n })}
                    title={
                      aug ? '点击选中第 ' + n + ' 格以替换「' + aug.name + '」' : '点击定位到第 ' + n + ' 格'
                    }
                  >
                    <span className="slot-idx">{n}</span>
                    {aug ? (
                      <>
                        <Art item={aug} size={24} />
                        <b className="slot-name">{aug.name}</b>
                      </>
                    ) : (
                      <span className="slot-placeholder">
                        <Plus size={12} /> {isNow ? '待填入' : '待选'}
                      </span>
                    )}
                  </button>
                  {aug && (
                    <button
                      type="button"
                      className="remove"
                      aria-label={'删除第' + n + '格' + aug.name}
                      title={'移除第 ' + n + ' 格'}
                      onClick={() => commit([{ slot: n, id: null }])}
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>
              )
            })}
          </div>
        </section>

        <button
          type="button"
          className={'build-now' + (buildChanged ? ' has-change' : '')}
          onClick={() => jump('equipment')}
          aria-live="polite"
        >
          <span className="build-head">
            <b>核心出装</b>
            {buildChanged ? (
              <span className="change-pill">
                <Sparkle size={11} weight="fill" /> 已因选择调整
              </span>
            ) : plan?.games != null ? (
              <span className="sample-mini">实测 {percent(plan.winRate)}</span>
            ) : (
              <span className="sample-mini">规则推算</span>
            )}
            <CaretDown size={13} className="build-jump-icon" />
          </span>
          <span className="build-items">
            {plan?.ids.map((id) => {
              const isChanged = changedIds.has(id)
              return (
                <span key={id} className={'row build-chip' + (isChanged ? ' changed' : '')}>
                  <Art item={db.gear.get(id)} size={22} />
                  <span>{db.gear.get(id).name}</span>
                </span>
              )
            })}
          </span>
          <span className="why">{plan?.reason || '没有适用三件套，点此查看后续装备。'}</span>
        </button>

        <nav className="rail-nav" aria-label="页内分区跳转">
          <button type="button" onClick={() => jump('ranking')}>
            海克斯排名
          </button>
          <button type="button" className={buildChanged ? 'has-dot' : ''} onClick={() => jump('equipment')}>
            完整出装
          </button>
          <button type="button" onClick={() => jump('pairs')}>
            双卡组合
          </button>
          <button type="button" onClick={() => jump('links')}>
            联动装备
          </button>
          {comparing && (
            <button type="button" className="nav-compare" onClick={() => jump('compare')}>
              候选对比
            </button>
          )}
        </nav>
      </div>

      {comparing && (
        <section className="panel compare" id="compare">
          <div className="row between wrap compare-head">
            <div className="row wrap">
              <h2>第 {slot} 格 · 候选对比</h2>
              <span className="scope-tag">AramHex 终局样本 · 适配分为规则评分（满分 100）</span>
            </div>
            <div className="row">
              <button type="button" className="link" onClick={() => setPicker('cards')}>
                <Images size={14} /> 调整候选
              </button>
              <button type="button" className="link" onClick={() => patch({ candidateIds: [] })}>
                <X size={14} /> 清空候选
              </button>
            </div>
          </div>
          <div className={'cards count' + candidateIds.length}>
            {candidateIds.map((id, i) => {
              const row = candidates.find((a) => a.id === id)
              return (
                row && (
                  <Card
                    key={id}
                    data={row}
                    aug={db.aug.get(id)}
                    choose={choose}
                    position={i + 1}
                    slot={slot}
                    replacing={Boolean(current)}
                    featured={row.score === candidates[0].score}
                  />
                )
              )
            })}
          </div>
        </section>
      )}

      <div className="workspace">
        <Ranking
          db={db}
          hero={hero}
          stats={stats}
          data={data}
          game={game}
          choose={choose}
          manual={() => setPicker(slot - 1)}
          jump={jump}
        />
        <div className="side-stack">
          <Equipment
            db={db}
            game={game}
            patch={patch}
            rec={rec}
            basePlan={basePlan}
            changedIds={changedIds}
            replacedIds={replacedIds}
            buildChanged={buildChanged}
            pick={setPicker}
            jump={jump}
          />
          <Associations db={db} data={data} game={game} apply={apply} />
          <Associations db={db} data={data} game={game} items />
        </div>
      </div>

      {reset || picker === 'clear' ? (
        <Modal title={reset ? '重新开始这一局？' : '清空本局海克斯？'} close={() => setPicker(null)}>
          <p>
            {reset
              ? '清除' + hero.name + '的选卡、候选、已购装备和敌方类型。其他英雄的记录会保留。'
              : '清除四格选卡及候选，保留已购装备和敌方类型。'}
          </p>
          <div className="row between modal-foot-row">
            <button type="button" className="btn" onClick={() => setPicker(null)}>
              取消
            </button>
            <button
              type="button"
              className="btn primary"
              onClick={() => {
                patch(reset ? null : { chosenIds: [], slot: 1, candidateIds: [], build: '' })
                setPicker(null)
              }}
            >
              {reset ? '确认重开' : '确认清空'}
            </button>
          </div>
        </Modal>
      ) : (
        picker !== null && (
          <Picker
            db={db}
            game={game}
            mode={picker}
            close={() => setPicker(null)}
            apply={(values) => {
              if (Number.isInteger(picker)) commit([{ slot: picker + 1, id: values.id }])
              else patch(values)
              if (picker === 'cards') requestAnimationFrame(() => jump('compare'))
              setPicker(null)
            }}
          />
        )
      )}
      {request && (
        <Replace db={db} game={game} request={request} close={() => setRequest(null)} confirm={commit} />
      )}
      {fallback && (
        <Modal title="复制构筑分享链接" close={() => setFallback('')}>
          <p>浏览器未开放剪贴板，请手动复制。</p>
          <input
            className="copy-fallback-input"
            aria-label="构筑链接"
            value={fallback}
            readOnly
            autoFocus
            onFocus={(e) => e.target.select()}
          />
        </Modal>
      )}
    </div>
  )
}
