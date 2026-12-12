import { test } from 'node:test'
import assert from 'node:assert/strict'
import { computeRegions, DEFAULT_CALIBRATION, PRESETS } from '../src/assistant/regions.js'
import {
  PATCH_SIZE,
  extractDescriptor,
  compareDescriptors,
  findSharedClusters,
  matchTemplate,
  frameDifference,
  titleMask,
} from '../src/assistant/matcher.js'
import { STABLE_FRAMES, createTracker, reconcileFrame } from '../src/assistant/reconcile.js'
import { buildDisplayMediaOptions } from '../src/assistant/capture.js'

test('候选遮罩忽略暗色动景，但卡名字形变化会使上一轮 OCR 过期', () => {
  const still = titleMask([10, 18, 30, 255, 240, 240, 220, 255])
  const motion = titleMask([80, 110, 90, 255, 232, 232, 215, 255])
  const changed = titleMask([240, 240, 220, 255, 80, 110, 90, 255])
  assert.equal(frameDifference(still, motion), 0)
  assert.equal(frameDifference(motion, changed), 255)
})

function makePatch(seed, brightness = 0) {
  const rgba = new Uint8ClampedArray(PATCH_SIZE * PATCH_SIZE * 4)
  for (let y = 0; y < PATCH_SIZE; y++) {
    for (let x = 0; x < PATCH_SIZE; x++) {
      const i = (y * PATCH_SIZE + x) * 4
      const v1 = ((x * (seed * 7 + 11) + y * (seed * 13 + 5)) % 200) + 25
      const v2 = ((x * (seed * 3 + 19) - y * (seed * 5 + 3) + 4096) % 200) + 25
      const v3 = (((x + y) * (seed * 17 + 7)) % 200) + 25
      rgba[i] = Math.max(0, Math.min(255, v1 + brightness))
      rgba[i + 1] = Math.max(0, Math.min(255, v2 + brightness))
      rgba[i + 2] = Math.max(0, Math.min(255, v3 + brightness))
      rgba[i + 3] = 255
    }
  }
  return rgba
}

test('computeRegions 在多分辨率与超宽屏下保持底部 HUD 与候选区完全分离', () => {
  for (const [w, h] of [
    [1280, 720],
    [1920, 1080],
    [2560, 1440],
    [2560, 1080],
  ]) {
    const r = computeRegions(w, h, DEFAULT_CALIBRATION)
    assert(r, `${w}x${h}`)
    assert.equal(r.chosen.length, 4)
    assert.equal(r.items.length, 6)
    // Candidate overlay stays strictly above bottom HUD
    const candBottom = r.candidates.y + r.candidates.h
    assert(candBottom < r.hero.y, `${w}x${h}: candidates overlap hero`)
    for (const slot of r.chosen) assert(candBottom < slot.y, `${w}x${h}: candidates overlap chosen`)
    for (const slot of r.items) assert(candBottom < slot.y, `${w}x${h}: candidates overlap items`)
    // All boxes stay inside frame bounds
    for (const box of [r.hero, r.candidates, ...r.chosen, ...r.items]) {
      assert(box.x >= 0 && box.y >= 0 && box.x + box.w <= w && box.y + box.h <= h)
    }
  }
  assert.equal(computeRegions(0, 0), null)
  assert.ok(PRESETS.standard && PRESETS.medium && PRESETS.small)
})

