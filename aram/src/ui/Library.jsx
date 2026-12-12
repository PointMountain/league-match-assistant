import { useEffect, useState } from 'react'
import { ArrowLeft, ArrowCounterClockwise, CaretRight, Info } from '@phosphor-icons/react'
import { Popover, Tooltip } from 'antd'
import {
  Art,
  Search,
  Grid,
  column,
  Favorite,
  Select,
  Delta,
  Rarities,
  Wait,
  TierBadge,
  RateBar,
} from './common'
import { tier, tiers, tierInfo, matches, date, percent, number, qualities } from '../model'

const samples = {
  0: '全部样本',
  100000: '≥ 10 万场',
  200000: '≥ 20 万场',
  300000: '≥ 30 万场',
  500000: '≥ 50 万场',
}

export function HeroLabel({ hero, to = '#/hero/' + hero.id }) {
  return (
    <a href={to} className="row label hero-label">
      <Art item={hero} size={32} />
      <span className="hero-text">
        <b>{hero.name}</b>
        <small>{hero.title}</small>
      </span>
    </a>
  )
}

export function AugLabel({ aug }) {
  const canHover = typeof window !== 'undefined' && window.matchMedia('(hover: hover)').matches
  const linkEl = (
    <a href={'#/augments/' + aug.id} className={'row label aug-label ' + aug.rarity}>
      <Art item={aug} size={34} />
      <span className="aug-text">
        <b>{aug.name}</b>
      </span>
    </a>
  )
  if (!canHover) return linkEl
  const card = (
    <div className="aug-pop-content">
      <div className="row aug-pop-head">
        <Art item={aug} size={36} />
        <div>
          <b>{aug.name}</b>
          <small className={'rarity-text ' + aug.rarity}>{qualities[aug.rarity]}</small>
        </div>
      </div>
      <p>{aug.description || '暂无技能说明'}</p>
    </div>
  )
  return (
    <Popover content={card} trigger={['hover', 'focus']} placement="right" mouseEnterDelay={0.18}>
      {linkEl}
    </Popover>
  )
}

