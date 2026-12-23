/** Máy chủ thử nghiệm mô phỏng GitHub Pages: đúng base path, chuyển hướng thêm "/", trả 404.html với mã 404. */
import { createReadStream, existsSync, readFileSync, statSync } from 'node:fs'
import { createServer } from 'node:http'
import { extname, join, normalize } from 'node:path'

const port = Number(process.env.PORT ?? 4173)
const base = /(?:src|href)="(\/[^"]*?)assets\//.exec(readFileSync('dist/index.html', 'utf8'))?.[1] ?? '/'
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.woff': 'font/woff', '.json': 'application/json' }
createServer((req, res) => {
  const { pathname, search } = new URL(req.url, 'http://x')
  const path = decodeURIComponent(pathname)
  const send = (file, code = 200) => {
    res.writeHead(code, { 'content-type': types[extname(file)] ?? 'application/octet-stream' })
    createReadStream(file).pipe(res)
  }
  const missing = () => send('dist/404.html', 404)
  if (`${path}/` === base) return res.writeHead(301, { location: base }).end()
  if (!path.startsWith(base)) return res.writeHead(404).end('Ngoài phạm vi website')
  const file = join('dist', normalize(`/${path.slice(base.length)}`))
  if (!existsSync(file)) return missing()
  if (!statSync(file).isDirectory()) return send(file)
  if (!path.endsWith('/')) return res.writeHead(301, { location: `${path}/${search}` }).end()
  const index = join(file, 'index.html')
  return existsSync(index) ? send(index) : missing()
}).listen(port, () => console.log(`Mở http://localhost:${port}${base}`))
