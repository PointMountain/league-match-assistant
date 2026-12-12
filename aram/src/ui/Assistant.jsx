import {
  MonitorPlay,
  StopCircle,
  SlidersHorizontal,
  ArrowClockwise,
  Check,
  X,
  WarningCircle,
} from '@phosphor-icons/react'
import { Art, Modal, Notice, Options } from './common'
import { PRESETS, DEFAULT_CALIBRATION } from '../assistant/regions'
import { displayMediaSupported } from '../assistant/capture'

function ReviewCard({ review, db, onAccept, onIgnore }) {
  if (review.kind === 'hero-conflict' || review.kind === 'hero-uncertain') {
    const hero = db.hero.get(review.heroId)
    if (!hero) return null
    return (
      <div className="assist-review-item">
        <div className="row wrap assist-review-info">
          <Art item={hero} size={26} />
          <span>
            {review.kind === 'hero-conflict'
              ? '识别到本人英雄为「' + hero.name + '」，与当前查看的英雄不同'
              : '可能为「' + hero.name + '」（置信度偏低，请核对）'}
          </span>
        </div>
        <div className="row assist-review-ops">
          <button type="button" className="btn primary" onClick={() => onAccept(review)}>
            <Check size={13} /> 切换至{hero.name}
          </button>
          <button type="button" className="btn" onClick={() => onIgnore(review.sig)}>
            忽略
          </button>
        </div>
      </div>
    )
  }

  if (review.kind === 'chosen-conflict') {
    const detected = db.aug.get(review.detectedId)
    const current = db.aug.get(review.currentId)
    if (!detected) return null
    return (
      <div className="assist-review-item">
        <div className="row wrap assist-review-info">
          <Art item={detected} size={26} />
          <span>
            第 {review.slot} 格识别到「{detected.name}」，与已选「{current?.name || '空位'}
            」不一致（未覆盖手动选择）
          </span>
        </div>
        <div className="row assist-review-ops">
          <button type="button" className="btn primary" onClick={() => onAccept(review)}>
            <Check size={13} /> 替换为{detected.name}
          </button>
          <button type="button" className="btn" onClick={() => onIgnore(review.sig)}>
            保留原选
          </button>
        </div>
      </div>
    )
  }

  if (review.kind === 'chosen-ambiguous') {
    const options = (review.candidates || []).map((id) => db.aug.get(id)).filter(Boolean)
    if (!options.length) return null
    return (
      <div className="assist-review-item">
        <div className="row wrap assist-review-info">
          <WarningCircle size={16} />
          <span>第 {review.slot} 格图案相似或共用，请手动确认</span>
        </div>
        <div className="row wrap assist-review-ops">
          {options.map((aug) => (
            <button
              type="button"
              key={aug.id}
              className="btn"
              onClick={() => onAccept({ ...review, chosenId: aug.id })}
            >
              <Art item={aug} size={18} /> {aug.name}
            </button>
          ))}
          <button type="button" className="btn" onClick={() => onIgnore(review.sig)}>
            忽略
          </button>
        </div>
      </div>
    )
  }

  if (review.kind === 'items-conflict') {
    const items = (review.detectedIds || []).map((id) => db.gear.get(id)).filter(Boolean)
    if (!items.length) return null
    return (
      <div className="assist-review-item">
        <div className="row wrap assist-review-info">
          <span>识别到已购装备（未覆盖手动编辑）：</span>
          {items.map((item) => (
            <span key={item.id} className="row assist-mini-chip">
              <Art item={item} size={20} />
              {item.name}
            </span>
          ))}
        </div>
        <div className="row assist-review-ops">
          <button type="button" className="btn primary" onClick={() => onAccept(review)}>
            <Check size={13} /> 采纳识别装备
          </button>
          <button type="button" className="btn" onClick={() => onIgnore(review.sig)}>
            保留手动装备
          </button>
        </div>
      </div>
    )
  }

  if (review.kind === 'candidates-partial' || review.kind === 'candidates-conflict') {
    const cards = (review.slotIds || []).map((id, i) => ({ slot: i + 1, aug: id ? db.aug.get(id) : null }))
    return (
      <div className="assist-review-item">
        <div className="row wrap assist-review-info">
          <span>
            {review.kind === 'candidates-partial'
              ? '识别到部分候选（请补齐漏识位，绝不记作已选）：'
              : '识别到新候选（当前已有手动候选）：'}
          </span>
          {cards.map((c) => (
            <span key={c.slot} className="assist-mini-chip">
              {c.slot}. {c.aug ? c.aug.name : '待补选'}
            </span>
          ))}
        </div>
        <div className="row assist-review-ops">
          <button type="button" className="btn primary" onClick={() => onAccept(review)}>
            <Check size={13} /> 载入候选对比
          </button>
          <button type="button" className="btn" onClick={() => onIgnore(review.sig)}>
            忽略
          </button>
        </div>
      </div>
    )
  }

  return null
}

