// Local perceptual icon matching and frame-change detection.
// Pure in-memory image processing; zero external network requests.

export const PATCH_SIZE = 16
export const DIFF_W = 320
export const DIFF_H = 128

export function extractDescriptor(rgba, size = PATCH_SIZE) {
  const count = size * size
  if (!rgba || rgba.length < count * 4) {
    return {
      isEmpty: true,
      meanLuma: 0,
      stdLuma: 0,
      meanChroma: 0,
      vec: new Float32Array(0),
      raw: new Uint8Array(0),
    }
  }
  const raw = new Uint8Array(count * 3)
  const vec = new Float32Array(count * 3)
  let sumR = 0,
    sumG = 0,
    sumB = 0,
    sumL = 0,
    sumL2 = 0,
    sumChroma = 0

  for (let i = 0; i < count; i++) {
    const r = rgba[i * 4]
    const g = rgba[i * 4 + 1]
    const b = rgba[i * 4 + 2]
    const j = i * 3
    raw[j] = r
    raw[j + 1] = g
    raw[j + 2] = b
    sumR += r
    sumG += g
    sumB += b
    const luma = 0.299 * r + 0.587 * g + 0.114 * b
    sumL += luma
    sumL2 += luma * luma
    const hi = r > g ? (r > b ? r : b) : g > b ? g : b
    const lo = r < g ? (r < b ? r : b) : g < b ? g : b
    sumChroma += hi - lo
  }

  const meanR = sumR / count
  const meanG = sumG / count
  const meanB = sumB / count
  const meanLuma = sumL / count
  const variance = Math.max(0, sumL2 / count - meanLuma * meanLuma)
  const stdLuma = Math.sqrt(variance)
  const meanChroma = sumChroma / count

  // Reject solid / empty dark HUD slots before matching templates.
  if (stdLuma < 11 || (meanLuma < 18 && meanChroma < 10)) {
    return { isEmpty: true, meanLuma, stdLuma, meanChroma, vec, raw }
  }

  let norm2 = 0
  for (let i = 0; i < count; i++) {
    const j = i * 3
    const dr = raw[j] - meanR
    const dg = raw[j + 1] - meanG
    const db = raw[j + 2] - meanB
    vec[j] = dr
    vec[j + 1] = dg
    vec[j + 2] = db
    norm2 += dr * dr + dg * dg + db * db
  }
  const inv = norm2 > 1e-6 ? 1 / Math.sqrt(norm2) : 0
  for (let i = 0; i < vec.length; i++) vec[i] *= inv

  return { isEmpty: false, meanLuma, stdLuma, meanChroma, vec, raw }
}

export function compareDescriptors(a, b) {
  if (!a || !b || a.isEmpty || b.isEmpty || a.vec.length !== b.vec.length || !a.vec.length) {
    return { ncc: -1, mae: 255, score: -1 }
  }
  let dot = 0
  let absDiff = 0
  const len = a.vec.length
  for (let i = 0; i < len; i++) {
    dot += a.vec[i] * b.vec[i]
    absDiff += Math.abs(a.raw[i] - b.raw[i])
  }
  const mae = absDiff / len
  // Combine zero-mean RGB NCC with a gentle penalty for large absolute color/luma drift.
  const score = dot - Math.max(0, mae - 36) / 220
  return { ncc: dot, mae, score }
}

export function findSharedClusters(templates) {
  const clusters = new Map()
  for (let i = 0; i < templates.length; i++) {
    const a = templates[i]
    for (let j = i + 1; j < templates.length; j++) {
      const b = templates[j]
      if (Math.abs(a.desc.meanLuma - b.desc.meanLuma) > 11) continue
      const { ncc, mae } = compareDescriptors(a.desc, b.desc)
      if (ncc < 0.985 || mae > 6) continue
      if (!clusters.has(a.id)) clusters.set(a.id, [a.id])
      if (!clusters.has(b.id)) clusters.set(b.id, [b.id])
      clusters.get(a.id).push(b.id)
      clusters.get(b.id).push(a.id)
    }
  }
  return clusters
}

