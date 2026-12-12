import { createRoot } from 'react-dom/client'
import { Component, useEffect, useState, useRef, useMemo, useCallback } from 'react'
import { ConfigProvider, Tooltip, theme as antTheme } from 'antd'
import zhCN from 'antd/locale/zh_CN'
import { MonitorPlay, StopCircle, ArrowRight } from '@phosphor-icons/react'
import {
  SITE_NAME,
  CURRENT_MODE,
  indexById,
  load,
  route,
  save,
  session,
  updateSession,
  setCards,
  heroPath,
  heroDB,
  uniqueIds,
  date,
  number,
} from './model'
import { Art, Modal, Wait, Notice } from './ui/common'
import { Heroes, Augments } from './ui/Library'
import { HeroDetail } from './ui/HeroDetail'
import { AssistantBar, AssistantModal } from './ui/Assistant'
import { loadHero } from './engine'
import { createWindowAssistant } from './assistant/capture'
import { DEFAULT_CALIBRATION } from './assistant/regions'
import { createTracker, reconcileFrame } from './assistant/reconcile'
import './style.css'
import './play.css'
import './narrow.css'
import './compact.css'

const editorialTheme = {
  algorithm: antTheme.defaultAlgorithm,
  token: {
    colorPrimary: '#0b0e11',
    colorPrimaryBg: '#eceef0',
    colorPrimaryBgHover: '#e3e6e9',
    colorPrimaryBorder: '#cfd5dc',
    colorPrimaryHover: '#222931',
    controlItemBgActive: '#eceef0',
    controlItemBgActiveHover: '#e3e6e9',
    controlItemBgHover: '#f6f7f9',
    colorText: '#0b0e11',
    colorTextSecondary: '#46505a',
    colorTextTertiary: '#68727c',
    colorTextPlaceholder: '#7d8893',
    colorBgContainer: '#ffffff',
    colorBgElevated: '#ffffff',
    colorBgLayout: '#eceef0',
    colorBorder: '#cfd5dc',
    colorBorderSecondary: '#e3e6e9',
    colorLink: '#0b0e11',
    colorLinkHover: '#0b7a59',
    borderRadius: 2,
    borderRadiusLG: 4,
    borderRadiusSM: 2,
    fontFamily: "'PingFang SC', 'Microsoft YaHei', 'Noto Sans SC', system-ui, -apple-system, sans-serif",
    fontSize: 13,
    controlHeight: 32,
    boxShadowSecondary: '0 6px 20px rgba(11, 14, 17, 0.1)',
  },
  components: {
    Select: {
      optionSelectedBg: '#eceef0',
      optionSelectedColor: '#0b0e11',
      optionActiveBg: '#f6f7f9',
      optionSelectedFontWeight: 600,
      selectorBg: '#ffffff',
      hoverBorderColor: '#0b0e11',
      activeBorderColor: '#0b0e11',
      activeOutlineColor: 'rgba(11, 14, 17, 0.1)',
    },
    Modal: {
      contentBg: '#ffffff',
      headerBg: '#ffffff',
      titleColor: '#0b0e11',
      titleFontSize: 16,
    },
    Tooltip: {
      colorBgSpotlight: '#0b0e11',
      colorTextLightSolid: '#ffffff',
    },
    Popover: {
      colorBgElevated: '#ffffff',
      colorText: '#0b0e11',
    },
    Dropdown: {
      colorBgElevated: '#ffffff',
      controlItemBgHover: '#f6f7f9',
    },
  },
}

