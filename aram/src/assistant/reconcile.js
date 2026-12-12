// Deterministic temporal stability & conflict reconciliation for live window recognition.
// Guarantees:
// 1. High-confidence detections must remain stable across STABLE_FRAMES before auto-applying.
// 2. Candidates NEVER overwrite chosen augments.
// 3. Manual user selections are NEVER silently overwritten; conflicts surface as review items.
// 4. Shared-icon/ambiguous or partial detections surface as review items rather than guessing.

export const STABLE_FRAMES = 2

export function createTracker() {
  return {
    hero: { id: null, streak: 0 },
    items: { key: '', ids: [], streak: 0 },
    chosen: [0, 1, 2, 3].map(() => ({ id: null, streak: 0 })),
    candidates: { key: '', slotIds: [], candidateIds: [], streak: 0 },
    ignored: new Set(),
    lastAppliedCandidatesKey: '',
    lastAppliedItemsKey: '',
  }
}

function advanceStreak(slot, key, value = null) {
  if (!key) {
    slot.id = null
    slot.key = ''
    slot.streak = 0
    return 0
  }
  if (slot.key === key || slot.id === key) {
    slot.streak += 1
  } else {
    slot.id = key
    slot.key = key
    slot.streak = 1
  }
  if (value !== null) slot.value = value
  return slot.streak
}