export function AssistantBar({
  game,
  currentHero,
  state,
  observation,
  reviews,
  db,
  openPanel,
  stop,
  onAcceptReview,
  onIgnoreReview,
}) {
  const active = state.status !== 'idle'
  if (!active && !reviews.length) return null

  const hero = observation?.hero?.status === 'matched' ? db.hero.get(observation.hero.id) : null
  const itemCount = observation?.items?.filter((r) => r.status === 'matched').length ?? 0
  const chosenCount = observation?.chosen?.filter((r) => r.status === 'matched' || r.status === 'confirmed').length ?? 0
  const candCount = observation?.candidates?.candidateIds?.length ?? 0

  return (
    <div className="shell assist-banner-wrap" role="region" aria-label="对局助手运行状态">
      {active && (
        <div className="row between wrap assist-live-bar">
          <div className="row wrap assist-live-info">
            <span className={'assist-dot is-' + state.status} aria-hidden="true" />
            <strong>
              {state.status === 'requesting'
                ? '等待选择游戏窗口…'
                : state.status === 'loading'
                  ? '正在初始化本机图标索引…'
                  : '对局助手识别中（纯本地 · 0 上传）'}
            </strong>
            {state.status === 'running' && (
              <span className="assist-live-meta">
                画面识别 ·{' '}
                {observation?.resolution
                  ? observation.resolution.width + '×' + observation.resolution.height + ' · '
                  : ''}
                {hero
                  ? '本人：' +
                    hero.name +
                    ' · 已选 ' +
                    chosenCount +
                    ' · 装备 ' +
                    itemCount +
                    (candCount ? ' · 候选 ' + candCount : '')
                  : '等待清晰的游戏对局画面'}
              </span>
            )}
            {game && state.status === 'running' && (
              <span className="assist-applied-meta" role="status">
                已应用 · {currentHero.name} · 已选 {game.chosenIds.filter(Boolean).length} · 已购 {game.ownedIds.length}/6 · 候选 {game.candidateIds.length}
              </span>
            )}
          </div>
          <div className="row assist-live-actions">
            <button type="button" className="btn" onClick={openPanel}>
              <SlidersHorizontal size={13} /> 识别设置
            </button>
            <button type="button" className="btn assist-stop-btn" onClick={() => stop('manual')}>
              <StopCircle size={14} weight="fill" /> 停止共享
            </button>
          </div>
        </div>
      )}
      {reviews.length > 0 && (
        <div className="assist-review-list">
          {reviews.map((review) => (
            <ReviewCard
              key={review.sig}
              review={review}
              db={db}
              onAccept={onAcceptReview}
              onIgnore={onIgnoreReview}
            />
          ))}
        </div>
      )}
    </div>
  )
}