test('图标描述子拒绝暗色空槽、精确区分独特图标、对共用图标返回 ambiguous 而绝不瞎猜', () => {
  const empty = extractDescriptor(new Uint8ClampedArray(PATCH_SIZE * PATCH_SIZE * 4).fill(10))
  assert.equal(empty.isEmpty, true)

  const t1 = { id: '157', desc: extractDescriptor(makePatch(1)) }
  const t2 = { id: '4', desc: extractDescriptor(makePatch(2)) }
  const t3 = { id: '114', desc: extractDescriptor(makePatch(3)) }
  const sharedA = { id: '2001', desc: extractDescriptor(makePatch(9)) }
  const sharedB = { id: '2002', desc: extractDescriptor(makePatch(9, 2)) }
  const templates = [t1, t2, t3, sharedA, sharedB]
  const clusters = findSharedClusters(templates)
  assert.deepEqual(clusters.get('2001').sort(), ['2001', '2002'])
  assert.equal(clusters.has('157'), false)

  // Slight brightness shift still matches t1 cleanly
  const noisyT1 = extractDescriptor(makePatch(1, 8))
  const hit = matchTemplate(noisyT1, templates, { sharedClusters: clusters })
  assert.equal(hit.status, 'matched')
  assert.equal(hit.id, '157')
  assert(hit.score > 0.9)

  // Empty slot rejected
  assert.equal(matchTemplate(empty, templates, { sharedClusters: clusters }).status, 'empty')

  // Unrelated patch rejected
  const unrelated = extractDescriptor(makePatch(42))
  assert.equal(matchTemplate(unrelated, templates, { sharedClusters: clusters }).status, 'unknown')

  // Shared icon returns ambiguous instead of guessing
  const hitShared = matchTemplate(extractDescriptor(makePatch(9, 1)), templates, { sharedClusters: clusters })
  assert.equal(hitShared.status, 'ambiguous')
  assert.equal(hitShared.id, null)
  assert.deepEqual(hitShared.candidates.sort(), ['2001', '2002'])

  // Frame diff detects static vs changed
  const g1 = new Uint8Array([10, 20, 30, 40])
  const g2 = new Uint8Array([10, 21, 30, 40])
  const g3 = new Uint8Array([80, 90, 100, 110])
  assert(frameDifference(g1, g2) < 1)
  assert(frameDifference(g1, g3) > 50)
  assert(compareDescriptors(t1.desc, t1.desc).ncc > 0.999)
})

test('reconcileFrame 严格要求连续稳定、区分候选与已选，且绝不覆盖手动选择', () => {
  const tracker = createTracker()
  const baseGame = {
    chosenIds: [null, null, null, null],
    slot: 1,
    candidateIds: [],
    ownedIds: [],
    size: 3,
  }

  // 1. Hero detected on ladder page: requires STABLE_FRAMES consecutive ticks
  const obsHero = {
    hero: { status: 'matched', id: '157', score: 0.96 },
    items: [],
    chosen: [],
    candidates: null,
  }
  const tick1 = reconcileFrame(tracker, obsHero, { page: 'heroes', currentHeroId: null, game: null })
  assert.equal(tick1.autoNavHeroId, null)
  const tick2 = reconcileFrame(tracker, obsHero, { page: 'heroes', currentHeroId: null, game: null })
  assert.equal(tick2.autoNavHeroId, '157')

  // 2. Hero conflict when user is already browsing another hero (17) -> never hijacks!
  const tracker2 = createTracker()
  const stateTeemo = { page: 'hero', currentHeroId: '17', game: baseGame }
  reconcileFrame(tracker2, obsHero, stateTeemo)
  const conflict = reconcileFrame(tracker2, obsHero, stateTeemo)
  assert.equal(conflict.autoNavHeroId, null)
  assert.equal(conflict.autoPatch, null)
  assert.equal(conflict.reviews[0].kind, 'hero-conflict')
  assert.equal(conflict.reviews[0].heroId, '157')

  // 3. Candidates NEVER write to chosenIds; empty chosen slot fills cleanly; manual slot never overwritten
  const tracker3 = createTracker()
  const manualState = {
    page: 'hero',
    currentHeroId: '157',
    game: { ...baseGame, chosenIds: ['3048', null, null, null], ownedIds: ['3111'] },
    manualFlags: { itemsManual: true, candidatesManual: false, chosenSlots: new Set([0]) },
  }
  const obsFull = {
    hero: { status: 'matched', id: '157', score: 0.95 },
    items: [{ slot: 0, status: 'matched', id: '3084', score: 0.94 }],
    chosen: [
      { slot: 0, status: 'matched', id: '1058', score: 0.95 }, // conflicts with manual 3048
      { slot: 1, status: 'matched', id: '3131', score: 0.95 }, // empty slot -> safe auto-fill
      { slot: 2, status: 'ambiguous', id: null, score: 0.95, candidates: ['2001', '2002'] },
      { slot: 3, status: 'empty', id: null, score: 0 },
    ],
    candidates: {
      slotIds: ['1047', '1001', '3081'],
      candidateIds: ['1047', '1001', '3081'],
      message: 'ok',
    },
  }
  for (let k = 1; k < STABLE_FRAMES; k++) reconcileFrame(tracker3, obsFull, manualState)
  const res = reconcileFrame(tracker3, obsFull, manualState)
  // Slot 0 preserved as manual 3048; slot 1 auto-filled with 3131; candidates ONLY in candidateIds!
  assert.deepEqual(res.autoPatch.chosenIds, ['3048', '3131', null, null])
  assert.deepEqual(res.autoPatch.candidateIds, ['1047', '1001', '3081'])
  assert.equal(res.autoPatch.ownedIds, undefined) // manual items protected!
  const kinds = res.reviews.map((r) => r.kind).sort()
  assert.deepEqual(kinds, ['chosen-ambiguous', 'chosen-conflict', 'items-conflict'])
})

