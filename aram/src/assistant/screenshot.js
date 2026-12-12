const noCards = (message) => ({ candidateIds: [], message })

// A fresh worker releases the screenshot, OCR sessions and WASM heap on completion.
export async function recognize(file, catalog) {
  if (!(file instanceof Blob) || !file.size || !/^image\/(?:png|jpeg|webp|bmp)$/i.test(file.type)) {
    return noCards('请选择 PNG、JPEG、WebP 或 BMP 格式的截图。')
  }
  if (file.size > 32 * 1024 * 1024) return noCards('图片超过 32 MB，请先裁剪到选卡区域。')
  if (!Array.isArray(catalog?.augments) || !catalog.augments.length) {
    return noCards('海克斯数据尚未加载，请稍后重试。')
  }
  const names = catalog.augments.map(({ id, name }) => ({ id: String(id), name }))
  let worker, timer
  try {
    worker = new Worker('/recognition/worker.mjs', { type: 'module' })
    return await new Promise((resolve, reject) => {
      timer = setTimeout(() => resolve(noCards('本地识别超时，请裁剪到选卡区域重试或手动选择。')), 25000)
      worker.onmessage = ({ data }) => resolve(data)
      worker.onerror = worker.onmessageerror = reject
      worker.postMessage({ file, names })
    })
  } catch {
    return noCards('本地识别未能启动，请使用新版浏览器或手动选择。')
  } finally {
    clearTimeout(timer)
    worker?.terminate()
  }
}
