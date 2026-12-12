import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react'
import {
  CaretDown,
  CaretUp,
  MagnifyingGlass,
  X,
  Star,
  Sparkle,
  WarningCircle,
  CaretRight,
  ArrowUp,
  ArrowDown,
} from '@phosphor-icons/react'
import { Modal as AntModal, Select as AntSelect, Tooltip } from 'antd'
import { useReactTable, flexRender, getCoreRowModel, getSortedRowModel } from '@tanstack/react-table'
import { diff, percent, qualities } from '../model'

export function Art({ item, size = 32 }) {
  const [failed, setFailed] = useState(null)
  if (!item) return null
  const kind = item.rarity || (item.alias ? 'portrait' : 'equipment')
  return (
    <span
      style={{ '--size': size + 'px' }}
      className={'art ' + kind}
      data-rarity={item.rarity || undefined}
    >
      <span className="art-inner">
        {item.icon && failed !== item.icon ? (
          <img
            loading="lazy"
            width={size}
            height={size}
            src={item.icon}
            alt=""
            onError={() => setFailed(item.icon)}
          />
        ) : (
          <span className="art-fallback" title="暂无图标">
            {item.name.slice(0, 1)}
          </span>
        )}
      </span>
    </span>
  )
}

export function TierBadge({ value, title }) {
  if (!value || value === '–') return <span className="tier-empty">–</span>
  const cls = 'tier-badge tier-' + value.toLowerCase()
  const el = <span className={cls}>{value}</span>
  return title ? <Tooltip title={title}>{el}</Tooltip> : el
}

export function RateBar({ value, base = 50, span = 10, mode = 'winRate' }) {
  if (!Number.isFinite(value)) {
    return <span className="rate-empty">–</span>
  }
  const delta = value - base
  const pct = Math.min(100, (Math.abs(delta) / span) * 100)
  const dir = delta > 0.005 ? 'pos' : delta < -0.005 ? 'neg' : 'zero'
  const text = mode === 'delta' ? diff(value) : percent(value)
  const numCls =
    mode === 'delta'
      ? dir === 'pos'
        ? 'rate-num better'
        : dir === 'neg'
          ? 'rate-num worse'
          : 'rate-num neutral-num'
      : 'rate-num'
  return (
    <span className={'rate-bar mode-' + mode + ' is-' + dir}>
      <span className="rate-track" aria-hidden="true">
        <span className="rate-half left">
          {dir === 'neg' && <i style={{ width: pct.toFixed(1) + '%' }} />}
        </span>
        <span className="rate-axis" />
        <span className="rate-half right">
          {dir === 'pos' && <i style={{ width: pct.toFixed(1) + '%' }} />}
        </span>
      </span>
      <span className={numCls}>{text}</span>
    </span>
  )
}

export function Search({
  value,
  change,
  placeholder,
  enter,
  focus = false,
  shortcut = false,
  classes = '',
}) {
  const inputRef = useRef(null)
  useEffect(() => {
    if (!shortcut) return
    const onKey = (e) => {
      if (e.key !== '/' || e.metaKey || e.ctrlKey || e.altKey) return
      const tag = document.activeElement?.tagName
      if (
        tag === 'INPUT' ||
        tag === 'TEXTAREA' ||
        tag === 'SELECT' ||
        document.querySelector('.ant-modal-wrap:not([style*="display: none"])')
      )
        return
      e.preventDefault()
      inputRef.current?.focus()
      inputRef.current?.select()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [shortcut])
  return (
    <label className={'search ' + classes}>
      <MagnifyingGlass size={16} className="search-icon" />
      <input
        ref={inputRef}
        type="text"
        autoFocus={focus}
        value={value}
        autoComplete="off"
        spellCheck="false"
        placeholder={placeholder}
        aria-label={placeholder}
        onChange={(e) => change(e.target.value)}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing) return
          if (e.key === 'Enter') enter?.()
          if (e.key === 'Escape' && value) {
            e.preventDefault()
            change('')
          }
        }}
      />
      {value ? (
        <button type="button" className="icon search-clear" aria-label="清空搜索" onClick={() => change('')}>
          <X size={14} />
        </button>
      ) : (
        shortcut && (
          <kbd className="kbd-hint" aria-hidden="true">
            /
          </kbd>
        )
      )}
    </label>
  )
}

