// DB text detection gives a probability map of the inner part of each line.
// The client displays horizontal card titles, so axis-aligned bounds suffice.
export function textBoxes(probability, width, height) {
  const seen = new Uint8Array(probability.length)
  const queue = new Int32Array(probability.length)
  const boxes = []
  function visit(i) {
    if (!seen[i] && probability[i] >= 0.28) {
      seen[i] = 1
      queue[tail++] = i
    }
  }
  let tail
  for (let i = 0; i < probability.length; ++i) {
    if (seen[i] || probability[i] < 0.6) continue
    tail = 0
    visit(i)
    let left = width, top = height, right = 0, bottom = 0, sum = 0
    for (let j = 0; j < tail; ++j) {
      const pixel = queue[j]
      const x = pixel % width, y = Math.floor(pixel / width)
      left = Math.min(left, x)
      right = Math.max(right, x)
      top = Math.min(top, y)
      bottom = Math.max(bottom, y)
      sum += probability[pixel]
      if (x > 0) visit(pixel - 1)
      if (x < width - 1) visit(pixel + 1)
      if (y > 0) visit(pixel - width)
      if (y < height - 1) visit(pixel + width)
    }
    const w = right - left + 1, h = bottom - top + 1
    if (sum / tail < 0.47 || h < 4 || w < 6 || w / h < 0.6 || w / h > 25 || w > width * 0.38) continue
    boxes.push({ x: (left + right + 1) / 2, y: (top + bottom + 1) / 2, w, h })
  }
  return boxes
}

// Prefer evenly spaced, prominent titles over smaller lines of flavor text.
// Evaluate complete rows, never combine detections from different heights.
export function titleRows(boxes, width, height) {
  const rows = new Map()
  const sorted = boxes.filter(b => b.y > height * 0.05 && b.y < height * 0.95)
    .sort((a, b) => b.h - a.h).slice(0, 120).sort((a, b) => a.x - b.x)
  for (const first of sorted) {
    const row = sorted.filter(b => b.x > first.x && Math.abs(b.y - first.y) <= Math.max(b.h, first.h) * 0.85 &&
      b.h / first.h > 0.52 && b.h / first.h < 1.95)
    for (const second of row) {
      const step = second.x - first.x
      if (step < width * 0.085 || step > width * 0.4 || step < first.h * 3) continue
      const group = [first, second]
      for (let i = 2; i < 4; ++i) {
        const next = row.find(b => Math.abs(b.x - first.x - step * i) < step * 0.16)
        if (!next) break
        group.push(next)
        const offset = Math.abs((first.x + next.x) / 2 / width - 0.5)
        if (offset > 0.15 || group.some(b => b.w > step * 1.12)) continue
        const h = group.reduce((sum, b) => sum + b.h, 0) / group.length
        const score = h * (1 - offset * 2) * (1 - 0.52 * Math.abs(first.y / height - 0.44)) * group.length
        const key = group.map(b => b.x + '_' + b.y).join(',')
        rows.set(key, { boxes: [...group], score })
      }
    }
  }
  return [...rows.values()].sort((a, b) => b.score - a.score).slice(0, 8).map(row => row.boxes)
}

const normalize = s => s.normalize('NFKC').replace(/\s/g, '').toLowerCase()
const letters = s => normalize(s).replace(/[\p{P}\p{S}]/gu, '')

export function matchTitle({ text, confidence }, names) {
  const clean = letters(text)
  if (!clean || confidence < (clean.length < 3 ? 0.89 : 0.8)) return null
  const matches = names.filter(({ name }) => letters(name) === clean)
  // Some different IDs only differ by a punctuation mark. Do not guess those.
  return matches.length === 1 ? matches[0].id : null
}

export function summarize(ids) {
  const candidateIds = ids.filter(Boolean)
  if (candidateIds.length < 2 || new Set(candidateIds).size !== candidateIds.length) {
    return { candidateIds: [], message: '没有识别出一排清晰的中文卡名，请裁剪选卡区域后重试或手动选择。' }
  }
  const missing = ids.flatMap((id, i) => id ? [] : [i + 1])
  const hint = missing.length ? '第 ' + missing.join('、') + ' 张未确认，请手动补选并核对。' : '请从左到右核对后确认。'
  return { candidateIds, slotIds: ids, message: '本地识别出 ' + candidateIds.length + ' 张，' + hint }
}