export function Heroes({ db, favorites, toggle, recent }) {
  const { heroes, meta } = db.catalog
  const [query, setQuery] = useState('')
  const [role, setRole] = useState('全部定位')
  const [level, setLevel] = useState('全部')
  const [min, setMin] = useState('0')

  const filtered = query !== '' || role !== '全部定位' || level !== '全部' || min !== '0'
  const reset = () => {
    setQuery('')
    setRole('全部定位')
    setLevel('全部')
    setMin('0')
  }

  const roles = [...new Set(heroes.flatMap((h) => h.roles))]
  const roleOptions = Object.fromEntries(['全部定位', ...roles, '收藏'].map((k) => [k, k]))

  const tierCounts = Object.fromEntries(
    tiers.map((t) => [t, heroes.filter((h) => tier(h.rank, heroes.length) === t).length]),
  )

  const data = heroes.filter(
    (h) =>
      matches(h, query) &&
      (role === '全部定位' || (role === '收藏' ? favorites.includes(h.id) : h.roles.includes(role))) &&
      (level === '全部' || tier(h.rank, heroes.length) === level) &&
      (min === '0' || h.games >= Number(min)),
  )

  const target = (h) => '#/hero/' + h.id
  const columns = [
    column('rank', '名次', (h) => <span className="rank-num">{h.rank ?? '–'}</span>, true, {
      meta: { sortLabel: '名次' },
    }),
    column(
      'hero',
      '英雄',
      (h) => (
        <div className="row identity">
          <HeroLabel hero={h} to={target(h)} />
          <Favorite name={h.name} active={favorites.includes(h.id)} toggle={() => toggle(h.id)} />
        </div>
      ),
      false,
    ),
    column(
      'tier',
      '档位',
      (h) => {
        const t = tier(h.rank, heroes.length)
        return <TierBadge value={t} title={tierInfo[t]} />
      },
      false,
      {
        meta: {
          tip: '按榜内真实名次分层：T0 前 10.5%、T1 至 30%、T2 至 65%、T3 至 95%、T4 其余，缺名次不计算。',
        },
      },
    ),
    column('winRate', '胜率', (h) => <RateBar value={h.winRate} base={50} span={10} mode="winRate" />, true, {
      meta: { sortLabel: '胜率', tip: '相对 50% 基准线展示：绿色高于 50%，红色低于 50%。' },
    }),
    column(
      'pickRate',
      '出场率',
      (h) => (
        <span
          className="num-cell"
          title={
            Number.isFinite(h.participationRate)
              ? 'AramHex 原始出场占比（占全部出场人次）：' + percent(h.participationRate)
              : undefined
          }
        >
          {percent(h.pickRate)}
        </span>
      ),
      true,
      {
        meta: {
          sortLabel: '出场率',
          tip:
            'AramHex V' +
            meta.patch +
            '（截至 ' +
            date(meta.asOf).slice(0, 10) +
            '）：英雄出场次数 ÷ 有效对局数（' +
            number(meta.matches) +
            ' 场，10 人同局合计 1000%）。AramHex 原始 pick_rate 为席位占比（÷ ' +
            number(meta.heroParticipations) +
            '，约为 1/10）；与 Veyra 样本不同，数值略有差异。',
        },
      },
    ),
    column(
      'games',
      '场次',
      (h) => (
        <span className="num-cell">
          {number(h.games)}
          {h.lowSample && (
            <Tooltip title="样本偏少，请谨慎参考">
              <em className="low-mark">*</em>
            </Tooltip>
          )}
        </span>
      ),
      true,
      { meta: { sortLabel: '场次' } },
    ),
  ]

  return (
    <section className="ladder">
      <div className="row between wrap ladder-head">
        <div className="ladder-title-block">
          <div className="row ladder-kicker">
            <span className="kicker-tag">英雄</span>
            <span>
              海克斯大乱斗 · 国服 V{meta.patch} · 截至 {date(meta.asOf).slice(0, 10)} ·{' '}
              {number(meta.matches)} 场
            </span>
          </div>
          <h1>英雄排行</h1>
        </div>
        <div className="ladder-count-big" aria-label={'共 ' + data.length + ' 位英雄'}>
          <strong>{data.length}</strong>
          <small>位英雄</small>
        </div>
      </div>

      <hr className="ink-rule" />

      <div className="row between wrap filter-toolbar">
        <Search
          shortcut
          classes="underline-search"
          value={query}
          change={setQuery}
          placeholder="搜索英雄名、称号、拼音或首字母"
          enter={() => {
            if (data.length) location.hash = target(data[0])
          }}
        />
        <div className="row wrap toolbar-right">
          <div className="tier-segment" role="group" aria-label="档位筛选">
            <button
              type="button"
              aria-pressed={level === '全部'}
              onClick={() => setLevel('全部')}
            >
              全部
            </button>
            {tiers.map((t) => (
              <button
                key={t}
                type="button"
                aria-pressed={level === t}
                onClick={() => setLevel(t)}
              >
                <span>{t}</span>
                <em>{tierCounts[t]}</em>
              </button>
            ))}
          </div>
          <div className="row filters">
            <Select label="定位筛选" options={roleOptions} value={role} change={setRole} />
            <Select label="样本筛选" options={samples} value={min} change={setMin} />
            {filtered && (
              <button type="button" className="link reset-inline" onClick={reset}>
                <ArrowCounterClockwise size={13} /> 重置
              </button>
            )}
          </div>
          <span className="match-count">
            {data.length} / {heroes.length}
          </span>
        </div>
      </div>

      {recent.length > 0 && (
        <div className="row recent">
          <span className="recent-label">最近</span>
          {recent.map((id, index) => (
            <a key={id} className="recent-chip" href={'#/hero/' + id}>
              <Art item={db.hero.get(id)} size={20} />
              <span>{index === 0 && '继续 · '}{db.hero.get(id).name}</span>
            </a>
          ))}
        </div>
      )}

      <Grid
        data={data}
        columns={columns}
        initial="rank"
        desc={false}
        label="英雄榜"
        classes="heroes"
        renderMobileDetail={(h) => (
          <div className="mobile-hero-detail">
            <strong className="detail-name">{h.name}</strong>
            <div className="mobile-detail-grid">
              <div>
                <small>称号</small>
                <span>{h.title}</span>
              </div>
              <div>
                <small>定位</small>
                <span>{h.roles.join(' / ')}</span>
              </div>
              <div>
                <small>胜率</small>
                <span>{percent(h.winRate)}</span>
              </div>
              <div>
                <small>出场率</small>
                <span>{percent(h.pickRate)}</span>
              </div>
              <div>
                <small>原席位占比</small>
                <span>{percent(h.participationRate)}</span>
              </div>
              <div>
                <small>场次</small>
                <span>{number(h.games)}</span>
              </div>
            </div>
            <a className="link mobile-go-link" href={target(h)}>
              进入选卡与出装 <CaretRight size={13} />
            </a>
          </div>
        )}
        empty={
          <>
            {role === '收藏' ? '尚未收藏英雄，点击星标即可加入收藏。' : '当前筛选没有匹配的英雄。'}{' '}
            <button type="button" className="link" onClick={reset}>
              清除筛选
            </button>
          </>
        }
      />

      <p className="fine ladder-foot">
        AramHex 常规对局样本（V{meta.patch} · 截至 {date(meta.asOf).slice(0, 10)} ·{' '}
        {number(meta.matches)} 场）· 档位按榜内名次占比分层（T0 前 10.5%），出场率 =
        英雄出场次数 ÷ 有效对局数（10 人同局合计 1000%，原始席位占比为其 1/10；与 Veyra 样本不同）。
        <a href="#/about">查看完整统计口径</a>
      </p>
    </section>
  )
}

