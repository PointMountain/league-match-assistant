import { useEffect, useState, useMemo } from 'react'
import {
  CaretUp,
  CaretDown,
  Plus,
  Check,
  ArrowsLeftRight,
  Info,
} from '@phosphor-icons/react'
import { Popover, Tooltip } from 'antd'
import { Art, Modal, Options, Rarities, Search, TierBadge, RateBar } from './common'
import { augTier, date, matches, number, percent, qualities } from '../model'

export function useInsights(db, id) {
  const [data, setData] = useState(null)
  useEffect(() => {
    const controller = new AbortController()
    fetch('/hero-insights/' + id + '.json', { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw Error()
        const d = await res.json()
        if (d.heroId !== id || d.patch !== db.catalog.meta.patch) throw Error()
        const valid = (r) =>
          r?.games > 0 && Number.isFinite(r.winRate) && r.winRate >= 0 && r.winRate <= 100
        const stages = Object.fromEntries(
          ['1', '2', '3', '4'].map((k) => [
            k,
            (d.stages?.[k] || []).filter((r) => valid(r) && db.aug.has(r.id)),
          ]),
        )
        const pairs = (d.pairs || []).filter(
          (r) =>
            valid(r) &&
            r.ids?.length === 2 &&
            r.ids[0] !== r.ids[1] &&
            r.ids.every((a) => db.aug.has(a)),
        )
        const itemLinks = (d.itemLinks || []).filter(
          (r) => valid(r) && db.aug.has(r.augmentId) && db.gear.has(r.itemId),
        )
        if (!controller.signal.aborted) setData({ ...d, stages, pairs, itemLinks })
      })
      .catch(() => {
        if (!controller.signal.aborted) setData(false)
      })
    return () => controller.abort()
  }, [db, id])
  return data
}

function Source({ data, short = false }) {
  if (!data)
    return <span>{data === null ? '读取分轮数据…' : '暂无可核对的分轮与组合数据'}</span>
  return (
    <a href={data.sourceUrl} target="_blank" rel="noreferrer">
      {short
        ? 'V' + data.patch + ' · ' + date(data.asOf).slice(0, 10)
        : 'Veyra · V' + data.patch + ' · ' + date(data.asOf).slice(0, 10)}
    </a>
  )
}

const roundOptions = { 0: '全部轮次', 1: '第1轮', 2: '第2轮', 3: '第3轮', 4: '第4轮' }