export function matchTemplate(patchDesc, templates, options = {}) {
  const { minScore = 0.78, minMargin = 0.055, sharedMargin = 0.02, sharedClusters = null } = options
  if (!patchDesc || patchDesc.isEmpty) {
    return { status: 'empty', id: null, score: 0, margin: 0, candidates: [] }
  }
  let best = null
  let second = null
  const ranked = []
  for (const tpl of templates) {
    const { score, ncc, mae } = compareDescriptors(patchDesc, tpl.desc)
    if (!best || score > best.score) {
      second = best
      best = { id: tpl.id, score, ncc, mae }
    } else if (!second || score > second.score) {
      second = { id: tpl.id, score, ncc, mae }
    }
    if (score >= minScore - 0.04) ranked.push({ id: tpl.id, score })
  }
  if (!best || best.score < minScore) {
    return { status: 'unknown', id: null, score: best?.score ?? 0, margin: 0, candidates: [] }
  }

  // If the best-matching icon belongs to a shared-artwork group (e.g. multiple augments sharing one icon),
  // never guess which card it is — return ambiguous with all group members for user confirmation.
  const cluster = sharedClusters?.get(best.id)
  if (cluster && cluster.length > 1) {
    return { status: 'ambiguous', id: null, score: best.score, margin: 0, candidates: cluster }
  }

  const nearTies = ranked
    .filter((r) => best.score - r.score <= sharedMargin)
    .sort((a, b) => b.score - a.score)
  if (nearTies.length > 1) {
    return {
      status: 'ambiguous',
      id: null,
      score: best.score,
      margin: best.score - nearTies[1].score,
      candidates: nearTies.slice(0, 4).map((r) => r.id),
    }
  }

  const margin = second ? best.score - second.score : 1
  if (margin < minMargin) {
    return {
      status: 'uncertain',
      id: best.id,
      score: best.score,
      margin,
      candidates: [best.id, second.id],
    }
  }
  return { status: 'matched', id: best.id, score: best.score, margin, candidates: [best.id] }
}

export function frameDifference(prevRgb, currRgb) {
  if (!prevRgb || !currRgb || prevRgb.length !== currRgb.length || !currRgb.length) return 255
  let sum = 0
  for (let i = 0; i < currRgb.length; i++) sum += Math.abs(prevRgb[i] - currRgb[i])
  return sum / currRgb.length
}

// Compare bright strokes, not the changing dark scenery behind the choice panel.
export function titleMask(rgba) {
  const mask = new Uint8Array(rgba.length / 4)
  for (let i = 0, j = 0; i < rgba.length; i += 4, j++) {
    if (rgba[i] >= 156 && rgba[i + 1] >= 150 && rgba[i + 2] >= 116) mask[j] = 255
  }
  return mask
}

export function extractDiffGrid(source, rect, canvas, ctx) {
  if (canvas.width !== DIFF_W) canvas.width = DIFF_W
  if (canvas.height !== DIFF_H) canvas.height = DIFF_H
  ctx.imageSmoothingQuality = 'low'
  if (rect) {
    ctx.drawImage(source, rect.x, rect.y, rect.w, rect.h, 0, 0, DIFF_W, DIFF_H)
  } else {
    ctx.drawImage(source, 0, 0, DIFF_W, DIFF_H)
  }
  return titleMask(ctx.getImageData(0, 0, DIFF_W, DIFF_H).data)
}

