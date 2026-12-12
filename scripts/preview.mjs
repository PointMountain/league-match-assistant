// 回环预览只提供 dist 文件，模拟本项目所用的 Pages 目录规范化与响应头子集。
import http from 'node:http'
import { readFileSync, createReadStream, statSync, realpathSync } from 'node:fs'
import { extname, sep } from 'node:path'

const root = realpathSync('dist')
const mime = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.json': 'application/json', '.txt': 'text/plain; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp',
}
const rules = []
for (const line of readFileSync(root + '/_headers', 'utf8').split('\n')) {
  if (!line.trim() || line.startsWith('#')) continue
  if (line.startsWith('/')) {
    const pattern = line.trim().replaceAll('.', '\\.').replaceAll('*', '.*')
    rules.push({ match: new RegExp('^' + pattern + '$'), headers: {} })
  } else {
    const colon = line.indexOf(':')
    rules.at(-1).headers[line.slice(0, colon).trim()] = line.slice(colon + 1).trim()
  }
}

const server = http.createServer((req, res) => {
  if (!['GET', 'HEAD'].includes(req.method)) return res.writeHead(405).end()
  try {
    const url = new URL(req.url, 'http://127.0.0.1')
    let path = decodeURIComponent(url.pathname)
    if (['/index.html', '/tft', '/tft/index.html'].includes(path)) {
      const to = path === '/index.html' ? '/' : '/tft/'
      return res.writeHead(308, { Location: to + url.search }).end()
    }
    for (const rule of rules) {
      if (rule.match.test(path)) {
        for (const [key, value] of Object.entries(rule.headers)) res.setHeader(key, value)
      }
    }
    if (path.endsWith('/')) path += 'index.html'
    const file = realpathSync(root + path)
    if (!file.startsWith(root + sep) || file === root + '/_headers' || !statSync(file).isFile()) {
      return res.writeHead(404).end()
    }
    if (!res.hasHeader('Content-Type')) res.setHeader('Content-Type', mime[extname(file)] || 'application/octet-stream')
    if (req.method === 'HEAD') return res.end()
    createReadStream(file).on('error', () => res.destroy()).pipe(res)
  } catch {
    res.writeHead(404, { 'Content-Type': mime['.html'] }).end(readFileSync(root + '/404.html'))
  }
})
server.listen(0, '127.0.0.1', () => {
  console.log('预览地址 http://127.0.0.1:' + server.address().port + '/#/heroes')
})
