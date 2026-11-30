import { readFile, writeFile } from 'node:fs/promises'
import type { IncomingMessage, ServerResponse } from 'node:http'
import { resolve } from 'node:path'
import react from '@vitejs/plugin-react'
import { defineConfig, type Plugin } from 'vite'

const CATALOG_FILE = 'src/data/catalog.json'
const MAX_BODY_BYTES = 1_000_000

// 開発用の管理画面(/admin.html)から catalog.json を読み書きする。開発サーバーでだけ動き、本番には入らない
function adminCatalog(): Plugin {
  return {
    name: 'admin-catalog',
    apply: 'serve',
    configureServer(server) {
      const file = resolve(server.config.root, CATALOG_FILE)
      server.middlewares.use('/__admin/catalog', async (req, res) => {
        try {
          if (req.method === 'GET') return reply(res, 200, await readFile(file, 'utf8'), 'application/json')
          if (req.method !== 'POST') return reply(res, 405, 'GET か POST だけ受け付けます')
          // 開いている別のサイトから localhost に送られて、ファイルを書き換えられるのを防ぐ
          if (!isSameOrigin(req)) return reply(res, 403, '開発サーバーのページからだけ保存できます')

          let input: unknown
          try {
            input = JSON.parse(await readBody(req))
          } catch (error) {
            return reply(res, 400, error instanceof Error ? error.message : String(error))
          }
          // アプリと同じ確認を通す。src は tsconfig の設定が違うので、型ごと import せず vite 経由で読み込む
          const { parseCatalog } = (await server.ssrLoadModule('/src/infrastructure/catalog.ts')) as {
            parseCatalog: (json: unknown) => unknown
          }
          let catalog: unknown
          try {
            catalog = parseCatalog(input)
          } catch (error) {
            return reply(res, 400, error instanceof Error ? error.message : String(error))
          }
          await writeFile(file, JSON.stringify(catalog, null, 2) + '\n')
          reply(res, 204)
        } catch (error) {
          reply(res, 500, error instanceof Error ? error.message : String(error))
        }
      })
    },
  }
}

function isSameOrigin(req: IncomingMessage) {
  const { origin, host } = req.headers
  if (!origin || !host) return false
  try {
    return new URL(origin).host === host
  } catch {
    return false
  }
}

function readBody(req: IncomingMessage) {
  return new Promise<string>((ok, fail) => {
    let size = 0
    const chunks: Buffer[] = []
    req.on('data', (chunk: Buffer) => {
      size += chunk.length
      // 上限を超えたら捨てながら最後まで受け取り、エラーの返事を届けられるようにする
      if (size > MAX_BODY_BYTES) return fail(new Error(`データが大きすぎます(上限 ${MAX_BODY_BYTES} バイト)`))
      chunks.push(chunk)
    })
    req.on('end', () => ok(Buffer.concat(chunks).toString('utf8')))
    req.on('error', fail)
  })
}

function reply(res: ServerResponse, status: number, body = '', type = 'text/plain; charset=utf-8') {
  res.statusCode = status
  if (body) res.setHeader('Content-Type', type)
  res.end(body)
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), adminCatalog()],
  server: {
    // tailscale serve 経由(*.ts.net)のホスト名を許可する
    allowedHosts: ['.ts.net'],
  },
})
