import { InferenceSession, Tensor, env } from './vendor/ort.wasm.min.mjs'
import { textBoxes, titleRows, matchTitle, summarize } from './cards.mjs'

env.wasm.numThreads = 1
env.wasm.wasmPaths = new URL('./vendor/', import.meta.url).href
env.logLevel = 'error'

async function localFile(name) {
  const response = await fetch('./vendor/' + name, { mode: 'same-origin', credentials: 'omit', redirect: 'error' })
  if (!response.ok) throw new Error('OCR asset unavailable')
  return response
}

async function model(name) {
  const bytes = await (await localFile(name + '.onnx')).arrayBuffer()
  return InferenceSession.create(bytes, { executionProviders: ['wasm'] })
}

function pixels(bitmap, width, height, x = 0, y = 0, w = bitmap.width, h = bitmap.height) {
  const canvas = new OffscreenCanvas(width, height)
  const ctx = canvas.getContext('2d', { alpha: false, willReadFrequently: true })
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(bitmap, x, y, w, h, 0, 0, width, height)
  return ctx.getImageData(0, 0, width, height).data
}

async function run(session, data, width, height) {
  const tensor = new Tensor('float32', data, [1, 3, height, width])
  const output = await session.run({ [session.inputNames[0]]: tensor })
  return output[session.outputNames[0]]
}

async function detect(bitmap, session) {
  const scale = Math.min(2, 1216 / Math.max(bitmap.width, bitmap.height))
  const side = n => Math.max(32, Math.round(n * scale / 32) * 32)
  const width = side(bitmap.width), height = side(bitmap.height)
  const rgba = pixels(bitmap, width, height)
  const n = width * height
  const data = new Float32Array(n * 3)
  for (let i = 0; i < n; i++) {
    data[i] = (rgba[i * 4 + 2] / 255 - 0.485) / 0.229
    data[i + n] = (rgba[i * 4 + 1] / 255 - 0.456) / 0.224
    data[i + 2 * n] = (rgba[i * 4] / 255 - 0.406) / 0.225
  }
  const detected = await run(session, data, width, height)
  return { width, height, rows: titleRows(textBoxes(detected.data, width, height), width, height) }
}

async function readTitle(bitmap, session, alphabet, box, frame) {
  const margin = 0.8 * box.w * box.h / (box.w + box.h)
  const sx = bitmap.width / frame.width, sy = bitmap.height / frame.height
  const w = (box.w + margin * 2) * sx, h = (box.h + margin * 2) * sy
  const width = Math.min(512, Math.max(48, Math.round(w / h * 48)))
  const rgba = pixels(bitmap, width, 48, box.x * sx - w / 2, box.y * sy - h / 2, w, h)
  // The dynamic-width CTC model needs only a short blank suffix after the title.
  const pitch = Math.max(96, Math.ceil(width / 8) * 8 + 16)
  const plane = pitch * 48
  const data = new Float32Array(plane * 3)
  for (let y = 0; y < 48; ++y) {
    for (let x = 0; x < width; ++x) {
      const i = (y * width + x) * 4, j = y * pitch + x
      data[j] = rgba[i + 2] / 127.5 - 1
      data[j + plane] = rgba[i + 1] / 127.5 - 1
      data[j + plane * 2] = rgba[i] / 127.5 - 1
    }
  }
  const result = await run(session, data, pitch, 48)
  const [, steps, size] = result.dims
  if (size !== alphabet.length) throw new Error('OCR vocabulary mismatch')
  // CTC decoding. A blank separates repeated characters in the same title.
  let last = 0, text = '', sum = 0, count = 0
  for (let t = 0; t < steps; ++t) {
    const offset = t * size
    let best = 0
    for (let i = 1; i < size; ++i) {
      if (result.data[offset + i] > result.data[offset + best]) best = i
    }
    if (best !== 0 && best !== last) {
      text += alphabet[best]
      sum += result.data[offset + best]
      count++
    }
    last = best
  }
  return { text, confidence: count ? sum / count : 0 }
}