export function Options({ label, value, options, change, classes = '', icons = {} }) {
  return (
    <div className={'options ' + classes} role="group" aria-label={label}>
      {Object.entries(options).map(([id, name]) => {
        const Icon = icons[id]
        return (
          <button
            type="button"
            key={id}
            className={id}
            aria-pressed={String(value) === id}
            onClick={() => change(id)}
          >
            {Icon && <Icon size={14} weight="regular" />}
            {name}
          </button>
        )
      })}
    </div>
  )
}

export function Rarities(props) {
  return <Options label="海克斯品质" options={qualities} classes="quality" {...props} />
}

export function Select({
  label,
  value,
  options,
  change,
  className = '',
  placeholder,
  disabled = false,
  optionDisabled,
}) {
  const list = Array.isArray(options)
    ? options
    : Object.entries(options).map(([id, name]) => ({
        value: id,
        label: name,
        disabled: optionDisabled ? optionDisabled(id) : false,
      }))
  return (
    <AntSelect
      aria-label={label}
      className={'xq-select ' + className}
      value={value === '' ? undefined : value}
      placeholder={placeholder}
      disabled={disabled}
      options={list}
      popupMatchSelectWidth={false}
      onChange={(next) => change(next)}
      getPopupContainer={() => document.body}
      suffixIcon={<CaretDown size={12} />}
    />
  )
}

export function Delta({ value }) {
  return <span className={value > 0 ? 'better' : value < 0 ? 'worse' : 'neutral-num'}>{diff(value)}</span>
}

export function Favorite({ active, toggle, name }) {
  return (
    <button
      type="button"
      className="icon fav"
      aria-pressed={active}
      aria-label={(active ? '取消收藏' : '收藏') + name}
      onClick={(e) => {
        e.stopPropagation()
        toggle()
      }}
    >
      <Star size={15} weight={active ? 'fill' : 'regular'} />
    </button>
  )
}

export function Modal({ title, close, children, wide = false }) {
  return (
    <AntModal
      open
      centered
      footer={null}
      destroyOnHidden
      title={title}
      width={wide ? 760 : 480}
      className={'xq-modal' + (wide ? ' wide' : '')}
      closable={{ 'aria-label': '关闭', closeIcon: <X size={18} /> }}
      onCancel={close}
      maskClosable
      keyboard
    >
      <div className="modal-body">{children}</div>
    </AntModal>
  )
}

export function Notice({ children, action }) {
  return (
    <div className="notice" role="status">
      <WarningCircle size={16} />
      <span>{children}</span>
      {action}
    </div>
  )
}

export function Wait({ failed }) {
  return failed ? (
    <Notice
      action={
        <button type="button" className="btn" onClick={() => location.reload()}>
          重试
        </button>
      }
    >
      数据读取失败。请检查网络连接，刷新页面重试。
    </Notice>
  ) : (
    <div role="status" className="wait">
      <Sparkle size={18} /> 正在读取数据…
    </div>
  )
}

export function column(id, header, cell, sort = true, extra = {}) {
  return {
    id,
    header,
    accessorFn: (item) => item[id] ?? undefined,
    cell: (info) => cell(info.row.original),
    sortUndefined: 'last',
    enableSorting: sort,
    sortDescFirst: id !== 'rank',
    ...extra,
  }
}