export function reconcileFrame(tracker, observation, appState) {
  const { page, currentHeroId, game, manualFlags = {} } = appState
  const manualChosen = manualFlags.chosenSlots instanceof Set ? manualFlags.chosenSlots : new Set()
  const reviews = []
  const autoSummary = []
  let autoNavHeroId = null
  const patchChanges = {}

  // 1. Hero portrait reconciliation
  const onHero = page === 'hero' && Boolean(currentHeroId)
  let heroMatchesCurrent = false
  const heroObs = observation.hero
  if (heroObs?.status === 'matched' && heroObs.id) {
    const streak = advanceStreak(tracker.hero, heroObs.id)
    heroMatchesCurrent = onHero && currentHeroId === heroObs.id
    if (streak >= STABLE_FRAMES) {
      if (page !== 'hero' || !currentHeroId) {
        if (!tracker.ignored.has('hero:' + heroObs.id)) {
          autoNavHeroId = heroObs.id
          heroMatchesCurrent = true
          autoSummary.push('识别本人英雄')
        }
      } else if (heroObs.id !== currentHeroId) {
        heroMatchesCurrent = false
        const sig = 'hero:' + heroObs.id
        if (!tracker.ignored.has(sig)) {
          reviews.push({
            sig,
            kind: 'hero-conflict',
            heroId: heroObs.id,
            score: heroObs.score,
          })
        }
      } else {
        heroMatchesCurrent = true
      }
    }
  } else if (heroObs?.status === 'uncertain' && heroObs.id) {
    tracker.hero = { id: null, streak: 0 }
    const sig = 'hero-uncertain:' + heroObs.id
    if (!tracker.ignored.has(sig) && heroObs.id !== currentHeroId) {
      reviews.push({
        sig,
        kind: 'hero-uncertain',
        heroId: heroObs.id,
        candidates: heroObs.candidates,
        score: heroObs.score,
      })
    }
  } else {
    tracker.hero = { id: null, streak: 0 }
  }

  // Only apply hero-scoped items / chosen augments / candidates when we are on a matching hero page.
  if (!heroMatchesCurrent || !game) {
    tracker.chosen = createTracker().chosen
    tracker.items = { key: '', streak: 0 }
    tracker.candidates = { key: '', streak: 0 }
    return { autoNavHeroId, autoPatch: null, autoSummary, reviews }
  }

  // 2. Chosen augments (4 self-HUD slots — strictly separate from candidate overlay!)
  const nextChosen = [...game.chosenIds]
  let chosenChanged = false
  for (let i = 0; i < 4; i++) {
    const slotObs = observation.chosen?.[i]
    if (!slotObs || slotObs.status === 'empty') {
      tracker.chosen[i] = { id: null, streak: 0 }
      continue
    }
    if (['ambiguous', 'uncertain'].includes(slotObs.status) && slotObs.candidates?.length) {
      tracker.chosen[i] = { id: null, streak: 0 }
      const sig = 'chosen-ambiguous:' + i + ':' + slotObs.candidates.join(',')
      if (!nextChosen[i] && !tracker.ignored.has(sig)) {
        reviews.push({
          sig,
          kind: 'chosen-ambiguous',
          slot: i + 1,
          candidates: slotObs.candidates,
          score: slotObs.score,
        })
      }
      continue
    }
    if (slotObs.status === 'matched' && slotObs.id) {
      const streak = advanceStreak(tracker.chosen[i], slotObs.id)
      if (streak < STABLE_FRAMES) continue
      const existing = nextChosen[i]
      if (existing === slotObs.id) continue
      // Avoid duplicate card already placed in another slot
      const alreadyElsewhere = nextChosen.indexOf(slotObs.id)
      if (alreadyElsewhere !== -1 && alreadyElsewhere !== i) continue
      if (!existing && !manualChosen.has(i)) {
        nextChosen[i] = slotObs.id
        chosenChanged = true
        autoSummary.push('第 ' + (i + 1) + ' 格已选海克斯')
      } else if (existing !== slotObs.id) {
        const sig = 'chosen-conflict:' + i + ':' + slotObs.id
        if (!tracker.ignored.has(sig)) {
          reviews.push({
            sig,
            kind: 'chosen-conflict',
            slot: i + 1,
            currentId: existing,
            detectedId: slotObs.id,
            score: slotObs.score,
          })
        }
      }
    } else {
      tracker.chosen[i] = { id: null, streak: 0 }
    }
  }
  if (chosenChanged) {
    patchChanges.chosenIds = nextChosen
    patchChanges.slot = nextChosen.indexOf(null) + 1 || game.slot
    patchChanges.build = ''
  }

  // 3. Owned items (6-slot self inventory grid)
  if (Array.isArray(observation.items)) {
    const detectedItems = []
    for (const slotObs of observation.items) {
      if (slotObs?.status === 'matched' && slotObs.id && !detectedItems.includes(slotObs.id)) {
        detectedItems.push(slotObs.id)
      }
    }
    const itemsKey = detectedItems.join(',')
    if (detectedItems.length > 0) {
      const streak = advanceStreak(tracker.items, itemsKey, detectedItems)
      if (streak >= STABLE_FRAMES) {
        const currentKey = game.ownedIds.join(',')
        if (itemsKey !== currentKey) {
          const lostItem = game.ownedIds.some((id) => !detectedItems.includes(id))
          if (
            manualFlags.itemsManual ||
            lostItem ||
            observation.items.some((slot) => !['matched', 'empty'].includes(slot.status))
          ) {
            const sig = 'items-conflict:' + itemsKey
            if (!tracker.ignored.has(sig)) {
              reviews.push({
                sig,
                kind: 'items-conflict',
                detectedIds: detectedItems,
              })
            }
          } else if (tracker.lastAppliedItemsKey !== itemsKey) {
            patchChanges.ownedIds = detectedItems.slice(0, 6)
            patchChanges.build = ''
            tracker.lastAppliedItemsKey = itemsKey
            autoSummary.push('已购装备 ' + detectedItems.length + ' 件')
          }
        }
      }
    } else {
      tracker.items = { key: '', ids: [], streak: 0 }
    }
  }

  // 4. Candidate selection overlay (3/4-of-1 Chinese OCR — NEVER writes to chosenIds!)
  const candObs = observation.candidates
  if (candObs && Array.isArray(candObs.slotIds) && candObs.candidateIds?.length >= 2) {
    const effectiveChosen = new Set((patchChanges.chosenIds ?? game.chosenIds).filter(Boolean))
    const cleanedSlots = candObs.slotIds.map((id) => (id && !effectiveChosen.has(id) ? id : null))
    const cleanedIds = cleanedSlots.filter(Boolean)
    const candKey = cleanedSlots.map((id) => id || '_').join(',')
    if (cleanedIds.length >= 2 && effectiveChosen.size < 4) {
      // A cached observation is useful for the preview but never counts as a second OCR pass.
      const sameScan = candObs.id != null && tracker.candidates.scanId === candObs.id
      const streak = sameScan ? tracker.candidates.streak : advanceStreak(tracker.candidates, candKey)
      tracker.candidates.scanId = candObs.id
      if (streak >= STABLE_FRAMES && tracker.candidates.key === candKey) {
        const isComplete = cleanedSlots.every(Boolean) && [3, 4].includes(cleanedSlots.length)
        const currentCandKey = game.candidateIds.join(',')
        const previouslyAutomatic =
          currentCandKey === tracker.lastAppliedCandidatesKey ||
          currentCandKey ===
            tracker.lastAppliedCandidatesKey
              .split(',')
              .filter((id) => !effectiveChosen.has(id))
              .join(',')
        if (isComplete && !manualFlags.candidatesManual && (!currentCandKey || previouslyAutomatic)) {
          if (cleanedIds.join(',') !== currentCandKey && tracker.lastAppliedCandidatesKey !== candKey) {
            patchChanges.candidateIds = cleanedIds
            patchChanges.size = cleanedSlots.length === 4 ? 4 : 3
            tracker.lastAppliedCandidatesKey = candKey
            autoSummary.push(cleanedSlots.length + ' 选一候选')
          }
        } else {
          const sig = 'candidates-review:' + candKey
          if (!tracker.ignored.has(sig) && cleanedIds.join(',') !== currentCandKey) {
            reviews.push({
              sig,
              kind: isComplete ? 'candidates-conflict' : 'candidates-partial',
              slotIds: cleanedSlots,
              candidateIds: cleanedIds,
              message: candObs.message,
            })
          }
        }
      }
    }
  } else {
    tracker.candidates = { key: '', slotIds: [], candidateIds: [], streak: 0 }
  }

  const autoPatch = Object.keys(patchChanges).length ? patchChanges : null
  return { autoNavHeroId, autoPatch, autoSummary, reviews }
}