export function sampleRectDescriptor(source, rect, canvas, ctx, innerCrop = 0.72) {
  const padX = rect.w * ((1 - innerCrop) / 2)
  const padY = rect.h * ((1 - innerCrop) / 2)
  const sx = rect.x + padX
  const sy = rect.y + padY
  const sw = Math.max(1, rect.w - padX * 2)
  const sh = Math.max(1, rect.h - padY * 2)
  if (canvas.width !== PATCH_SIZE) canvas.width = PATCH_SIZE
  if (canvas.height !== PATCH_SIZE) canvas.height = PATCH_SIZE
  ctx.imageSmoothingQuality = 'high'
  ctx.clearRect(0, 0, PATCH_SIZE, PATCH_SIZE)
  ctx.drawImage(source, sx, sy, sw, sh, 0, 0, PATCH_SIZE, PATCH_SIZE)
  return extractDescriptor(ctx.getImageData(0, 0, PATCH_SIZE, PATCH_SIZE).data, PATCH_SIZE)
}

export async function buildIconIndex(catalog, signal) {
  const scratch = document.createElement('canvas')
  scratch.width = PATCH_SIZE
  scratch.height = PATCH_SIZE
  const ctx = scratch.getContext('2d', { willReadFrequently: true })

  const options = { mode: 'same-origin', credentials: 'omit', signal }
  let icons
  if (import.meta.env?.PROD) {
    try {
      const response = await fetch('/recognition/icons.json', options)
      if (response.ok) icons = await response.json()
    } catch (error) {
      if (signal?.aborted) throw error
    }
  }

  async function loadGroup(entries, innerCrop, keepArtwork = false) {
    const out = []
    let cursor = 0
    const workers = Array.from({ length: 12 }, async () => {
      while (cursor < entries.length) {
        if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')
        const entry = entries[cursor++]
        if (!entry?.icon) continue
        let bitmap
        try {
          let blob
          if (icons?.[entry.icon]) {
            const bytes = Uint8Array.from(atob(icons[entry.icon]), (ch) => ch.charCodeAt(0))
            blob = new Blob([bytes], { type: 'image/webp' })
          } else {
            const res = await fetch(entry.icon, options)
            if (!res.ok) continue
            blob = await res.blob()
          }
          if (signal?.aborted) throw new DOMException('Aborted', 'AbortError')
          bitmap = await createImageBitmap(blob)
          if (keepArtwork) {
            out.push({ id: String(entry.id), bitmap })
            bitmap = null
            continue
          }
          const rect = { x: 0, y: 0, w: bitmap.width, h: bitmap.height }
          const desc = sampleRectDescriptor(bitmap, rect, scratch, ctx, innerCrop)
          if (!desc.isEmpty) out.push({ id: String(entry.id), desc })
        } catch (err) {
          if (err?.name === 'AbortError' || signal?.aborted) throw err
        } finally {
          bitmap?.close()
        }
      }
    })
    await Promise.all(workers)
    return out
  }

  const shopItems = catalog.items.filter(
    (item) =>
      ['item', 'boots', 'starter'].includes(item.kind) ||
      (!item.tags?.includes('Consumable') && !item.tags?.includes('Trinket')),
  )
  const [heroes, items, artwork] = await Promise.all([
    loadGroup(catalog.heroes, 0.72),
    loadGroup(shopItems, 0.72),
    loadGroup(catalog.augments, 0.72, true),
  ])
  icons = null
  // Transparent artwork must be composited at HUD scale before the inner crop.
  // Sampling straight-alpha pixels directly produces a different colour and edge profile.
  const slot = document.createElement('canvas')
  const paint = slot.getContext('2d', { willReadFrequently: true })
  let cache
  function forSlot(size) {
    size = Math.min(144, size)
    if (cache?.size === size) return cache
    slot.width = slot.height = size
    const rect = { x: 0, y: 0, w: size, h: size }
    const augments = artwork
      .map(({ id, bitmap }) => {
        paint.fillStyle = '#0c1018'
        paint.fillRect(0, 0, size, size)
        paint.drawImage(bitmap, 0, 0, size, size)
        return { id, desc: sampleRectDescriptor(slot, rect, scratch, ctx) }
      })
      .filter(({ desc }) => !desc.isEmpty)
    cache = { size, augments, sharedClusters: findSharedClusters(augments) }
    return cache
  }
  return { heroes, items, forSlot, dispose: () => artwork.forEach(({ bitmap }) => bitmap.close()) }
}
