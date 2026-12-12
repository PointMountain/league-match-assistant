import { build } from 'vite'
import { readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { checkAssets } from './check.mjs'

const readJSON = file => JSON.parse(readFileSync(file))
const { heroes, items, augments } = readJSON('aram/public/data/catalog.json')
// 分享链接、OCR 与存档需要先于英雄统计解析补充卡片。
const extras = new Map()
for (const { id } of heroes) {
  const { patch, extraAugments } = readJSON('aram/public/hero-insights/' + id + '.json')
  for (const card of extraAugments) {
    if (!extras.has(card.id)) extras.set(card.id, { ...card, patch, heroIds: [] })
    extras.get(card.id).heroIds.push(id)
  }
}

for (const root of ['aram', 'tft']) {
  const isTft = root === 'tft'
  await build({
    root,
    configFile: false,
    envFile: false,
    base: isTft ? './' : '/',
    define: isTft ? {} : { __EXTRA_AUGMENTS__: JSON.stringify([...extras.values()]) },
    esbuild: { jsx: 'automatic' },
    build: {
      outDir: resolve(isTft ? 'dist/tft' : 'dist'),
      emptyOutDir: true,
      rollupOptions: {
        onwarn(warning, warn) {
          if (warning.code !== 'MODULE_LEVEL_DIRECTIVE') warn(warning)
        },
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/pinyin-pro')) return 'pinyin'
            if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react'
            if (/node_modules\/(antd|@ant-design|@rc-component)\//.test(id)) return 'antd'
          },
        },
      },
    },
  })
}

// 用户同意共享后，只需一次请求即可取得 HUD 图标。
const icons = {}
for (const { icon } of [...heroes, ...items, ...augments]) {
  icons[icon] = readFileSync('dist' + icon, 'base64')
}
writeFileSync('dist/recognition/icons.json', JSON.stringify(icons))

// 即使压缩工具移除源码注释，界面仍能链接至依赖许可全文。
const notices = new Map()
for (const [dir, pkg] of Object.entries(readJSON('package-lock.json').packages)) {
  if (!dir || pkg.dev) continue
  const name = dir.replace(/^node_modules\//, '')
  const location = name === '@ant-design/icons-svg' ? 'node_modules/@ant-design/icons' : dir
  const file = readdirSync(location).find(x => /^(licen[cs]e|copying)(\.\w+)?$/i.test(x))
  const license = name === 'is-mobile'
    ? readFileSync(dir + '/README.md', 'utf8').split('## License')[1]
    : readFileSync(location + '/' + file, 'utf8')
  const body = license.trim()
  if (!notices.has(body)) notices.set(body, [])
  notices.get(body).push(name + ' ' + pkg.version)
}
writeFileSync('dist/licenses.txt', [...notices].map(([body, names]) => names.join('\n') + '\n\n' + body).join('\n\n\n') + '\n')
checkAssets('dist')
