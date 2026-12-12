// Normalized bottom-center HUD & upper-center candidate overlay layout for
// League of Legends ARAM Mayhem (KIWI). Anchored to viewport bottom-center
// and scaled by frame height so 16:9 (720p/1080p/1440p/4K) and 21:9 work consistently.

export const PRESETS = {
  standard: { label: '标准 HUD (100%)', scale: 1, offsetX: 0, offsetY: 0 },
  medium: { label: '紧凑 HUD (82%)', scale: 0.82, offsetX: 0, offsetY: 0 },
  small: { label: '小缩放 HUD (68%)', scale: 0.68, offsetX: 0, offsetY: 0 },
}

export const DEFAULT_CALIBRATION = {
  scale: 1,
  offsetX: 0,
  offsetY: 0,
  enableHero: true,
  enableItems: true,
  enableChosen: true,
  enableCandidates: true,
}

function clampRect(x, y, w, h, frameW, frameH) {
  const rx = Math.max(0, Math.min(frameW - 1, Math.round(x)))
  const ry = Math.max(0, Math.min(frameH - 1, Math.round(y)))
  const rw = Math.max(1, Math.min(frameW - rx, Math.round(w)))
  const rh = Math.max(1, Math.min(frameH - ry, Math.round(h)))
  return { x: rx, y: ry, w: rw, h: rh }
}

export function computeRegions(width, height, calibration = DEFAULT_CALIBRATION) {
  if (!Number.isFinite(width) || !Number.isFinite(height) || width < 64 || height < 64) {
    return null
  }
  const scale = Math.max(0.45, Math.min(1.4, Number(calibration?.scale) || 1))
  const offsetX = Math.max(-0.2, Math.min(0.2, Number(calibration?.offsetX) || 0))
  const offsetY = Math.max(-0.2, Math.min(0.2, Number(calibration?.offsetY) || 0))
  const unit = height * scale
  const cx = width * 0.5 + width * offsetX
  const bottom = height + height * offsetY

  // Self champion portrait (bottom-left of bottom-center HUD)
  const heroSize = unit * 0.088
  const hero = clampRect(cx - unit * 0.255, bottom - unit * 0.106, heroSize, heroSize, width, height)

  // Self chosen augments (4 small square icons to the left of self portrait, strictly self HUD)
  const augSize = unit * 0.032
  const augGap = unit * 0.006
  const chosenStartX = cx - unit * 0.42
  const chosenY = bottom - unit * 0.056
  const chosen = [0, 1, 2, 3].map((i) =>
    clampRect(chosenStartX + i * (augSize + augGap), chosenY, augSize, augSize, width, height),
  )

  // Self owned items (classic 3x2 grid on bottom-right of bottom-center HUD)
  const itemSize = unit * 0.036
  const itemGap = unit * 0.005
  const itemStartX = cx + unit * 0.148
  const itemStartY = bottom - unit * 0.096
  const items = [0, 1, 2, 3, 4, 5].map((i) => {
    const col = i % 3
    const row = Math.floor(i / 3)
    return clampRect(
      itemStartX + col * (itemSize + itemGap),
      itemStartY + row * (itemSize + itemGap),
      itemSize,
      itemSize,
      width,
      height,
    )
  })

  // Center-upper candidate augment selection overlay (completely disjoint from bottom HUD)
  const candW = Math.min(width, Math.round(height * 1.62))
  const candH = Math.round(height * 0.58)
  const candidates = clampRect((width - candW) / 2, height * 0.12, candW, candH, width, height)

  return { width, height, hero, chosen, items, candidates }
}