let cached = null
let loading = null

function getCachedModels() {
  if (cached) return Promise.resolve(cached)
  if (!loading) loading = (async () => {
    // Complete the shared WASM runtime initialization before opening the second session.
    const detector = await model('det')
    const [reader, dictionary] = await Promise.all([model('rec'), localFile('ppocr_keys_v1.txt')])
    const alphabet = ['', ...(await dictionary.text()).trimEnd().split(/\r?\n/), ' ']
    cached = { detector, reader, alphabet }
    return cached
  })().finally(() => { loading = null })
  return loading
}

async function releaseCachedModels() {
  if (!cached) return
  const current = cached
  cached = null
  await Promise.allSettled([current.detector.release(), current.reader.release()])
}

async function scanWithModels(bitmap, names, detector, reader, alphabet) {
  const frame = await detect(bitmap, detector)
  if (!frame.rows.length) return summarize([])
  const known = new Map()
  let best = summarize([])
  for (const row of frame.rows) {
    for (const box of row) {
      if (!known.has(box)) known.set(box, matchTitle(await readTitle(bitmap, reader, alphabet, box, frame), names))
    }
    const result = summarize(row.map(box => known.get(box)))
    if (result.candidateIds.length > best.candidateIds.length) best = result
    if (best.candidateIds.length >= 3) break
  }
  return best
}

async function scan(bitmap, names) {
  const detector = await model('det')
  const frame = await detect(bitmap, detector)
  await detector.release()
  if (!frame.rows.length) return summarize([])
  const [reader, dictionary] = await Promise.all([model('rec'), localFile('ppocr_keys_v1.txt')])
  const alphabet = ['', ...(await dictionary.text()).trimEnd().split(/\r?\n/), ' ']
  const known = new Map()
  let best = summarize([])
  for (const row of frame.rows) {
    for (const box of row) {
      if (!known.has(box)) known.set(box, matchTitle(await readTitle(bitmap, reader, alphabet, box, frame), names))
    }
    const result = summarize(row.map(box => known.get(box)))
    if (result.candidateIds.length > best.candidateIds.length) best = result
    if (best.candidateIds.length >= 3) break
  }
  await reader.release()
  return best
}

self.onmessage = async ({ data }) => {
  if (data?.mode === 'warmup') {
    await getCachedModels().catch(() => {})
    return
  }
  if (data?.mode === 'dispose') {
    await releaseCachedModels()
    return
  }
  if (data?.mode === 'frame') {
    const { id, bitmap, names } = data
    try {
      if (!bitmap || bitmap.width * bitmap.height > 40000000 || bitmap.width < 180 || bitmap.height < 16) {
        self.postMessage({ id, candidateIds: [], message: '候选区域尺寸不足，跳过本次识别。' })
        return
      }
      const { detector, reader, alphabet } = await getCachedModels()
      const result = await scanWithModels(bitmap, names, detector, reader, alphabet)
      self.postMessage({ id, ...result })
    } catch {
      self.postMessage({ id, failed: true, candidateIds: [], message: '本地候选识别失败，请检查模型文件或手动选择。' })
    } finally {
      bitmap?.close()
    }
    return
  }
  const { file, names } = data
  let bitmap
  try {
    bitmap = await createImageBitmap(file)
    if (bitmap.width * bitmap.height > 40000000 || bitmap.width < 180 || bitmap.height < 16) {
      self.postMessage({ candidateIds: [], message: '请裁剪出一排完整、清晰的中文卡名后重试。' })
      return
    }
    self.postMessage(await scan(bitmap, names))
  } catch {
    self.postMessage({ candidateIds: [], message: '无法在本机识别，请检查图片和本地模型文件，或改为手动选择。' })
  } finally {
    bitmap?.close()
  }
}