export function Grid({
  data,
  columns,
  initial,
  desc = true,
  label,
  classes = '',
  empty = '没有匹配结果，请尝试其他关键词或筛选条件。',
  mobileToolbar = null,
  renderMobileDetail = null,
}) {
  const [sorting, setSorting] = useState([{ id: initial, desc }])
  const [limit, setLimit] = useState(classes === 'heroes' ? Infinity : 40)
  const [expandedId, setExpandedId] = useState(null)
  const metric = sorting[0]?.id
  const table = useReactTable({
    data,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    enableSortingRemoval: false,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  })
  const rows = table.getRowModel().rows.slice(0, limit)
  // Hidden columns don't participate in CSS table layout. Spanning them creates
  // extra tracks that take width away from the auto-sized name column.
  const tableRef = useRef(null)
  const [colSpan, setColSpan] = useState(1)
  useLayoutEffect(() => {
    if (expandedId == null) return
    const cells = tableRef.current.tHead.rows[0].cells
    const sync = () => setColSpan([...cells].filter((cell) => cell.getClientRects().length).length)
    sync()
    window.addEventListener('resize', sync)
    return () => window.removeEventListener('resize', sync)
  }, [expandedId, metric])

  return (
    <>
      {classes === 'heroes' && (
        <div className="mobile-sorting">
          {mobileToolbar}
          <div className="mobile-sort-group">
            <Select
              label={label + '排序指标'}
              value={metric}
              change={(id) => setSorting([{ id, desc: id !== 'rank' }])}
              options={Object.fromEntries(
                columns
                  .filter((c) => c.enableSorting)
                  .map((c) => [c.id, '按' + (c.meta?.sortLabel || c.header)]),
              )}
            />
            <button
              type="button"
              className="btn sort-dir"
              aria-label={sorting[0].desc ? '切换为升序' : '切换为降序'}
              onClick={() => setSorting([{ id: metric, desc: !sorting[0].desc }])}
            >
              {sorting[0].desc ? <ArrowDown size={13} /> : <ArrowUp size={13} />}
              {sorting[0].desc ? '降序' : '升序'}
            </button>
          </div>
        </div>
      )}
      <div className={'table-frame ' + classes + '-frame'}>
        <table ref={tableRef} aria-label={label} className={classes + ' by-' + metric}>
          <thead>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id}>
                {group.headers.map((h) => {
                  const sort = h.column.getIsSorted()
                  const tip = h.column.columnDef.meta?.tip
                  const headText = h.column.columnDef.header
                  const content = h.column.getCanSort() ? (
                    <button
                      type="button"
                      className={'th-sort' + (sort ? ' active' : '')}
                      onClick={h.column.getToggleSortingHandler()}
                    >
                      <span>{headText}</span>
                      {sort === 'asc' && <CaretUp size={11} weight="fill" className="sort-arrow" />}
                      {sort === 'desc' && <CaretDown size={11} weight="fill" className="sort-arrow" />}
                    </button>
                  ) : (
                    <span>{headText}</span>
                  )
                  return (
                    <th
                      key={h.id}
                      className={'col-' + h.id}
                      aria-sort={sort ? (sort === 'asc' ? 'ascending' : 'descending') : undefined}
                    >
                      {tip ? <Tooltip title={tip}>{content}</Tooltip> : content}
                    </th>
                  )
                })}
                {renderMobileDetail && <th className="col-expand" aria-label="展开详情" />}
              </tr>
            ))}
          </thead>
          <tbody>
            {rows.map((row) => {
              const isOpen = expandedId === row.original.id
              return (
                <Fragment key={row.original.id}>
                  <tr className={isOpen ? 'is-expanded' : ''}>
                    {row.getVisibleCells().map((c) => (
                      <td key={c.id} className={'col-' + c.column.id}>
                        {flexRender(c.column.columnDef.cell, c.getContext())}
                      </td>
                    ))}
                    {renderMobileDetail && (
                      <td className="col-expand">
                        <button
                          type="button"
                          className="icon expand-btn"
                          aria-expanded={isOpen}
                          aria-label={(isOpen ? '收起' : '展开') + (row.original.name || '') + '更多数据'}
                          onClick={(e) => {
                            e.stopPropagation()
                            setExpandedId(isOpen ? null : row.original.id)
                          }}
                        >
                          <CaretRight size={14} className={isOpen ? 'rotated' : ''} />
                        </button>
                      </td>
                    )}
                  </tr>
                  {renderMobileDetail && isOpen && (
                    <tr className="mobile-detail-row">
                      <td colSpan={colSpan}>{renderMobileDetail(row.original)}</td>
                    </tr>
                  )}
                </Fragment>
              )
            })}
          </tbody>
        </table>
        {!data.length && <p className="empty">{empty}</p>}
        {data.length > limit && (
          <button type="button" className="more" onClick={() => setLimit(limit + 60)}>
            查看更多 · 已显示 {limit} / {data.length}
          </button>
        )}
      </div>
    </>
  )
}
