import assert from 'node:assert/strict'
import { lstatSync, readFileSync, readdirSync } from 'node:fs'
import { createHash } from 'node:crypto'

export function checkAssets(root) {
  const bytes = name => readFileSync(root + '/' + name)
  const json = name => JSON.parse(bytes(name))
  const expected = new Set([
    'index.html', '404.html', 'star.svg', 'tft/index.html', 'tft/star.svg', '_headers',
    'licenses.txt', 'data/catalog.json', 'data/augments.json', 'data/sources.json',
    'recognition/worker.mjs', 'recognition/cards.mjs', 'recognition/icons.json', 'recognition/NOTICE.txt',
    'recognition/vendor/ort.wasm.min.mjs', 'recognition/vendor/ort-wasm-simd-threaded.mjs',
    'recognition/vendor/ort-wasm-simd-threaded.wasm', 'recognition/vendor/ppocr_keys_v1.txt',
    'recognition/vendor/Apache-2.0.txt', 'recognition/vendor/ONNX-LICENSE.txt',
    'recognition/vendor/ONNX-ThirdPartyNotices.txt', 'recognition/vendor/rec.onnx', 'recognition/vendor/det.onnx',
  ])
  for (const file of ['rec.onnx', 'det.onnx', 'ppocr_keys_v1.txt']) {
    const sha = createHash('sha256').update(bytes('recognition/vendor/' + file)).digest('hex')
    assert(bytes('recognition/NOTICE.txt').includes(sha), file)
  }
  assert(WebAssembly.validate(bytes('recognition/vendor/ort-wasm-simd-threaded.wasm')))
  for (const base of ['', 'tft/']) {
    for (const [, path] of bytes(base + 'index.html').toString().matchAll(/(?:href|src)="([^"]+)"/g)) {
      assert(path.startsWith(base ? './' : '/'))
      const file = path.replace(/^\.?\//, '')
      assert(/^(?:star\.svg|assets\/[\w-]+\.(?:js|css))$/.test(file))
      expected.add(base + file)
    }
  }
  const { heroes, items, augments, spells, meta } = json('data/catalog.json')
  const icons = json('recognition/icons.json')
  for (const { icon } of [...heroes, ...items, ...augments, ...spells]) {
    assert(/^\/data\/icons\/(items|augments|spells|heroes)\/\d+\.webp$/.test(icon))
    expected.add(icon.slice(1))
    if (!icon.includes('/spells/')) assert(icons[icon] === bytes(icon.slice(1)).toString('base64'), icon)
  }
  for (const { id } of heroes) {
    const file = 'hero-insights/' + id + '.json'
    expected.add(file)
    expected.add('data/heroes/' + id + '.json')
    const row = json(file)
    assert.equal(row.heroId, id)
    assert.equal(row.patch, meta.patch)
    assert.equal(row.sourceUrl, 'https://veyra-assist.com/#/hero/' + id)
    for (const { icon } of row.extraAugments) {
      assert(/^\/hero-insights\/augment-\d+\.webp$/.test(icon))
      expected.add(icon.slice(1))
    }
  }
  const hosts = new Set(['game.gtimg.cn', 'ddragon.leagueoflegends.com', 'op.gg', 'lum.gg', 'teamfighttactics.leagueoflegends.com'])
  for (const group of ['guides', 'reference']) {
    const file = 'tft/data/' + group + '.json'
    expected.add(file)
    JSON.parse(bytes(file), (key, value) => {
      if (typeof value !== 'string') return value
      if (/https?:\/\//i.test(value)) {
        const url = new URL(value)
        assert(url.protocol === 'https:' && hosts.has(url.host) && !url.search && !url.username && !url.password, file)
      }
      if (value.startsWith('data/')) {
        assert(value.startsWith('data/' + group + '/') && !value.includes('..'))
        assert(/^data\/[\p{L}\p{N}_.+\/ -]+\.(png|webp)$/u.test(value))
        expected.add('tft/' + value)
      }
      return value
    })
  }
  let total = 0, count = 0, largest = { bytes: 0 }
  const files = readdirSync(root, { recursive: true })
  for (const name of files) {
    const stat = lstatSync(root + '/' + name)
    if (stat.isDirectory()) continue
    assert(stat.isFile() && stat.size > 0 && stat.size <= 25 * 1024 ** 2, name)
    assert(expected.delete(name), '未声明的发布文件 ' + name)
    if (/\.(?:html|json|js|mjs|svg|css|txt)$/.test(name)) {
      assert(!/(?:\/(?:Users|home)\/[\w.-]+\/|file:\/\/\/|\/api\/|liveclientdata|(?:127\.0\.0\.1|localhost):\d+|[?&](?:access_token|sign|password|token)=|github_pat_|gh[opsu]_[a-z0-9]{30,})/i.test(bytes(name).toString()), name)
    }
    count++
    total += stat.size
    if (stat.size > largest.bytes) largest = { name, bytes: stat.size }
  }
  assert.equal(expected.size, 0, '缺少文件 ' + [...expected].join(', '))
  assert(count <= 20000)
  console.log('已通过静态文件校验', { count, bytes: total, largest })
}