function About({ meta }) {
  return (
    <article className="guide">
      <h1>使用与数据说明</h1>
      <section>
        <h2>从选人到出装</h2>
        <p>
          在英雄榜搜索中文名、称号、英文名、拼音或首字母。例如输入「疾风剑豪」或「ys」，点击英雄进入选卡、排名和出装页。点星标可收藏。
        </p>
        <p>
          点第几格决定填入位置，排名的轮次筛选仅改变统计。在海克斯表中悬停、聚焦或点击名称可查看完整效果；点右侧选入/替换图标，或打开候选框搜选三或四张卡，也可以导入或粘贴一张清晰截图。识别不确定时会漏掉卡名，请补齐、核对并确认。选定后可以撤销，删除会保留其他格的位置。
        </p>
        <p>
          切换敌方类型和三件套方案，点装备可查理由、价格和标记已购。每位英雄在此浏览器各保存一局。重开清除当前英雄的记录。复制构筑得到带选择信息的分享链接，使用同版本站点即可打开。
        </p>
        <p>
          顶部「对局助手」为免安装纯网页功能，默认关闭。仅在你明确点击「选择游戏窗口开始」并授权《英雄联盟》游戏窗口（无音频）后，在浏览器内存中本地识别本人英雄、已选海克斯、已购装备与三/四选一候选，不录屏、不上传，随时可点「停止共享」退出。
        </p>
        <a href="#/heroes" className="btn primary">
          选择英雄 <ArrowRight size={14} />
        </a>
      </section>
      <section>
        <h2>样本、版本与档位口径</h2>
        <p>
          英雄与海克斯 V{meta.patch} · 截至 {date(meta.asOf)} · {number(meta.matches)}{' '}
          场有效对局（北京时间）。
        </p>
        <p>
          装备 V{meta.itemPatch} · 截至 {date(meta.itemAsOf)}。
          {meta.patch !== meta.itemPatch && '跨版本数据可能受装备调整影响。'}
        </p>
        <p>国服常规模式，{meta.regions?.join('、')}。样本并未覆盖全部对局。</p>
        <p>
          <strong>英雄档位与出场率：</strong>
          档位按来源榜内真实名次占英雄总数的比例分为 T0（前 10.5%）、T1（至 30%）、T2（至 65%）、T3（至
          95%）、T4（其余）；缺失名次时不计算档位。英雄出场率 = 该英雄出场次数 ÷ 同源有效对局数（
          {number(meta.matches)} 场，因每局 10 人出场，173 位英雄合计 1000%），直接由原始计数换算，不把四舍五入值乘
          10。AramHex 原始字段 <code>heroes.pick_rate</code> 定义为「出场占比（占全部出场人次{' '}
          {number(meta.heroParticipations)} 的比例，合计 100%）」，约为每局出场率的
          1/10；站内目录保留 <code>participationRate</code> 字段可供追溯。Veyra Assist 公开英雄榜 16.24（2026-12-11）有独立样本。按合计 43,611,650 人次、每局 10 人反推为 4,361,165 场，能复算其全部 173 个出场率。分母为本地推算，网站未明示。
        </p>
        <p>
          <strong>海克斯档位：</strong>
          基于真实胜率增加（百分点）按样本量向零收缩计算：shrunk = 胜率增加 × 场次 / (场次 + 1500)。T0 ≥
          +2.2、T1 ≥ +0.8、T2 ≥ -0.8、T3 ≥ -2.5、T4 &lt; -2.5；缺少样本或差值时不伪造档位。
        </p>
        <p>
          海克斯终局样本按结算持有统计，同人同卡去重。持有率为该卡持有场次占英雄出场次数的比例；分轮数据展示该轮次选取率；装备与召唤师技能各自保留原独立分母，不受英雄出场率口径调整影响。胜率增加按百分点表示，等于持有/选取胜率减该英雄整体胜率。图鉴按持有样本数加权。小于{' '}
          {number(meta.lowSample)} 场的样本标 * 并淡化显示，需谨慎参考。
        </p>
      </section>
      <section>
        <h2>隐私与本地运行边界</h2>
        <p>
          <strong>纯静态网页（默认免安装模式）：</strong>
          无需安装客户端或 Node，使用现代浏览器通过 HTTPS 访问。页面只向本站加载数据、图片和识别模型，托管方可看到请求路径及 IP。不开麦克风，不主动读剪贴板。仅在候选框处理你主动粘贴的图片，点击复制构筑才写入剪贴板。选卡、识别结果、收藏与最近浏览仅保存在当前浏览器的{' '}
          <code>localStorage</code>。本机版与线上站点的存档按来源分开，不会自动同步。
        </p>
        <p>
          <strong>对局助手（浏览器窗口识别）：</strong>
          采用标准 <code>getDisplayMedia</code>（仅接受浏览器可确认的窗口视频，不接收音频），仅在用户明确点击开始后弹出授权。能看到整个共享窗口，需你选对游戏。视频帧仅在内存中抽样，使用本地图标匹配与本地
          PaddleOCR 识别底部本人 HUD（本人英雄、已选 1–4 格、装备 1–6 格）与中上部三/四选一候选弹窗；候选绝不自动记作已选，冲突或共用图标交由用户核对或忽略，不覆盖手动选择，不录制、保存或上传画面。关闭设置框会保持识别。点击「停止共享」、浏览器原生停止、切页或关闭时立即释放全部轨道、计时器与 Worker 内存。
        </p>
        <p>
          <strong>本地截图识别与剪贴板：</strong>
          与窗口共享相互独立。网页不会自动截屏或读取剪贴板；仅在候选框内你主动选择图片或按 Ctrl/Cmd + V
          粘贴时，由浏览器临时 Web Worker 本地运行 ONNX 模型，完成后立即销毁，不上传。「复制构筑」仅在点击时将分享链接写入剪贴板。
        </p>
      </section>
      <section>
        <h2>分轮、组合与推荐</h2>
        <p>
          「全部轮次」采用 AramHex 的终局持有样本。分轮排名、高胜率双卡和联动装备另取自{' '}
          <a href="https://veyra-assist.com/#/heroes">Veyra Assist 公开聚合统计</a>
          。各英雄页单独标注版本和日期。分轮差值以同来源的英雄胜率为基准，双卡与装备按该英雄汇总，和轮次筛选无关。未收录的组合不估算胜率。
        </p>
        <p>
          适配分将持有胜率差按样本量向零收缩，再结合已选卡片的机制进行规则修正。分值只供排序。候选对比使用终局样本和当前操作格，排名筛选不影响评分。统计关联不能证明选择带来收益。
        </p>
        <p>
          三件套有原始样本才显示统计，推算方案不显示胜率。装备参考会考虑已购、敌方类型与已选机制。出门装和鞋的终局样本会受卖装和对局时长影响。实际效果与可用性请以游戏为准。
        </p>
      </section>
      <section>
        <h2>数据与署名</h2>
        <p>
          英雄榜、终局持有和出装样本来自{' '}
          <a href="https://github.com/czgreat/aramhex-data">czgreat / AramHex</a>，按{' '}
          <a href="https://creativecommons.org/licenses/by-nc/4.0/">CC BY-NC 4.0</a> 非商业使用。Veyra
          的分轮、双卡和装备关联数据为独立来源，仅作非商业参考，不适用上面的许可。本站换算百分比、按英雄拆分、汇总差值、关联图标和说明，并另外计算规则评分与档位分层。
        </p>
        <p>
          游戏资料与图像归 Riot Games 等权利人，经{' '}
          <a href="https://developer.riotgames.com/docs/lol#data-dragon">Data Dragon {meta.ddragon}</a>{' '}
          和 <a href="https://www.communitydragon.org/">CommunityDragon</a> 整理。OCR 使用 PaddleOCR 与
          ONNX Runtime。界面采用简约浅色排版并内置 Ant Design 组件。<a href="/licenses.txt">开源许可</a> · <a href="/recognition/NOTICE.txt">识别模型与许可</a>
        </p>
        <p>
          {SITE_NAME}（当前模式：{CURRENT_MODE.name}）是非官方、非商业的玩家工具，未获 Riot Games 或腾讯认可。请遵守{' '}
          <a href="https://developer.riotgames.com/policies/general">Riot 开发者政策</a>
          及所在地区规则，自主决定选卡和出装。
        </p>
        <p lang="en">
          {SITE_NAME} was created under Riot Games' "Legal Jibber Jabber" policy using assets owned by Riot Games. Riot Games does not endorse or sponsor this project. {SITE_NAME} isn&apos;t endorsed by Riot Games and doesn&apos;t reflect the views or opinions of
          Riot Games or anyone officially involved in producing or managing Riot Games properties. Riot
          Games, and all associated properties are trademarks or registered trademarks of Riot Games, Inc.
        </p>
      </section>
    </article>
  )
}

