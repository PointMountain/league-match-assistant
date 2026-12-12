// Browser-native pure-static window recognition controller.
// Uses getDisplayMedia (video only, no audio, window preferred) + local icon matching
// + local PaddleOCR worker. Never uploads frames, never records video.

import { computeRegions, DEFAULT_CALIBRATION } from './regions.js'
import {
  buildIconIndex,
  extractDiffGrid,
  frameDifference,
  matchTemplate,
  sampleRectDescriptor,
} from './matcher.js'

const MIN_FRAME_INTERVAL_MS = 900
const CAND_DIFF_THRESHOLD = 0.05 // Nine changed bright samples in the 320 × 128 mask.

export function displayMediaSupported() {
  return (
    typeof navigator !== 'undefined' &&
    Boolean(navigator.mediaDevices && typeof navigator.mediaDevices.getDisplayMedia === 'function')
  )
}

export function buildDisplayMediaOptions() {
  return {
    video: {
      displaySurface: 'window',
      frameRate: { ideal: 2, max: 4 },
    },
    audio: false,
    preferCurrentTab: false,
    selfBrowserSurface: 'exclude',
    monitorTypeSurfaces: 'exclude',
    surfaceSwitching: 'exclude',
  }
}

export function createWindowAssistant({ catalog, extras = [], onStatus, onObservation, onError }) {
  let generation = 0
  let status = 'idle' // 'idle' | 'requesting' | 'loading' | 'running'
  let stream = null
  let video = null
  let lastSample = -Infinity
  let scan = null
  let pendingResult = null
  let candidateResult = null
  let candidateScans = 0
  let lastVideoTime = -1
  let unplug = null
  let indexAbort = null
  let iconIndex = null
  let ocrWorker = null
  let ocrPending = null
  let ocrSeq = 0
  let calibration = { ...DEFAULT_CALIBRATION }
  let forceNextScan = true
  let lastCandGrid = null
  let lastResolutionKey = ''
  let lastHeroId = null
  let previewCanvas = null

  const patchCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null
  const patchCtx = patchCanvas?.getContext('2d', { willReadFrequently: true }) || null
  const diffCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null
  const diffCtx = diffCanvas?.getContext('2d', { willReadFrequently: true }) || null
  const candCanvas = typeof document !== 'undefined' ? document.createElement('canvas') : null
  const candCtx = candCanvas?.getContext('2d', { willReadFrequently: true }) || null

  const seenAug = new Set()
  const augNames = [...catalog.augments, ...extras]
    .filter((a) => {
      const id = String(a.id)
      if (seenAug.has(id)) return false
      seenAug.add(id)
      return true
    })
    .map(({ id, name }) => ({ id: String(id), name }))

  function emitStatus(next, meta = {}) {
    status = next
    onStatus?.({ status: next, ...meta })
  }

  function releaseWorker() {
    if (ocrPending) {
      clearTimeout(ocrPending.timer)
      ocrPending.resolve(null)
      ocrPending = null
    }
    if (ocrWorker) {
      try {
        ocrWorker.postMessage({ mode: 'dispose' })
      } catch {}
      ocrWorker.terminate()
      ocrWorker = null
    }
  }

  function ensureWorker(token) {
    if (ocrWorker) return ocrWorker
    const worker = new Worker('/recognition/worker.mjs', { type: 'module' })
    worker.onmessage = ({ data }) => {
      if (worker !== ocrWorker || !ocrPending || token !== generation) return
      if (data?.id !== ocrPending.id) return
      const pending = ocrPending
      ocrPending = null
      clearTimeout(pending.timer)
      pending.resolve(data)
    }
    worker.onerror = worker.onmessageerror = () => {
      if (worker === ocrWorker && token === generation) releaseWorker()
    }
    ocrWorker = worker
    return worker
  }

  async function scanCandidates(source, rect, token) {
    if (!candCanvas || !candCtx || rect.w < 180 || rect.h < 32) return null
    candCanvas.width = rect.w
    candCanvas.height = rect.h
    candCtx.drawImage(source, rect.x, rect.y, rect.w, rect.h, 0, 0, rect.w, rect.h)
    // Skip blank panels. Find bright text lines in the candidate area and crop away
    // empty space before running the detector. Keep a full-region fallback for busy scenes.
    const { data } = candCtx.getImageData(0, 0, rect.w, rect.h)
    let start = rect.h,
      end = -1
    for (let y = 0; y < rect.h; y++) {
      let count = 0
      for (let i = y * rect.w * 4; i < (y + 1) * rect.w * 4; i += 8) {
        if (data[i] >= 175 && data[i + 1] >= 170 && data[i + 2] >= 135) count++
      }
      if (count > rect.w * 0.009 && count < rect.w * 0.31) {
        start = Math.min(y, start)
        end = y
      }
    }
    if (end < start) return { candidateIds: [], slotIds: [] }
    const top = Math.max(0, start - 40)
    const bottom = Math.min(rect.h, end + 41)
    let bitmap
    try {
      bitmap = await createImageBitmap(candCanvas, 0, top, rect.w, bottom - top)
    } catch {
      return null
    }
    if (token !== generation || !calibration.enableCandidates) {
      bitmap.close()
      return null
    }
    let worker
    try {
      worker = ensureWorker(token)
    } catch {
      bitmap.close()
      return null
    }
    const id = ++ocrSeq
    return new Promise((resolve) => {
      const t = setTimeout(() => {
        if (ocrPending?.id === id) {
          releaseWorker()
        }
      }, 15000)
      ocrPending = { id, timer: t, resolve }
      try {
        worker.postMessage({ mode: 'frame', id, bitmap, names: augNames }, [bitmap])
      } catch {
        bitmap.close()
        clearTimeout(t)
        ocrPending = null
        resolve(null)
      }
    })
  }

  function drawPreview(source, regions) {
    if (!previewCanvas || !regions) return
    const maxW = 420
    const scale = Math.min(1, maxW / regions.width)
    const pw = Math.max(1, Math.round(regions.width * scale))
    const ph = Math.max(1, Math.round(regions.height * scale))
    if (previewCanvas.width !== pw || previewCanvas.height !== ph) {
      previewCanvas.width = pw
      previewCanvas.height = ph
    }
    const ctx = previewCanvas.getContext('2d')
    if (!ctx) return
    ctx.clearRect(0, 0, pw, ph)
    ctx.drawImage(source, 0, 0, pw, ph)
    const box = (r, color, label) => {
      ctx.strokeStyle = color
      ctx.lineWidth = 1.5
      ctx.strokeRect(r.x * scale, r.y * scale, r.w * scale, r.h * scale)
      if (label) {
        ctx.fillStyle = color
        ctx.font = '10px sans-serif'
        ctx.fillText(label, r.x * scale + 2, Math.max(10, r.y * scale - 3))
      }
    }
    if (calibration.enableHero) box(regions.hero, '#0b7a59', '英雄')
    if (calibration.enableChosen) {
      regions.chosen.forEach((r, i) => box(r, '#996a08', i === 0 ? '已选1-4' : ''))
    }
    if (calibration.enableItems) {
      regions.items.forEach((r, i) => box(r, '#2563eb', i === 0 ? '装备1-6' : ''))
    }
    if (calibration.enableCandidates) box(regions.candidates, '#c23a3a', '候选OCR区')
  }

  function invalidateFrame() {
    forceNextScan = true
    lastCandGrid = null
    pendingResult = null
    candidateResult = null
    candidateScans = 0
  }

  // One OCR job at a time. The HUD never waits for model loading or inference.
  // Only consume a result on a later frame if its region is still current.
  function readCandidates(regions, token) {
    if (!calibration.enableCandidates) return null
    const grid = extractDiffGrid(video, regions.candidates, diffCanvas, diffCtx)
    if (forceNextScan || frameDifference(lastCandGrid, grid) >= CAND_DIFF_THRESHOLD) {
      lastCandGrid = grid
      pendingResult = null
      candidateResult = null
      candidateScans = 0
    }
    if (pendingResult) {
      candidateResult = pendingResult
      pendingResult = null
    }
    if (!scan && candidateScans < 2) {
      const sourceGrid = lastCandGrid
      const job = scanCandidates(video, regions.candidates, token)
      scan = job
      candidateScans++
      job
        .catch(() => null)
        .then((result) => {
          if (scan !== job || token !== generation) return
          scan = null
          if (sourceGrid !== lastCandGrid || status !== 'running') return
          if (result && !result.failed) {
            pendingResult = result
            if (!result.candidateIds?.length) candidateScans = 2
            onError?.('')
          } else {
            candidateScans = 2
            onError?.('候选识别暂不可用，请检查本地模型后重新扫描，或手动选卡。')
          }
        })
    }
    return candidateResult
  }

  function sampleFrame(token) {
    if (token !== generation || status !== 'running') return
    try {
      if (!video || video.readyState < 2 || !video.videoWidth || !video.videoHeight) return
      const regions = computeRegions(video.videoWidth, video.videoHeight, calibration)
      if (!regions) return
      drawPreview(video, regions)
      const time = video.getVideoPlaybackQuality?.().totalVideoFrames || video.currentTime
      if (!forceNextScan && time === lastVideoTime) return
      lastSample = performance.now()
      lastVideoTime = time
      const resKey = regions.width + 'x' + regions.height
      if (resKey !== lastResolutionKey) invalidateFrame()
      lastResolutionKey = resKey

      // Re-sample the actual slots, including tiny changes that a downscaled HUD band misses.
      const match = (rect, templates, options) =>
        matchTemplate(sampleRectDescriptor(video, rect, patchCanvas, patchCtx, 0.72), templates, options)
      const hero = calibration.enableHero
        ? match(regions.hero, iconIndex.heroes, { minScore: 0.76, minMargin: 0.05 })
        : { status: 'disabled', id: null, score: 0, candidates: [] }
      const items = calibration.enableItems
        ? regions.items.map((rect, slot) => ({
            slot,
            ...match(rect, iconIndex.items, { minScore: 0.78, minMargin: 0.05 }),
          }))
        : []
      const templates = calibration.enableChosen && iconIndex.forSlot(regions.chosen[0].w)
      const chosen = calibration.enableChosen
        ? regions.chosen.map((rect, slot) => ({
            slot,
            ...match(rect, templates.augments, {
              minScore: 0.78,
              minMargin: 0.05,
              sharedClusters: templates.sharedClusters,
            }),
          }))
        : []
      // A teammate portrait or an unrelated window cannot attribute a card row to this player.
      const heroId = hero.status === 'matched' ? hero.id : null
      if (heroId !== lastHeroId) invalidateFrame()
      lastHeroId = heroId
      const candidates = heroId ? readCandidates(regions, token) : null
      forceNextScan = false
      onObservation?.({
        timestamp: Date.now(),
        resolution: { width: regions.width, height: regions.height },
        hero,
        items,
        chosen,
        candidates,
      })
    } catch {
      stop('error')
      onError?.('无法分析所选画面，已停止共享。请重新选择游戏窗口或改用手动选择。')
    }
  }

  function stop(reason = 'manual') {
    const wasActive = status !== 'idle' || Boolean(stream)
    generation += 1
    lastSample = -Infinity
    scan = null
    lastResolutionKey = ''
    lastVideoTime = -1
    lastHeroId = null
    invalidateFrame()
    unplug?.()
    unplug = null
    if (indexAbort) {
      indexAbort.abort()
      indexAbort = null
    }
    if (stream) {
      for (const track of stream.getTracks()) {
        track.onended = null
        try {
          track.stop()
        } catch {}
      }
      stream.oninactive = null
      stream = null
    }
    if (video) {
      try {
        video.ontimeupdate = null
        video.pause()
        video.srcObject = null
        video.removeAttribute('src')
      } catch {}
      video = null
    }
    releaseWorker()
    if (patchCanvas) {
      patchCanvas.width = 0
      patchCanvas.height = 0
    }
    if (diffCanvas) {
      diffCanvas.width = 0
      diffCanvas.height = 0
    }
    if (candCanvas) {
      candCanvas.width = 0
      candCanvas.height = 0
    }
    if (previewCanvas) {
      previewCanvas.width = 0
      previewCanvas.height = 0
    }
    emitStatus('idle', { reason, wasActive })
  }

  async function start(nextCalibration) {
    if (status === 'requesting' || status === 'loading' || status === 'running') return false
    if (nextCalibration) calibration = { ...calibration, ...nextCalibration }
    if (!displayMediaSupported()) {
      onError?.(
        '当前浏览器或环境不支持窗口共享（需现代桌面浏览器及 HTTPS/localhost），请使用手动选择或导入截图。',
      )
      return false
    }
    const token = ++generation
    emitStatus('requesting', { message: '请在浏览器弹窗中选择《英雄联盟》游戏窗口…' })
    let media
    try {
      media = await navigator.mediaDevices.getDisplayMedia(buildDisplayMediaOptions())
    } catch (err) {
      if (token !== generation) return false
      emitStatus('idle', { reason: 'denied' })
      const denied = err?.name === 'NotAllowedError' || err?.name === 'AbortError'
      onError?.(
        denied
          ? '已取消或未授权窗口共享。你仍可全程手动选卡，或导入/粘贴截图本地识别。'
          : '无法启动窗口共享，请检查浏览器权限后重试，或直接使用手动选择。',
      )
      return false
    }

    if (token !== generation) {
      for (const t of media.getTracks()) t.stop()
      return false
    }

    // Ensure no audio tracks are kept even if a browser ignores audio: false
    for (const audioTrack of media.getAudioTracks()) {
      audioTrack.stop()
      media.removeTrack(audioTrack)
    }

    const videoTracks = media.getVideoTracks()
    if (!videoTracks.length) {
      for (const t of media.getTracks()) t.stop()
      emitStatus('idle', { reason: 'no-video' })
      onError?.('未获取到视频画面，请重新选择游戏窗口。')
      return false
    }

    const surface = videoTracks[0].getSettings?.()?.displaySurface
    if (videoTracks.length !== 1 || surface !== 'window' || videoTracks[0].readyState !== 'live') {
      for (const t of media.getTracks()) t.stop()
      emitStatus('idle', { reason: 'not-window' })
      onError?.(
        '仅支持游戏窗口。已停止共享，请选择窗口而非屏幕或标签页。若浏览器无法确认窗口，请改用手动选择。',
      )
      return false
    }
    stream = media
    const onEnded = () => {
      if (token === generation) stop('ended')
    }
    for (const track of videoTracks) track.addEventListener('ended', onEnded, { once: true })
    media.addEventListener('inactive', onEnded, { once: true })
    unplug = () => {
      videoTracks[0].removeEventListener('ended', onEnded)
      media.removeEventListener('inactive', onEnded)
    }

    // Prepare muted inline video element (kept in memory, never recorded)
    const v = document.createElement('video')
    v.muted = true
    v.playsInline = true
    v.autoplay = true
    v.srcObject = media
    video = v

    emitStatus('loading', { message: '正在本机建立本地图标索引（0 上传）…', surface })
    try {
      if (calibration.enableCandidates) {
        try {
          // Load the local WASM sessions alongside icons after window consent, without blocking HUD.
          ensureWorker(token).postMessage({ mode: 'warmup' })
        } catch {
          onError?.('本地 OCR 暂不可用，请手动选择候选。')
        }
      }
      indexAbort = new AbortController()
      const [index] = await Promise.all([iconIndex || buildIconIndex(catalog, indexAbort.signal), v.play()])
      if (token !== generation) return false
      iconIndex = index
      indexAbort = null
    } catch (err) {
      if (token !== generation) return false
      stop('error')
      if (err?.name !== 'AbortError') {
        onError?.('本地图标索引初始化失败，请刷新页面或改为手动选择。')
      }
      return false
    }

    if (token !== generation) return false
    forceNextScan = true
    emitStatus('running', {
      surface,
      message: '本机识别运行中（仅内存中处理，随时可停止）',
    })
    // 只随已授权视频的播放进度取样。无新帧时不调度任务。
    v.ontimeupdate = () => {
      if (performance.now() - lastSample >= MIN_FRAME_INTERVAL_MS) sampleFrame(token)
    }
    sampleFrame(token)
    return true
  }

  return {
    start,
    stop,
    getStatus: () => status,
    setCalibration(next) {
      calibration = { ...calibration, ...next }
      invalidateFrame()
    },
    setPreviewCanvas(el) {
      previewCanvas = el
      if (el && video && video.readyState >= 2 && video.videoWidth) {
        const regions = computeRegions(video.videoWidth, video.videoHeight, calibration)
        drawPreview(video, regions)
      }
    },
    scanNow() {
      invalidateFrame()
      if (status === 'running') sampleFrame(generation)
    },
    destroy() {
      stop('unmount')
      iconIndex?.dispose()
      iconIndex = null
    },
  }
}
