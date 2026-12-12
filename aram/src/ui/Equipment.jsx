import { useState } from 'react'
import { Plus, PencilSimple, ArrowRight, Check, CaretDown, Sparkle } from '@phosphor-icons/react'
import { Art, Select, Options, Modal } from './common'
import { number, percent, scenarios } from '../model'

function Sample({ data }) {
  return Number.isFinite(data.games) && Number.isFinite(data.winRate) ? (
    <span>
      {percent(data.winRate)} · {number(data.games)} 场
    </span>
  ) : (
    <span>没有对应样本</span>
  )
}

export function Equipment({
  db,
  game,
  patch,
  rec,
  changedIds = new Set(),
  replacedIds = [],
  buildChanged = false,
  pick,
  jump,
}) {
  const [detail, setDetail] = useState(null)
  const { builds, starters, boots, items } = rec
  const { ownedIds, scenario } = game
  const chosenIds = game.chosenIds.filter(Boolean)
  const selected = builds.find((b) => b.ids.join(',') === game.build) || builds[0]
  const settings = Object.fromEntries(builds.map((b, i) => [b.ids.join(','), '方案 ' + (i + 1)]))
  const current = detail && db.gear.get(detail.id)
  const owned = current && ownedIds.includes(current.id)
  const full = ownedIds.length === 6
  const meta = db.catalog.meta

  function item(id, row, large = false) {
    const info = db.gear.get(id)
    const isChanged = large && changedIds.has(id)
    const isOwned = ownedIds.includes(id)
    const bootBoosted =
      !large &&
      row?.reason &&
      row.reason !== '鞋子终局持有统计' &&
      row.reason !== '守护者装备终局持有统计，无法判断购买时间'
    return (
      <button
        type="button"
        key={id}
        onClick={() => setDetail({ id, ...row })}
        className={
          'item ' +
          (large ? 'big' : '') +
          (isChanged ? ' is-changed' : '') +
          (bootBoosted ? ' is-boosted' : '')
        }
        title={info.name + ' · ' + (row?.reason || '查看装备')}
      >
        {large && isChanged && <em className="item-tag changed-tag">已调整</em>}
        {large && !isChanged && isOwned && <em className="item-tag owned-tag">已购</em>}
        <Art size={large ? 40 : 28} item={info} />
        <span className="item-name">{info.name}</span>
        {!large && isOwned && <Check size={14} className="better" />}
        {bootBoosted && !isOwned && (
          <span className="boost-dot" title={row.reason}>
            适配
          </span>
        )}
      </button>
    )
  }

  function group(title, list) {
    return (
      <div className="supply">
        <h3>{title}</h3>
        <div className="supply-items">
          {list.slice(0, 2).map((e) => item(e.id, e))}
          {!list.length && <small>暂无建议</small>}
        </div>
        {list.length > 2 && (
          <details>
            <summary>
              更多 ({list.length - 2}) <CaretDown size={12} />
            </summary>
            <div className="supply-items">{list.slice(2).map((e) => item(e.id, e))}</div>
          </details>
        )}
      </div>
    )
  }

  const isReactiveReason = (reason = '') => reason && !reason.startsWith('该英雄成装持有率')

  return (
    <section className="panel gear" id="equipment">
      <div className="row between wrap gear-head">
        <h2>出装参考</h2>
        <Select
          label="敌方类型"
          options={scenarios}
          value={scenario}
          change={(scenario) => patch({ scenario, build: '' })}
        />
      </div>

      <div className="row between wrap gear-provenance">
        <span className="scope-tag">AramHex 装备 · V{meta.itemPatch}</span>
        <small>
          {meta.itemPatch !== meta.patch ? '沿用旧版 · ' : ''}点装备查价格与标记已购
        </small>
      </div>

      <section className="core">
        <div className="row between wrap core-head">
          <h3>核心三件</h3>
          {selected && (
            <Options
              label="核心方案"
              value={selected.ids.join(',')}
              options={settings}
              change={(build) => patch({ build })}
            />
          )}
        </div>
        {selected ? (
          <>
            <div className="trio">
              {selected.ids.map((id, i) => (
                <div key={id} className="trio-step">
                  {item(id, { reason: selected.reason }, true)}
                  {i < 2 && <ArrowRight size={13} className="trio-arrow" />}
                </div>
              ))}
            </div>
            <div className={'build-explain' + (buildChanged ? ' adjusted' : '')}>
              <p className="reason">
                {buildChanged && <Sparkle size={14} weight="fill" className="explain-icon" />}
                <span>{selected.reason}</span>
              </p>
              {replacedIds.length > 0 && changedIds.size > 0 && (
                <small className="diff-line">
                  原默认装备已替换为上方高亮项（原：
                  {replacedIds.map((id) => db.gear.get(id)?.name).filter(Boolean).join('、')}）
                </small>
              )}
              <div className="row wrap sample-line">
                <span className={'sample-badge ' + (selected.games != null ? 'real' : 'inferred')}>
                  {selected.games != null ? '实测三件套' : '规则推算'}
                </span>
                <small>
                  <Sample data={selected} />
                  {selected.games != null && chosenIds.length > 0 ? '（未按已选海克斯细分）' : ''}
                </small>
              </div>
            </div>
          </>
        ) : (
          <p className="fine">没有适用三件套，请参考下方单件或调整已购。</p>
        )}
      </section>

      <div className="row between inventory">
        <div className="row wrap owned-list">
          {ownedIds.length ? (
            <>
              <small className="owned-label">已购 {ownedIds.length}/6</small>
              {ownedIds.map((id) => (
                <button
                  type="button"
                  className="icon owned-btn"
                  key={id}
                  title={db.gear.get(id).name}
                  aria-label={'已购' + db.gear.get(id).name}
                  onClick={() => setDetail({ id })}
                >
                  <Art size={28} item={db.gear.get(id)} />
                </button>
              ))}
            </>
          ) : (
            <span>已购 · 0 / 6</span>
          )}
        </div>
        <button type="button" className="link" onClick={() => pick('gear')}>
          <PencilSimple size={13} /> 编辑已购
        </button>
      </div>

      <div className="supply-grid">
        {group('出门装', starters)}
        {group('鞋子', boots)}
      </div>

      <section className="alternates">
        <div className="row between wrap alt-head">
          <h3>后续备选</h3>
          {chosenIds.length > 0 && (
            <small className="alt-context">
              已纳入 {chosenIds.map((id) => db.aug.get(id).name).join('、')}
            </small>
          )}
        </div>
        <div className="alt-grid">
          {items.slice(0, 6).map((row) => {
            const reactive = isReactiveReason(row.reason)
            return (
              <button
                type="button"
                className={'row gear-row' + (reactive ? ' reactive' : '')}
                key={row.id}
                onClick={() => setDetail(row)}
              >
                <Art size={32} item={db.gear.get(row.id)} />
                <span>
                  <b>
                    {db.gear.get(row.id).name}
                    {reactive && <em className="reactive-dot">联动</em>}
                  </b>
                  <small>{row.reason}</small>
                </span>
              </button>
            )
          })}
        </div>
        {!items.length && <small>没有更多可选装备。</small>}
      </section>

      {rec.spells?.length > 0 && db.catalog.spells && (
        <details className="spell">
          <summary>
            召唤师技能参考 <CaretDown size={13} />
          </summary>
          {rec.spells.slice(0, 3).map((row) => (
            <div className="row spell-row" key={row.ids.join(',')}>
              {row.ids.map((id) => (
                <Art key={id} item={db.catalog.spells.find((s) => s.id === id)} size={22} />
              ))}
              <span>{row.names.join(' + ')}</span>
              <small>
                <Sample data={row} />
              </small>
            </div>
          ))}
        </details>
      )}

      <button type="button" className="preview" onClick={() => jump('ranking')}>
        返回海克斯排名
      </button>

      {current && (
        <Modal title={current.name} close={() => setDetail(null)}>
          <div className="row gear-modal-body">
            <Art item={current} size={52} />
            <div>
              <span className="meta-item">{number(current.cost)} 金币</span>
              <p className="aug-modal-desc">{current.description}</p>
            </div>
          </div>
          {detail.reason && <p className="reason">{detail.reason}</p>}
          {detail.games != null && (
            <small>
              AramHex 持有胜率 · <Sample data={detail} />
            </small>
          )}
          <div className="row between modal-foot-row">
            <button type="button" className="btn" onClick={() => setDetail(null)}>
              关闭
            </button>
            <button
              type="button"
              className="btn primary"
              disabled={!owned && full}
              onClick={() => {
                patch({
                  ownedIds: owned ? ownedIds.filter((id) => id !== current.id) : [...ownedIds, current.id],
                  build: '',
                })
                setDetail(null)
              }}
            >
              {owned ? (
                '移除已购'
              ) : full ? (
                '已购栏已满'
              ) : (
                <>
                  <Plus size={14} /> 标记已购
                </>
              )}
            </button>
          </div>
        </Modal>
      )}
    </section>
  )
}