export function Ranking({ db, hero, stats, data, game, choose, manual, jump }) {
  const [stage, setStage] = useState('0')
  const [query, setQuery] = useState('')
  const [rarity, setRarity] = useState('all')
  const [detail, setDetail] = useState(null)
  const [{ key, desc }, setSort] = useState({ key: 'games', desc: true })
  const canHover = typeof window !== 'undefined' && window.matchMedia('(hover: hover)').matches

  const all = stage === '0'
  const base = all ? hero.winRate : data?.heroWinRate
  const meta = db.catalog.meta
  const { chosenIds, slot } = game
  const replace = !!chosenIds[slot - 1]
  const rows = all ? stats.augments : data?.stages?.[stage]

  const list = useMemo(
    () =>
      (rows || [])
        .filter((r) => {
          const aug = db.aug.get(r.id)
          return aug && (rarity === 'all' || aug.rarity === rarity) && matches(aug, query)
        })
        .sort((a, b) => {
          if (a[key] == null || b[key] == null) return Number(a[key] == null) - Number(b[key] == null)
          return (a[key] - b[key]) * (desc ? -1 : 1) || b.games - a.games
        }),
    [rows, rarity, query, key, desc, db],
  )

  function metric(id, title, tip) {
    const on = key === id
    const btn = (
      <button
        type="button"
        className={'th-sort' + (on ? ' active' : '')}
        onClick={() => setSort({ key: id, desc: on ? !desc : id !== 'rank' })}
      >
        <span>{title}</span>
        {on && (desc ? <CaretDown size={11} weight="fill" /> : <CaretUp size={11} weight="fill" />)}
      </button>
    )
    return (
      <th className={'col-' + id} aria-sort={on ? (desc ? 'descending' : 'ascending') : undefined}>
        {tip ? <Tooltip title={tip}>{btn}</Tooltip> : btn}
      </th>
    )
  }

  function action(aug, inModal = false) {
    const selected = chosenIds.indexOf(aug.id)
    const Icon = selected !== -1 ? Check : replace ? ArrowsLeftRight : Plus
    const labelText =
      selected !== -1
        ? '第' + (selected + 1) + '格'
        : replace
          ? '换第' + slot + '格'
          : '选入第' + slot + '格'
    const aria =
      selected !== -1
        ? aug.name + '已在第' + (selected + 1) + '格'
        : (replace ? '换入' : '加入') + aug.name

    if (inModal) {
      return (
        <button
          type="button"
          className={'btn ' + (selected !== -1 ? '' : 'primary')}
          disabled={selected !== -1}
          aria-label={aria}
          onClick={() => {
            setDetail(null)
            choose(aug.id)
          }}
        >
          <Icon size={14} />
          {labelText}
        </button>
      )
    }

    const btn = (
      <button
        type="button"
        className={'row-pick ' + (selected !== -1 ? 'chosen' : replace ? 'swap' : 'add')}
        disabled={selected !== -1}
        aria-label={aria}
        onClick={() => {
          setDetail(null)
          choose(aug.id)
        }}
      >
        <Icon size={13} weight="bold" />
        {selected !== -1 && <span className="slot-num">{selected + 1}</span>}
      </button>
    )

    return <Tooltip title={selected !== -1 ? '已在第 ' + (selected + 1) + ' 格' : labelText}>{btn}</Tooltip>
  }

  const stageMismatch = !all && Number(stage) !== slot
  const scopePopover = (
    <div className="scope-pop">
      <p>
        <strong>数据来源：</strong>
        {all ? 'AramHex 终局持有样本' : 'Veyra ' + roundOptions[stage] + '分轮选取样本'}（
        {all ? 'V' + meta.patch + ' · ' + date(meta.asOf).slice(0, 10) : data ? 'V' + data.patch + ' · ' + date(data.asOf).slice(0, 10) : '暂无'}）
      </p>
      <p>
        <strong>胜率增加：</strong>
        持有/选取该卡的胜率 − 英雄整体基准胜率（{Number.isFinite(base) ? percent(base) : '–'}），单位为百分点。
      </p>
      <p>
        <strong>{all ? '持有率' : '选取率'}：</strong>
        {all
          ? '结算时持有该海克斯的场次占该英雄总出场的比例（同人同卡去重）。'
          : '该轮次内该海克斯被选取的占比（Veyra 公开聚合统计）。'}
      </p>
      <p>
        <strong>档位口径：</strong>
        按样本量向零收缩后的胜率差计算（shrunk = 胜率增加 × 场次 / (场次 + 1500)）：T0 ≥ +2.2、T1 ≥ +0.8、T2 ≥ -0.8、T3 ≥ -2.5、T4 &lt; -2.5；缺值不伪造。
      </p>
      <p>
        <strong>低样本标记：</strong>
        场次低于 {number(meta.lowSample)} 场标 * 并淡化显示，请谨慎参考。
      </p>
    </div>
  )

  return (
    <section className="ranking panel" id="ranking">
      <div className="row between wrap rank-head">
        <div className="row wrap rank-title-group">
          <h2>{hero.name}的海克斯</h2>
          <span className="scope-tag">{all ? '终局持有 · AramHex' : roundOptions[stage] + '选取 · Veyra'}</span>
          {Number.isFinite(base) && <span className="scope-base">基准 {percent(base)}</span>}
        </div>
        <div className="row rank-meta-right">
          <span className="source-meta">
            {all ? (
              <a href={meta.sourceUrl} target="_blank" rel="noreferrer">
                V{meta.patch} · {date(meta.asOf).slice(0, 10)}
              </a>
            ) : (
              <Source data={data} short />
            )}
          </span>
          <Popover content={scopePopover} trigger={['hover', 'click']} placement="bottomRight">
            <button type="button" className="info-trigger" aria-label="查看海克斯统计口径说明">
              <Info size={14} /> 口径
            </button>
          </Popover>
        </div>
      </div>

      <div className="row between wrap facets">
        <Rarities
          value={rarity}
          change={(r) => {
            setRarity(r)
          }}
        />
        <Options
          label="轮次"
          classes={'stage-tabs ' + (all ? 'mode-all' : 'mode-stage')}
          options={roundOptions}
          value={stage}
          change={(n) => {
            if (n !== stage) {
              setStage(n)
              setSort(n === '0' ? { key: 'games', desc: true } : { key: 'rank', desc: false })
            }
          }}
        />
      </div>

      <div className="row between wrap search-strip">
        <Search shortcut classes="underline-search" placeholder="搜索海克斯" value={query} change={setQuery} />
        <div className="row search-strip-right">
          {stageMismatch && (
            <span className="slot-sync-hint">
              查{roundOptions[stage]} · 点选将{replace ? '换' : '填'}第 {slot} 格
            </span>
          )}
          <span className="count-pill">{list.length} 张</span>
        </div>
      </div>

      <div className="ranking-table-wrap">
        <table className="metrics" aria-label="英雄海克斯表">
          <thead>
            <tr>
              {all ? (
                <th className="col-no">排名</th>
              ) : (
                metric('rank', '排名', '按来源轮次排名排序')
              )}
              <th className="col-aug">海克斯</th>
              <th className="col-tier">
                <Tooltip title="按样本量向零收缩后的胜率差分层：shrunk = 胜率增加 × 场次 / (场次 + 1500)，缺值不伪造。">
                  <span>档位</span>
                </Tooltip>
              </th>
              {metric('winRate', '胜率')}
              {metric(
                'pickRate',
                all ? '持有率' : '选取率',
                all
                  ? 'AramHex 终局口径：结算持有场次 / 该英雄总出场'
                  : 'Veyra 分轮口径：该轮次选取占比',
              )}
              {metric('delta', '胜率增加', '相对该英雄整体胜率的百分点差值（基准线为 0）')}
              {metric('games', '场次')}
              <th className="col-place" title={replace ? '点击换入第 ' + slot + ' 格' : '点击选入第 ' + slot + ' 格'}>
                {replace ? '换' + slot : '第' + slot + '格'}
              </th>
            </tr>
          </thead>
          <tbody>
            {list.map((r, i) => {
              const aug = db.aug.get(r.id)
              const chosen = chosenIds.includes(r.id)
              const low = r.games < meta.lowSample
              const deltaVal = Number.isFinite(base) ? r.delta : null
              const t = augTier(deltaVal, r.games)
              const popCard = (
                <div className="aug-pop-content">
                  <div className="row aug-pop-head">
                    <Art item={aug} size={36} />
                    <div>
                      <b>{aug.name}</b>
                      <small className={'rarity-text ' + aug.rarity}>
                        {qualities[aug.rarity]} · 档位 {t}
                      </small>
                    </div>
                  </div>
                  <p>{aug.description || '暂无技能说明'}</p>
                  <div className="aug-pop-foot">
                    <span>胜率 {percent(r.winRate)}</span>
                    <span>
                      {all ? '持有率' : '选取率'} {percent(r.pickRate)}
                    </span>
                    <span>场次 {number(r.games)}</span>
                  </div>
                </div>
              )
              return (
                <tr key={r.id} className={(chosen ? 'in-game ' : '') + (low ? 'is-low' : '')}>
                  <td className="col-no">{key === 'rank' ? (r.rank ?? '–') : i + 1}</td>
                  <td className="col-aug">
                    {canHover ? (
                      <Popover
                        content={popCard}
                        trigger={['hover', 'focus']}
                        placement="right"
                        mouseEnterDelay={0.15}
                      >
                        <button
                          type="button"
                          className={'row aug-info ' + aug.rarity}
                          onClick={() => setDetail({ aug, row: r, tier: t, delta: deltaVal })}
                          aria-label={'查看' + aug.name + '效果'}
                        >
                          <Art item={aug} size={34} />
                          <span className="aug-name-single">{aug.name}</span>
                        </button>
                      </Popover>
                    ) : (
                      <button
                        type="button"
                        className={'row aug-info ' + aug.rarity}
                        onClick={() => setDetail({ aug, row: r, tier: t, delta: deltaVal })}
                        aria-label={'查看' + aug.name + '效果'}
                      >
                        <Art item={aug} size={34} />
                        <span className="aug-name-single">{aug.name}</span>
                      </button>
                    )}
                  </td>
                  <td className="col-tier">
                    <TierBadge value={t} />
                  </td>
                  <td className="col-winRate">
                    <span className="num-cell">{percent(r.winRate)}</span>
                  </td>
                  <td className="col-pickRate">
                    <span className="num-cell">{percent(r.pickRate)}</span>
                  </td>
                  <td className="col-delta">
                    <RateBar value={deltaVal} base={0} span={12} mode="delta" />
                  </td>
                  <td className="col-games">
                    <span className={'num-cell' + (low ? ' low-count' : '')}>
                      {number(r.games)}
                      {low && (
                        <Tooltip title={'样本低于 ' + number(meta.lowSample) + ' 场，请谨慎参考'}>
                          <em className="low-mark">*</em>
                        </Tooltip>
                      )}
                    </span>
                  </td>
                  <td className="col-place">{action(aug)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>

        {!list.length && (
          <p className="empty">
            {!all && !rows?.length
              ? data === null
                ? '正在读取…'
                : '本轮暂无匹配的统计，可切回全部轮次。'
              : '筛选范围内没有匹配的样本。'}{' '}
            <button type="button" className="link" onClick={manual}>
              从完整图鉴选卡
            </button>
          </p>
        )}

        {list.length > 0 && (
          <div className="ranking-foot">
            <span>已全部显示 {list.length} 张海克斯</span>
            {jump && (
              <div className="row wrap ranking-foot-nav">
                <button type="button" className="link" onClick={() => jump('ranking')}>
                  回到海克斯顶部
                </button>
                <button type="button" className="link" onClick={() => jump('equipment')}>
                  跳至出装参考
                </button>
                <button type="button" className="link" onClick={() => jump('pairs')}>
                  跳至双卡组合
                </button>
                <button type="button" className="link" onClick={() => jump('links')}>
                  跳至联动装备
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {detail && (
        <Modal title={detail.aug.name} close={() => setDetail(null)}>
          <div className="row aug-modal-body">
            <Art item={detail.aug} size={52} />
            <div className="aug-modal-text">
              <div className="row wrap aug-modal-tags">
                <span className={'rarity-badge ' + detail.aug.rarity}>
                  {qualities[detail.aug.rarity]}
                </span>
                <TierBadge value={detail.tier} />
                <span className="meta-item">
                  {all ? 'AramHex 终局持有' : 'Veyra ' + roundOptions[stage]}
                </span>
              </div>
              <p className="aug-modal-desc">{detail.aug.description || '暂无效果说明'}</p>
            </div>
          </div>
          <div className="aug-modal-metrics">
            <div>
              <small>胜率</small>
              <strong>{percent(detail.row.winRate)}</strong>
            </div>
            <div>
              <small>{all ? '持有率' : '选取率'}</small>
              <strong>{percent(detail.row.pickRate)}</strong>
            </div>
            <div>
              <small>胜率增加</small>
              <strong>
                <RateBar value={detail.delta} base={0} span={12} mode="delta" />
              </strong>
            </div>
            <div>
              <small>场次</small>
              <strong>{number(detail.row.games)}</strong>
            </div>
          </div>
          <div className="row between wrap modal-foot-row">
            {detail.aug.heroIds ? (
              <small>该卡仅在分轮快照收录，暂无终局持有数据</small>
            ) : (
              <a className="link" href={'#/augments/' + detail.aug.id}>
                反查适配英雄 →
              </a>
            )}
            <div className="row">
              <small>目标：第 {slot} 格</small>
              {action(detail.aug, true)}
            </div>
          </div>
        </Modal>
      )}
    </section>
  )
}

function Name({ item, chosen }) {
  return (
    <span className={'row short-name' + (chosen ? ' active' : '')}>
      <Art item={item} size={26} />
      <span>{item.name}</span>
    </span>
  )
}

export function Associations({ db, data, game, apply, items = false }) {
  const selected = game.chosenIds.filter(Boolean)
  const rows = items ? data?.itemLinks : data?.pairs
  const related = (r) =>
    items ? selected.includes(r.augmentId) : r.ids.some((id) => selected.includes(id))
  const ordered = [...(rows || [])].sort(
    (a, b) => Number(related(b)) - Number(related(a)) || b.winRate - a.winRate || b.games - a.games,
  )
  const hasMatch = ordered.some(related)
  const noExactPair =
    !items && selected.length >= 2 && !ordered.some((r) => r.ids.every((id) => selected.includes(id)))
  const key = items ? 'links' : 'pairs'

  return (
    <section className={'panel associations ' + (items ? 'assoc-links' : 'assoc-pairs')} id={key}>
      <div className="row between wrap assoc-head">
        <h2>{items ? '联动装备' : '高胜率双卡组合'}</h2>
        {data && (
          <small className="source-date">
            <Source data={data} />
          </small>
        )}
      </div>
      <div className="assoc-sub">
        <small>
          {items ? '单卡与装备共现统计，非出装推荐' : '两张海克斯同时持有时的胜率，独立于轮次筛选'}
          {selected.length > 0 &&
            ordered.length > 0 &&
            (noExactPair
              ? ' · 已选卡间暂无双卡样本'
              : hasMatch
                ? ' · 已选相关优先'
                : ' · 暂无已选相关样本，列出其他记录')}
        </small>
      </div>
      {ordered.length ? (
        <div className="assoc-table-wrap">
          <table aria-label={items ? '装备联动表' : '双卡组合表'}>
            <thead>
              <tr>
                <th>{items ? '海克斯 → 装备' : '海克斯组合'}</th>
                <th>{items ? '共现胜率' : '组合胜率'}</th>
                <th>场次</th>
                {!items && <th>操作</th>}
              </tr>
            </thead>
            <tbody>
              {ordered.map((r) => {
                const ids = items ? [r.augmentId, r.itemId] : r.ids
                const complete = !items && ids.every((id) => selected.includes(id))
                const hit = related(r)
                return (
                  <tr key={ids.join('-')} className={hit ? 'matched-row' : ''}>
                    <td>
                      <div className="combo">
                        <Name item={db.aug.get(ids[0])} chosen={selected.includes(ids[0])} />
                        <span className="combo-op">{items ? '→' : '+'}</span>
                        <Name
                          item={(items ? db.gear : db.aug).get(ids[1])}
                          chosen={!items && selected.includes(ids[1])}
                        />
                      </div>
                    </td>
                    <td>
                      <strong className={items ? 'co-rate' : 'pair-rate'} title={percent(r.winRate)}>
                        {r.winRate.toFixed(1)}%
                      </strong>
                    </td>
                    <td>
                      <span className="num-cell">{number(r.games)}</span>
                    </td>
                    {!items && (
                      <td>
                        <button
                          type="button"
                          className={'take ' + (complete ? 'chosen' : 'add')}
                          disabled={complete}
                          onClick={() => apply(ids)}
                        >
                          {complete ? '已选' : '应用'}
                        </button>
                      </td>
                    )}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="empty">
          {data === null
            ? '正在读取…'
            : items
              ? '无可核对的联动样本，请参考上方出装推荐。'
              : '暂无该英雄的双卡样本。'}
        </p>
      )}
    </section>
  )
}