export function Augments({ db, id }) {
  const [index, setIndex] = useState(null)
  const [query, setQuery] = useState('')
  const [rarity, setRarity] = useState('all')

  useEffect(() => {
    let active = true
    fetch('/data/augments.json')
      .then((r) => r.json())
      .then((data) => {
        if (active) setIndex(data)
      })
      .catch(() => {
        if (active) setIndex(false)
      })
    return () => {
      active = false
    }
  }, [])

  if (!index) return <Wait failed={index === false} />

  const aug = db.aug.get(id)
  if (aug) {
    const record = index[id]
    const list = (record?.heroes || []).filter(
      (h) => db.hero.has(h.id) && matches(db.hero.get(h.id), query),
    )
    const columns = [
      column('hero', '英雄', (h) => <HeroLabel hero={db.hero.get(h.id)} />, false),
      column(
        'base',
        '英雄胜率',
        (h) => <span className="num-cell">{percent(db.hero.get(h.id).winRate)}</span>,
        true,
        { accessorFn: (h) => db.hero.get(h.id).winRate },
      ),
      column('winRate', '持有胜率', (h) => <span className="num-cell strong">{percent(h.winRate)}</span>),
      column('delta', '胜率增加', (h) => <RateBar value={h.delta} base={0} span={12} mode="delta" />),
      column('games', '场次', (h) => <span className="num-cell">{number(h.games)}</span>),
    ]
    return (
      <section className="reverse-page">
        <a className="back" href="#/augments">
          <ArrowLeft size={14} /> 返回海克斯图鉴
        </a>
        <section className={'strip ' + aug.rarity}>
          <Art item={aug} size={64} />
          <div className="strip-body">
            <div className="row wrap strip-meta">
              <span className={'rarity-badge ' + aug.rarity}>{qualities[aug.rarity]}</span>
              {record && (
                <>
                  <span className="meta-item">
                    全英雄加权胜率增加 <Delta value={record.delta} />
                  </span>
                  <span className="meta-item">终局样本 {number(record.games)} 场</span>
                </>
              )}
            </div>
            <h1>{aug.name}</h1>
            <p>{aug.description || '暂无技能说明'}</p>
          </div>
        </section>

        <div className="white-slab reverse-slab">
          <div className="row between wrap slab-head">
            <div className="row">
              <h2>适配英雄</h2>
              <span className="count-text">{list.length} 位</span>
            </div>
            <Search
              shortcut
              classes="underline-search"
              value={query}
              change={setQuery}
              placeholder="搜索英雄、称号或拼音"
            />
          </div>
          <p className="fine slab-note">
            AramHex 终局持有反查 · 胜率增加 = 持有胜率 − 该英雄整体胜率（百分点）。点击英雄进入选卡与出装页。
          </p>
          <Grid
            data={list}
            columns={columns}
            initial="games"
            label="适配英雄"
            classes="reverse"
            renderMobileDetail={(h) => (
              <div className="mobile-hero-detail">
                <div className="mobile-detail-grid">
                  <div>
                    <small>英雄胜率</small>
                    <span>{percent(db.hero.get(h.id).winRate)}</span>
                  </div>
                  <div>
                    <small>持有胜率</small>
                    <span>{percent(h.winRate)}</span>
                  </div>
                  <div>
                    <small>胜率增加</small>
                    <span>
                      <Delta value={h.delta} />
                    </span>
                  </div>
                  <div>
                    <small>场次</small>
                    <span>{number(h.games)}</span>
                  </div>
                </div>
              </div>
            )}
            empty={
              record ? (
                <>
                  当前筛选没有匹配的英雄。{' '}
                  <button type="button" className="link" onClick={() => setQuery('')}>
                    清空搜索
                  </button>
                </>
              ) : (
                '此卡暂无 AramHex 终局持有记录。请到英雄页查阅分轮统计。'
              )
            }
          />
        </div>
      </section>
    )
  }

  const list = db.catalog.augments
    .filter((a) => (rarity === 'all' || a.rarity === rarity) && matches(a, query))
    .map((a) => ({ ...a, games: index[a.id]?.games, delta: index[a.id]?.delta }))
  const filtered = query !== '' || rarity !== 'all'

  return (
    <section className="library-page">
      <div className="row between wrap ladder-head">
        <div className="ladder-title-block">
          <div className="row ladder-kicker">
            <span className="kicker-tag">海克斯</span>
            <span>AramHex 终局持有全英雄加权统计</span>
          </div>
          <h1>海克斯图鉴</h1>
        </div>
        <div className="ladder-count-big">
          <strong>{list.length}</strong>
          <small>张海克斯</small>
        </div>
      </div>

      <hr className="ink-rule" />

      <div className="white-slab library-slab">
        <div className="row between wrap library-bar">
          <div className="row wrap library-controls">
            <Rarities value={rarity} change={setRarity} />
            <Search
              shortcut
              classes="underline-search"
              value={query}
              change={setQuery}
              placeholder="搜索海克斯名称或拼音"
              enter={() => {
                if (list.length) location.hash = '#/augments/' + list[0].id
              }}
            />
            {filtered && (
              <button
                type="button"
                className="link reset-inline"
                onClick={() => {
                  setQuery('')
                  setRarity('all')
                }}
              >
                <ArrowCounterClockwise size={13} /> 清除筛选
              </button>
            )}
          </div>
          <div className="row library-meta">
            <Tooltip title="悬停或聚焦海克斯查看完整效果，点击名称反查适配英雄。差值按英雄终局持有样本加权（百分点）。">
              <span className="info-hint">
                <Info size={14} /> 口径说明
              </span>
            </Tooltip>
            <span className="match-count">{list.length} 张</span>
          </div>
        </div>

        <Grid
          data={list}
          columns={[
            column('aug', '海克斯', (a) => <AugLabel aug={a} />, false),
            column(
              'rarity',
              '品质',
              (a) => <span className={'rarity-badge ' + a.rarity}>{qualities[a.rarity]}</span>,
              false,
            ),
            column('delta', '胜率增加', (a) => <RateBar value={a.delta} base={0} span={12} mode="delta" />),
            column('games', '场次', (a) => <span className="num-cell">{number(a.games)}</span>),
            column(
              'more',
              '',
              (a) => (
                <a href={'#/augments/' + a.id} className="link quick">
                  适配英雄 <CaretRight size={13} />
                </a>
              ),
              false,
            ),
          ]}
          initial="games"
          label="海克斯图鉴"
          classes="library"
          renderMobileDetail={(a) => (
            <div className="mobile-hero-detail">
              <p className="mobile-aug-desc">{a.description || '暂无技能说明'}</p>
              <div className="mobile-detail-grid">
                <div>
                  <small>品质</small>
                  <span>{qualities[a.rarity]}</span>
                </div>
                <div>
                  <small>胜率增加</small>
                  <span>
                    <Delta value={a.delta} />
                  </span>
                </div>
                <div>
                  <small>场次</small>
                  <span>{number(a.games)}</span>
                </div>
              </div>
              <a className="link mobile-go-link" href={'#/augments/' + a.id}>
                查看适配英雄 <CaretRight size={13} />
              </a>
            </div>
          )}
          empty={
            <>
              未找到匹配的海克斯。{' '}
              <button
                type="button"
                className="link"
                onClick={() => {
                  setQuery('')
                  setRarity('all')
                }}
              >
                清除筛选
              </button>
            </>
          }
        />
      </div>
    </section>
  )
}