export function AssistantModal({
  db,
  state,
  error,
  observation,
  reviews,
  calibration,
  setCalibration,
  setPreviewCanvas,
  start,
  stop,
  scanNow,
  onAcceptReview,
  onIgnoreReview,
  close,
}) {
  const active = state.status !== 'idle'
  const supported = displayMediaSupported()

  const presetKey =
    Object.entries(PRESETS).find(
      ([, p]) =>
        Math.abs(p.scale - calibration.scale) < 0.01 &&
        Math.abs(p.offsetX - calibration.offsetX) < 0.005 &&
        Math.abs(p.offsetY - calibration.offsetY) < 0.005,
    )?.[0] || ''

  const matchedHero = observation?.hero?.status === 'matched' ? db.hero.get(observation.hero.id) : null
  const matchedItems = (observation?.items || [])
    .filter((r) => r.status === 'matched' && r.id)
    .map((r) => db.gear.get(r.id))
    .filter(Boolean)
  const matchedChosen = (observation?.chosen || []).map((r, i) => ({
    slot: i + 1,
    status: r.status,
    aug: r.id && ['matched', 'confirmed'].includes(r.status) ? db.aug.get(r.id) : null,
  }))
  const detectedCands = (observation?.candidates?.slotIds || []).map((id, i) => ({
    slot: i + 1,
    aug: id ? db.aug.get(id) : null,
  }))

  return (
    <Modal title="对局助手 · 浏览器窗口识别（免安装）" wide close={close}>
      <p className="sync-lead">
        <strong>无需安装客户端或启动 Node，纯网页本地运行。</strong>
        默认关闭。点击「选择游戏窗口开始」后，请只共享《英雄联盟》游戏窗口。授权后网页能看到该窗口的完整画面（含聊天），不接收音频。
        <strong>画面只在本机内存中分析，不录像、不保存画面、不上传。</strong>
        识别出的选择会写入本浏览器对局存档。
      </p>

      <div className="sync-facts">
        <div>
          <b>识别内容</b>
          <span>
            仅读取底部本人 HUD 的<b>英雄头像</b>、<b>已选海克斯（1–4 格）</b>、<b>已购装备（6 格）</b>
            ，以及中上部
            <b>三/四选一候选弹窗</b>。仅按这些区域判断本人，候选不计入已选。请核对预览框，避免遮挡或错位。
          </span>
        </div>
        <div>
          <b>保护手动</b>
          <span>
            高可信连续稳定后才更新推荐，所有更新可一键撤销；冲突、共用图标或漏识绝不覆盖手动选择，全部交给下方核对或忽略。
          </span>
        </div>
        <div>
          <b>随时停止</b>
          <span>
            可随时点击顶部或本弹窗内的「停止共享」，或点击浏览器自带停止条；切页或关闭游戏窗口也会停止。收起设置或按 Esc 仍会继续识别。
          </span>
        </div>
      </div>

      {error && <Notice>{error}</Notice>}

      {!supported && !active && (
        <Notice>
          当前浏览器或非安全上下文不支持窗口共享（需现代桌面浏览器在 HTTPS 或 localhost
          下使用）。你仍可全程手动选卡，或在候选框内导入/粘贴截图本地识别。
        </Notice>
      )}

      {active && (
        <div className="assist-active-panel">
          <div className="row between wrap assist-active-head">
            <div className="row">
              <span className={'assist-dot is-' + state.status} aria-hidden="true" />
              <strong>{state.message || '识别运行中'}</strong>
            </div>
            {state.status === 'running' && (
              <button type="button" className="link" onClick={scanNow}>
                <ArrowClockwise size={13} /> 立即复扫
              </button>
            )}
          </div>

          <div className="assist-preview-grid">
            <div className="assist-preview-box">
              <canvas ref={setPreviewCanvas} className="assist-preview-canvas" aria-label="本地识别区域实时预览" />
              <small>绿=本人英雄 · 棕=已选1-4 · 蓝=装备1-6 · 红=候选OCR（仅本机预览，不保存）</small>
            </div>
            <div className="assist-calibration">
              <small>需先识别本人英雄才能归属装备、已选和候选，关闭本人英雄识别会暂停自动更新。</small>
              <div className="assist-cal-row">
                <span>HUD 预设</span>
                <Options
                  label="HUD 缩放预设"
                  value={presetKey}
                  options={Object.fromEntries(Object.entries(PRESETS).map(([k, v]) => [k, v.label]))}
                  change={(k) => setCalibration({ ...calibration, ...PRESETS[k] })}
                />
              </div>
              <label className="assist-slider">
                <span>HUD 缩放 ({Math.round(calibration.scale * 100)}%)</span>
                <input
                  type="range"
                  min="0.55"
                  max="1.25"
                  step="0.02"
                  value={calibration.scale}
                  onChange={(e) => setCalibration({ ...calibration, scale: Number(e.target.value) })}
                />
              </label>
              <label className="assist-slider">
                <span>水平微调 ({Math.round(calibration.offsetX * 100)}%)</span>
                <input
                  type="range"
                  min="-0.12"
                  max="0.12"
                  step="0.005"
                  value={calibration.offsetX}
                  onChange={(e) => setCalibration({ ...calibration, offsetX: Number(e.target.value) })}
                />
              </label>
              <label className="assist-slider">
                <span>垂直微调 ({Math.round(calibration.offsetY * 100)}%)</span>
                <input
                  type="range"
                  min="-0.12"
                  max="0.12"
                  step="0.005"
                  value={calibration.offsetY}
                  onChange={(e) => setCalibration({ ...calibration, offsetY: Number(e.target.value) })}
                />
              </label>
              <div className="row wrap assist-toggles">
                {[
                  ['enableHero', '本人英雄'],
                  ['enableChosen', '已选海克斯'],
                  ['enableItems', '已购装备'],
                  ['enableCandidates', '候选OCR'],
                ].map(([key, label]) => (
                  <label key={key} className="assist-check">
                    <input
                      type="checkbox"
                      checked={Boolean(calibration[key])}
                      onChange={(e) => setCalibration({ ...calibration, [key]: e.target.checked })}
                    />
                    <span>{label}</span>
                  </label>
                ))}
                <button
                  type="button"
                  className="link"
                  onClick={() => setCalibration({ ...DEFAULT_CALIBRATION })}
                >
                  重置区域
                </button>
              </div>
            </div>
          </div>

          {observation && (
            <div className="assist-detected-summary">
              <div>
                <small>本人英雄</small>
                <span>{matchedHero ? matchedHero.name : '未识别（可手动切换）'}</span>
              </div>
              <div>
                <small>已选海克斯（底部HUD）</small>
                <span>
                  {matchedChosen.some((c) => c.aug || c.status === 'ambiguous')
                    ? matchedChosen
                        .map((c) =>
                          c.aug
                            ? c.slot + ':' + c.aug.name
                            : c.status === 'ambiguous'
                              ? c.slot + ':待确认'
                              : null,
                        )
                        .filter(Boolean)
                        .join(' / ')
                    : '暂无'}
                </span>
              </div>
              <div>
                <small>已购装备（6格）</small>
                <span>{matchedItems.length ? matchedItems.map((i) => i.name).join('、') : '暂无'}</span>
              </div>
              <div>
                <small>候选弹窗（不记作已选）</small>
                <span>
                  {detectedCands.length
                    ? detectedCands.map((c) => c.slot + ':' + (c.aug ? c.aug.name : '未确认')).join(' / ')
                    : '当前无候选画面'}
                </span>
              </div>
            </div>
          )}
        </div>
      )}

      {reviews.length > 0 && (
        <div className="assist-review-list">
          {reviews.map((review) => (
            <ReviewCard
              key={review.sig}
              review={review}
              db={db}
              onAccept={onAcceptReview}
              onIgnore={onIgnoreReview}
            />
          ))}
        </div>
      )}

      <div className="row wrap between modal-foot-row">
        <button type="button" className="btn" onClick={close}>
          {active ? '最小化（保持识别）' : '暂不开启，继续手动'}
        </button>
        <div className="row">
          {active ? (
            <button type="button" className="btn assist-stop-btn" onClick={() => stop('manual')}>
              <StopCircle size={14} weight="fill" /> 停止共享
            </button>
          ) : (
            <button
              type="button"
              className="btn primary"
              disabled={!supported}
              onClick={() => start(calibration)}
            >
              <MonitorPlay size={14} /> 选择游戏窗口开始
            </button>
          )}
        </div>
      </div>
    </Modal>
  )
}