test('getDisplayMedia 参数强制无音频、优先窗口并排除整屏与当前标签页', () => {
  const opts = buildDisplayMediaOptions()
  assert.equal(opts.audio, false)
  assert.equal(opts.video.displaySurface, 'window')
  assert.equal(opts.selfBrowserSurface, 'exclude')
  assert.equal(opts.monitorTypeSurfaces, 'exclude')
  assert.equal(opts.preferCurrentTab, false)
})

test('未见本人头像、头像冲突或置信不足，禁止更新当前英雄及带入上一帧状态', () => {
  const app = {
    page: 'hero',
    currentHeroId: '157',
    game: { chosenIds: [null, null, null, null], ownedIds: [], candidateIds: [] },
  }
  const matched = { status: 'matched', id: '157' }
  const observed = {
    hero: matched,
    items: [{ status: 'matched', id: '3084' }],
    chosen: [{ status: 'matched', id: '1047' }],
    candidates: { candidateIds: ['1001', '1225', '1058'], slotIds: ['1001', '1225', '1058'] },
  }
  for (const other of [
    { status: 'empty' },
    { status: 'disabled' },
    { status: 'uncertain', id: '157' },
    { status: 'matched', id: '17' },
  ]) {
    const tracker = createTracker()
    assert.equal(reconcileFrame(tracker, observed, app).autoPatch, null)
    for (let i = 0; i < 3; i++)
      assert.equal(reconcileFrame(tracker, { ...observed, hero: other }, app).autoPatch, null)
    assert.equal(reconcileFrame(tracker, observed, app).autoPatch, null)
    assert.deepEqual(reconcileFrame(tracker, observed, app).autoPatch.chosenIds, ['1047', null, null, null])
  }
})

test('相同 OCR 请求无法反复累积稳定次数，手动存档和部分物品仅供核对', () => {
  const app = {
    page: 'hero',
    currentHeroId: '157',
    game: {
      chosenIds: [null, null, null, null],
      ownedIds: ['3111', '3084'],
      candidateIds: ['1058', '1001', '1047'],
    },
  }
  const tracker = createTracker()
  const frame = {
    hero: { status: 'matched', id: '157' },
    chosen: [],
    items: [{ status: 'matched', id: '3111' }],
    candidates: { id: 1, slotIds: ['1001', '1225', '1058'], candidateIds: ['1001', '1225', '1058'] },
  }
  for (let i = 0; i < 4; i++) {
    const result = reconcileFrame(tracker, frame, app)
    assert.equal(result.autoPatch, null)
    assert(!result.reviews.some((r) => r.kind.startsWith('candidates')))
  }
  const next = reconcileFrame(tracker, { ...frame, candidates: { ...frame.candidates, id: 2 } }, app)
  assert.equal(next.autoPatch, null)
  assert.deepEqual(
    next.reviews.map((r) => r.kind),
    ['items-conflict', 'candidates-conflict'],
  )
})

test('共用图标由用户核对，忽略后不重复提示；撤销清空的格子不会自动填回', () => {
  const app = {
    page: 'hero',
    currentHeroId: '157',
    game: { chosenIds: [null, null, null, null], ownedIds: [], candidateIds: [] },
    manualFlags: { chosenSlots: new Set([1]) },
  }
  const tracker = createTracker()
  const obs = {
    hero: { status: 'matched', id: '157' },
    chosen: [
      { status: 'ambiguous', candidates: ['3049', '3131'] },
      { status: 'matched', id: '1058' },
    ],
  }
  const first = reconcileFrame(tracker, obs, app)
  assert.equal(first.reviews[0].kind, 'chosen-ambiguous')
  tracker.ignored.add(first.reviews[0].sig)
  const next = reconcileFrame(tracker, obs, app)
  assert.deepEqual(
    next.reviews.map((r) => r.kind),
    ['chosen-conflict'],
  )
  assert.equal(next.autoPatch, null)
})
