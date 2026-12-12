import { useEffect, useState } from 'react'
import { X, Check, ImageSquare, Plus } from '@phosphor-icons/react'
import { Art, Search, Modal, Rarities, Options, Notice } from './common'
import { matches, candidateSlots, qualities } from '../model'
import { recognize } from '../assistant/screenshot'

export default function Picker({ db, game, mode, close, apply }) {
  const gear = mode === 'gear'
  const replace = Number.isInteger(mode)
  const [query, setQuery] = useState('')
  const [rarity, setRarity] = useState('all')
  const cards = !gear && !replace
  const [target, setTarget] = useState(null)
  const [ids, setIds] = useState(() =>
    gear
      ? game.ownedIds
      : replace
        ? [game.chosenIds[mode]].filter(Boolean)
        : candidateSlots(game, db, game.chosenIds, game.size),
  )
  const [file, setFile] = useState(null)
  const [status, setStatus] = useState('')
  const [reading, setReading] = useState(false)
  const source = gear ? db.gear : db.aug
  const max = gear ? 6 : replace ? 1 : ids.length
  const count = ids.filter(Boolean).length
  const full = count >= max
  const activeSlot = target ?? ids.indexOf(null)

  function choose(id) {
    if (reading) return
    if (cards) {
      const existing = ids.indexOf(id)
      const pos = existing < 0 ? activeSlot : existing
      if (pos < 0) return
      setIds(ids.map((item, i) => (i === pos ? (existing < 0 ? id : null) : item)))
      setTarget(existing < 0 ? null : pos)
      setQuery('')
    } else if (replace) setIds([id])
    else if (ids.includes(id)) setIds(ids.filter((i) => i !== id))
    else if (!full) {
      setIds([...ids, id])
      setQuery('')
    }
  }

  useEffect(() => {
    if (!file) return
    let active = true
    setReading(true)
    setStatus('正在本机识别，请稍候…')
    recognize(file, db.catalog)
      .then((result) => {
        if (!active) return
        const found = candidateSlots(result, db, game.chosenIds, game.size)
        setIds(found)
        setTarget(null)
        setQuery('')
        setRarity('all')
        setStatus(result.message + ' 确认后才会替换候选。')
      })
      .catch(() => {
        if (active) setStatus('图片读取失败，请重新导入或手动选择。')
      })
      .finally(() => {
        if (active) setReading(false)
      })
    return () => {
      active = false
    }
  }, [file, db, game.chosenIds, game.size])

  useEffect(() => {
    if (gear || replace) return
    const paste = (e) => {
      const image = e.clipboardData?.files?.[0]
      if (image?.type.startsWith('image/')) {
        e.preventDefault()
        setFile(image)
      }
    }
    document.addEventListener('paste', paste)
    return () => document.removeEventListener('paste', paste)
  }, [gear, replace])

  const results = [...source.values()]
    .filter(
      (item) =>
        (gear || !game.chosenIds.includes(item.id) || item.id === game.chosenIds[mode]) &&
        (rarity === 'all' || item.rarity === rarity) &&
        matches(item, query),
    )
    .sort((a, b) => a.name.localeCompare(b.name, 'zh-CN'))

  return (
    <Modal
      wide
      title={
        gear
          ? '编辑已购装备'
          : replace
            ? (game.chosenIds[mode] ? '替换' : '填入') + '第 ' + (mode + 1) + ' 格海克斯'
            : '选择本轮候选'
      }
      close={close}
    >
      {!gear && !replace && (
        <div className="row between wrap picker-top">
          <Options
            options={{ 3: '三选一', 4: '四选一' }}
            label="候选数量"
            value={max}
            change={(n) => {
              if (reading) return
              setIds(Array.from({ length: +n }, (_, i) => ids[i] ?? null))
              setTarget(null)
            }}
          />
          <label className="btn upload">
            <ImageSquare size={15} /> 导入截图
            <input
              aria-label="导入截图"
              type="file"
              accept="image/png,image/jpeg,image/webp,image/bmp"
              onChange={(e) => {
                if (e.target.files[0]) setFile(e.target.files[0])
                e.target.value = ''
              }}
            />
          </label>
        </div>
      )}
      {!gear && !replace && !status && (
        <small className="picker-hint">
          支持直接按 Ctrl/Cmd + V 粘贴选卡截图（纯本机 OCR 识别，不上传）。点击下方空位可指定补选位置。
        </small>
      )}
      {status && (
        <Notice>{!reading && full ? '候选已填满，请核对卡位。确认后才会替换候选。' : status}</Notice>
      )}
      {cards ? (
        <div
          className="candidate-slots"
          style={{ '--cols': max }}
          role="group"
          aria-label="从左到右的候选位置"
        >
          {ids.map((id, i) => {
            const card = source.get(id)
            return (
              <button
                type="button"
                key={i}
                disabled={reading}
                className={'draft-slot ' + (card ? 'has-card ' + card.rarity : 'need-card')}
                aria-label={'第' + (i + 1) + '张' + (card ? '，移除' + card.name : '，待补选')}
                aria-pressed={i === activeSlot}
                onClick={() => {
                  if (id) choose(id)
                  else setTarget(i)
                }}
              >
                <small>
                  第 {i + 1} 张 {card && <X size={12} />}
                </small>
                {card ? <Art size={32} item={card} /> : <Plus size={18} />}
                <span>{card?.name || '待补选'}</span>
              </button>
            )
          })}
        </div>
      ) : (
        <div className="row wrap tags">
          {ids.map((id) => (
            <button
              type="button"
              key={id}
              disabled={reading || replace}
              className="tag"
              onClick={() => choose(id)}
            >
              <Art size={24} item={source.get(id)} />
              {source.get(id).name}
              {!replace && <X size={13} />}
            </button>
          ))}
          {!full && (
            <small>
              还可添加 {max - ids.length} {gear ? '件' : '张'}
            </small>
          )}
        </div>
      )}
      <div className="row between wrap picker-search">
        <Search
          focus
          classes="underline-search"
          value={query}
          change={setQuery}
          placeholder={gear ? '搜索装备名或拼音' : '搜索海克斯名称或拼音'}
          enter={() => {
            if (results.length) choose(results[0].id)
          }}
        />
        {!gear && <Rarities value={rarity} change={setRarity} />}
      </div>
      <div className="results" key={query + rarity}>
        {results.map((item) => {
          const selected = ids.includes(item.id)
          return (
            <button
              type="button"
              key={item.id}
              className={'row choice ' + (item.rarity || '')}
              disabled={reading || (!replace && full && !selected)}
              aria-pressed={selected}
              aria-label={item.name}
              onClick={() => choose(item.id)}
              title={item.description}
            >
              <Art item={item} size={32} />
              <span>
                <b>{item.name}</b>
                <small>{gear ? item.cost + ' 金币' : qualities[item.rarity]}</small>
              </span>
              {selected ? <Check size={14} /> : <Plus size={14} />}
            </button>
          )
        })}
        {!results.length && <p className="empty">未找到可选项，请更换关键词或品质。</p>}
      </div>
      <div className="row between picker-foot">
        <button type="button" className="btn" onClick={close}>
          取消
        </button>
        <button
          type="button"
          className="btn primary"
          disabled={reading || (!gear && !full)}
          onClick={() => {
            if (gear) apply({ ownedIds: ids, build: '' })
            else if (replace) apply({ id: ids[0] })
            else apply({ size: max, candidateIds: ids })
          }}
        >
          {gear ? '确认已购' : replace ? (game.chosenIds[mode] ? '确认替换' : '确认选卡') : '确认候选'}{' '}
          <span className="btn-count">
            {count}/{max}
          </span>
        </button>
      </div>
    </Modal>
  )
}