function LoadedHero({ db, hero, ...props }) {
  const [data, setData] = useState(null)
  useEffect(() => {
    let active = true
    loadHero(hero.id)
      .then((d) => {
        if (active) setData(d)
      })
      .catch(() => {
        if (active) setData(false)
      })
    return () => {
      active = false
    }
  }, [hero])
  if (!data) return <Wait failed={data === false} />
  return <HeroDetail {...props} db={db} hero={hero} stats={data} />
}

const menus = [
  ['heroes', '英雄榜'],
  ['augments', '海克斯图鉴'],
  ['about', '数据说明'],
]

const saved = (db, id) => session(load('game.' + id, null), heroDB(db, id))

function App({ db }) {
  const [path, setPath] = useState(() => route(location.hash, db))
  const { page, id } = path
  const playing = page === 'hero'
  const detailDB = useMemo(() => heroDB(db, id), [db, id])
  const mini = path.mini ?? false
  const [game, setGame] = useState(() => saved(db, id))
  const [favorites, setFavorites] = useState(() => uniqueIds(load('stars', []), db.hero))
  const [recent, setRecent] = useState(() => uniqueIds(load('recent', []), db.hero, 5))
  const [assistantOpen, setAssistantOpen] = useState(false)
  const [assistantState, setAssistantState] = useState({ status: 'idle' })
  const [assistantError, setAssistantError] = useState('')
  const [observation, setObservation] = useState(null)
  const [reviews, setReviews] = useState([])
  const [calibration, setCalibration] = useState(() => ({ ...DEFAULT_CALIBRATION }))
  const [message, setMessage] = useState('')
  const timeout = useRef()
  const assistantRef = useRef(null)
  const trackerRef = useRef(createTracker())
  const manualFlagsRef = useRef({ itemsManual: false, candidatesManual: false, chosenSlots: new Set() })
  const internalNavRef = useRef(false)
  const stateRef = useRef({ page, id, game, detailDB })
  stateRef.current = { page, id, game, detailDB }

  function toast(str) {
    clearTimeout(timeout.current)
    setMessage(str)
    timeout.current = setTimeout(() => setMessage(''), 2500)
  }
  function resetManualFlags() {
    manualFlagsRef.current = { itemsManual: false, candidatesManual: false, chosenSlots: new Set() }
  }
  function applyAutoPatch(changes) {
    const { id: heroId, game: curGame, detailDB: curDB } = stateRef.current
    if (!heroId || !curGame) return
    const next = updateSession(curGame, changes, curDB)
    stateRef.current.game = next
    setGame(next)
    save('game.' + heroId, next)
  }
  function patch(changes) {
    if (changes === null || changes === 'undo') {
      resetManualFlags()
      trackerRef.current = createTracker()
      if (assistantRef.current?.getStatus() === 'running') {
        // An explicit reset/undo must survive the next identical frame.
        manualFlagsRef.current = { itemsManual: true, candidatesManual: true, chosenSlots: new Set([0,1,2,3]) }
      }
    } else if (changes && typeof changes === 'object') {
      if ('ownedIds' in changes) manualFlagsRef.current.itemsManual = true
      if ('candidateIds' in changes) manualFlagsRef.current.candidatesManual = changes.candidateIds.length > 0
      if ('chosenIds' in changes && Array.isArray(changes.chosenIds)) {
        changes.chosenIds.forEach((val, idx) => {
          if (val !== game.chosenIds[idx]) {
            manualFlagsRef.current.chosenSlots.add(idx)
          }
        })
      }
    }
    const next = updateSession(game, changes, detailDB)
    stateRef.current.game = next
    setGame(next)
    if (!save('game.' + id, next)) toast('浏览器未允许保存，刷新会丢失记录。')
  }
  function toggle(item) {
    const next = favorites.includes(item) ? favorites.filter((x) => x !== item) : [item, ...favorites]
    setFavorites(next)
    save('stars', next)
  }

  const handleObservation = useCallback(
    (obs) => {
      setObservation(obs)
      const { page: curPage, id: curId, game: curGame } = stateRef.current
      const result = reconcileFrame(trackerRef.current, obs, {
        page: curPage,
        currentHeroId: curPage === 'hero' ? curId : null,
        game: curPage === 'hero' ? curGame : null,
        manualFlags: manualFlagsRef.current,
      })
      setReviews(result.reviews)
      if (result.autoNavHeroId && db.hero.has(result.autoNavHeroId)) {
        internalNavRef.current = true
        location.hash = heroPath(result.autoNavHeroId)
        return
      }
      if (result.autoPatch) {
        applyAutoPatch(result.autoPatch)
      }
    },
    [db],
  )

  useEffect(() => {
    const ctrl = createWindowAssistant({
      catalog: db.catalog,
      extras: db.extras,
      onStatus: (next) => {
        setAssistantState(next)
        if (next.status === 'idle') {
          setObservation(null)
          setReviews([])
          if (next.reason === 'ended' && next.wasActive) toast('浏览器已停止窗口共享，已释放本地资源')
          else if (next.reason === 'manual' && next.wasActive) toast('已停止窗口共享并释放本地资源')
        }
      },
      onObservation: handleObservation,
      onError: (msg) => setAssistantError(msg),
    })
    assistantRef.current = ctrl
    const onLeave = () => ctrl.stop('unload')
    window.addEventListener('pagehide', onLeave)
    window.addEventListener('beforeunload', onLeave)
    return () => {
      window.removeEventListener('pagehide', onLeave)
      window.removeEventListener('beforeunload', onLeave)
      ctrl.destroy()
      assistantRef.current = null
    }
  }, [db, handleObservation])

  const startAssistant = useCallback(async (cal) => {
    setAssistantError('')
    trackerRef.current = createTracker()
    setReviews([])
    await assistantRef.current?.start(cal)
  }, [])

  const stopAssistant = useCallback((reason = 'manual') => {
    assistantRef.current?.stop(reason)
  }, [])

  const updateCalibration = useCallback((next) => {
    trackerRef.current = createTracker()
    setObservation(null)
    setReviews([])
    setCalibration(next)
    assistantRef.current?.setCalibration(next)
  }, [])

  const setPreviewCanvas = useCallback((el) => {
    assistantRef.current?.setPreviewCanvas(el)
  }, [])

  function acceptReview(review) {
    setReviews((prev) => prev.filter((r) => r.sig !== review.sig))
    if (review.kind === 'hero-conflict' || review.kind === 'hero-uncertain') {
      if (db.hero.has(review.heroId)) {
        internalNavRef.current = true
        trackerRef.current = createTracker()
        resetManualFlags()
        location.hash = heroPath(review.heroId)
      }
      return
    }
    if (review.kind === 'chosen-conflict' || review.kind === 'chosen-ambiguous') {
      const targetId = review.chosenId || review.detectedId
      if (!targetId) return
      const nextChanges = setCards(stateRef.current.game, [{ slot: review.slot, id: targetId }])
      // Verifying an existing HUD slot must not discard the separate candidate overlay.
      if (nextChanges) {
        delete nextChanges.candidateIds
        patch(nextChanges)
      }
      return
    }
    if (review.kind === 'items-conflict') {
      manualFlagsRef.current.itemsManual = false
      patch({ ownedIds: review.detectedIds, build: '' })
      return
    }
    if (review.kind === 'candidates-partial' || review.kind === 'candidates-conflict') {
      manualFlagsRef.current.candidatesManual = false
      patch({
        candidateIds: review.candidateIds,
        size: review.slotIds?.length === 4 ? 4 : 3,
      })
    }
  }

  function ignoreReview(sig) {
    trackerRef.current.ignored.add(sig)
    setReviews((prev) => prev.filter((r) => r.sig !== sig))
  }

  useEffect(() => {
    function navigate() {
      const next = route(location.hash, db)
      const isInternal = internalNavRef.current
      internalNavRef.current = false
      if (!isInternal && assistantRef.current?.getStatus() !== 'idle') {
        assistantRef.current.stop('route')
        toast('已切换页面并停止窗口共享')
      }
      setPath(next)
      if (!isInternal) setAssistantOpen(false)
      setMessage('')
      trackerRef.current = createTracker()
      resetManualFlags()
      setReviews([])
      if (next.page === 'hero') {
        setGame(saved(db, next.id))
      }
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', navigate)
    return () => {
      window.removeEventListener('hashchange', navigate)
      clearTimeout(timeout.current)
    }
  }, [db])
  useEffect(() => {
    if (!playing) {
      if (location.hash.startsWith('#/play')) history.replaceState(null, '', '#/heroes')
      return
    }
    const next = [id, ...recent.filter((x) => x !== id)].slice(0, 5)
    setRecent(next)
    save('recent', next)
    if (location.hash !== heroPath(id, mini)) history.replaceState(null, '', heroPath(id, mini))
  }, [path])

  const active = playing ? 'heroes' : page

  const hero = db.hero.get(id)
  const meta = db.catalog.meta
  const assistantActive = assistantState.status !== 'idle'
  // Reflect a verified shared icon in the preview without promoting it to an automatic match.
  const preview = playing && observation?.hero?.status === 'matched' && observation.hero.id === id
    ? {
        ...observation,
        chosen: observation.chosen.map((slot, index) =>
          slot.status === 'ambiguous' && slot.candidates.includes(game.chosenIds[index])
            ? { ...slot, status: 'confirmed', id: game.chosenIds[index] }
            : slot,
        ),
      }
    : observation

  return (
    <div className={mini ? 'mini' : ''}>
      <header>
        <div className="shell row bar paired">
          <a className="brand" href="#/heroes">
            <img src="/star.svg" width="20" height="20" alt="" />
            <span>{SITE_NAME}</span>
          </a>
          <nav className="modes" aria-label="切换模式">
            <a aria-current="page" href="#/heroes">{CURRENT_MODE.name}</a>
            <a
              href="/tft/#/comps"
              onClick={() => stopAssistant('mode')}
              title="切换到云顶之弈，停止窗口共享并保留本机选卡"
            >云顶之弈</a>
          </nav>
          {!mini && (
            <nav aria-label="主导航">
              {menus.map(([key, title]) => (
                <a key={key} aria-current={key === active ? 'page' : undefined} href={'#/' + key}>
                  {title}
                </a>
              ))}
            </nav>
          )}
          <div className="row header-right">
            {!mini && (
              <span className="header-ver">
                V{meta.patch} · 截至 {date(meta.asOf).slice(5, 10)}
              </span>
            )}
            {assistantActive ? (
              <div className="row header-assist-running">
                <button
                  type="button"
                  className="btn sync is-running"
                  onClick={() => setAssistantOpen(true)}
                >
                  <span className="assist-dot is-running" aria-hidden="true" />
                  识别中
                </button>
                <button
                  type="button"
                  className="btn assist-stop-btn"
                  aria-label="停止窗口共享"
                  onClick={() => stopAssistant('manual')}
                >
                  <StopCircle size={14} weight="fill" />
                  停止
                </button>
              </div>
            ) : (
              <Tooltip title="免安装纯网页窗口识别：默认关闭，点击后手动授权游戏窗口并在本地识别本人英雄、装备与候选">
                <button type="button" className="btn sync" onClick={() => setAssistantOpen(true)}>
                  <MonitorPlay size={14} />
                  对局助手
                </button>
              </Tooltip>
            )}
          </div>
        </div>
      </header>
      <AssistantBar
        game={playing ? game : null}
        currentHero={playing ? hero : null}
        state={assistantState}
        observation={preview}
        reviews={reviews}
        db={detailDB}
        openPanel={() => setAssistantOpen(true)}
        stop={stopAssistant}
        onAcceptReview={acceptReview}
        onIgnoreReview={ignoreReview}
      />
      <main className="shell">
        {page === 'heroes' && (
          <Heroes key={page} db={db} favorites={favorites} toggle={toggle} recent={recent} />
        )}
        {page === 'augments' && <Augments key={id} db={db} id={id} />}
        {page === 'about' && <About meta={db.catalog.meta} />}
        {playing && (
          <LoadedHero
            key={page + id}
            db={detailDB}
            hero={hero}
            favorites={favorites}
            toggle={toggle}
            stopSharing={assistantState.status === 'running' ? () => stopAssistant('manual') : null}
            mini={mini}
            game={game}
            patch={patch}
            toast={toast}
          />
        )}
      </main>
      <footer className="shell">
        <span>
          {SITE_NAME} · {CURRENT_MODE.name} · 个人非官方本地工具
        </span>
        <a href="#/about">数据与隐私说明</a>
      </footer>
      {message && (
        <div className="toast" role="status">
          {message}
        </div>
      )}
      {assistantOpen && (
        <AssistantModal
          db={detailDB}
          state={assistantState}
          error={assistantError}
          observation={preview}
          reviews={reviews}
          calibration={calibration}
          setCalibration={updateCalibration}
          setPreviewCanvas={setPreviewCanvas}
          start={startAssistant}
          stop={stopAssistant}
          scanNow={() => assistantRef.current?.scanNow()}
          onAcceptReview={acceptReview}
          onIgnoreReview={ignoreReview}
          close={() => setAssistantOpen(false)}
        />
      )}
      {path.game && (
        <Modal title="打开分享的构筑？" close={() => setPath({ page, id, mini })}>
          <p>
            将替换{hero.name}的本机记录。链接内有 {path.game.chosenIds.filter(Boolean).length} 张已选卡、
            {path.game.candidateIds.length} 张候选和 {path.game.ownedIds.length} 件已购装备。
          </p>
          <div className="row between modal-foot-row">
            <button type="button" className="btn" onClick={() => setPath({ page, id, mini })}>
              保留本机记录
            </button>
            <button
              type="button"
              className="btn primary"
              onClick={() => {
                patch(path.game)
                setPath({ page, id, mini })
              }}
            >
              载入构筑
            </button>
          </div>
        </Modal>
      )}
    </div>
  )
}

class Recovery extends Component {
  state = { failed: false }
  static getDerivedStateFromError() {
    return { failed: true }
  }
  render() {
    return this.state.failed ? (
      <div className="shell">
        <Wait failed />
      </div>
    ) : (
      this.props.children
    )
  }
}

const root = createRoot(document.getElementById('root'))
root.render(
  <ConfigProvider locale={zhCN} theme={editorialTheme}>
    <Wait />
  </ConfigProvider>,
)
fetch('/data/catalog.json')
  .then((response) => response.json())
  .then((catalog) => {
    if (!catalog.meta || !catalog.heroes.length || !catalog.augments.length || !catalog.items.length)
      throw Error('数据不完整')
    const known = indexById(catalog.augments)
    const extras = __EXTRA_AUGMENTS__.filter(
      (card) => card.patch === catalog.meta.patch && !known.has(card.id),
    )
    root.render(
      <ConfigProvider locale={zhCN} theme={editorialTheme}>
        <Recovery>
          <App
            db={{
              catalog,
              hero: indexById(catalog.heroes),
              aug: known,
              extras,
              gear: indexById(catalog.items),
            }}
          />
        </Recovery>
      </ConfigProvider>,
    )
  })
  .catch(() =>
    root.render(
      <ConfigProvider locale={zhCN} theme={editorialTheme}>
        <Wait failed />
      </ConfigProvider>,
    ),
  )
