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
      let queue = Promise.resolve()
      server.middlewares.use('/__admin/catalog', async (req, res) => {
        try {
          if (req.method === 'GET') return reply(res, 200, await readFile(file, 'utf8'), 'application/json')
          if (req.method !== 'POST') return reply(res, 405, 'GET か POST だけ受け付けます')
          // この端末からだけ受け付ける(--host で LAN に出しても、ほかの端末からは書き換えられない)。
          // さらに、開いている別のサイトから localhost に送られて書き換えられるのも防ぐ
          if (!isLoopback(req) || !isSameOrigin(req)) return reply(res, 403, 'この端末の開発サーバーのページからだけ保存できます')

          // base は管理画面が読み込んだときの中身。そのあとファイルが変わっていたら(pull など)、上書きしない
          let input: { base?: unknown; catalog?: unknown }
          try {
            input = JSON.parse(await readBody(req))
          } catch (error) {
            return reply(res, 400, error instanceof Error ? error.message : String(error))
          }
          if (typeof input?.base !== 'string') return reply(res, 400, 'base(読み込んだときの中身)がありません')
          // 比べてから書くまでに別の保存が割り込むと、片方の変更が黙って消える。保存は 1 つずつ順に行う
          const run = queue.then(() => save(input.base as string, input.catalog, res))
          queue = run.catch(() => {})
          await run
        } catch (error) {
          reply(res, 500, error instanceof Error ? error.message : String(error))
        }
      })

      async function save(base: string, catalog: unknown, res: ServerResponse) {
        if (base !== (await readFile(file, 'utf8'))) {
          return reply(res, 409, 'ファイルが外で変わっています。再読み込みしてください(いまの編集は失われます)')
        }
        // アプリと同じ確認を通す。src は tsconfig の設定が違うので、型ごと import せず vite 経由で読み込む
        const { parseCatalog } = (await server.ssrLoadModule('/src/infrastructure/catalog.ts')) as {
          parseCatalog: (json: unknown) => unknown
        }
        let parsed: unknown
        try {
          parsed = parseCatalog(catalog)
        } catch (error) {
          return reply(res, 400, error instanceof Error ? error.message : String(error))
        }
        const content = JSON.stringify(parsed, null, 2) + '\n'
        await writeFile(file, content)
        // 書いた中身を返し、次の保存の base にしてもらう
        reply(res, 200, content, 'application/json')
      }
    },
  }
}

function isLoopback(req: IncomingMessage) {
  return ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(req.socket.remoteAddress ?? '')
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
