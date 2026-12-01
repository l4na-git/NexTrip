import type { Photo } from '../../domain/model'

// 管理画面で、スポットの名前から写真の候補を探す。選んだ写真は catalog.json に保存し、アプリの表示では API を呼ばない
const WIKIPEDIA_API = 'https://ja.wikipedia.org/w/api.php'
const COMMONS_API = 'https://commons.wikimedia.org/w/api.php'
// README の「写真の取得」に合わせる(比較カードの 4:3 の枠に cover で出す)
const THUMB_WIDTH = 960
const SEARCH_LIMIT = 12
const MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp']

type ImageInfo = {
  thumburl?: string
  descriptionurl?: string
  mime?: string
  extmetadata?: Record<string, { value?: unknown } | undefined>
}

type QueryResponse = {
  error?: { info?: string }
  query?: { pages?: { title?: string; index?: number; pageimage?: string; imageinfo?: ImageInfo[] }[] }
}

// 記事の代表画像(いちばん合っていることが多いので先頭)と、Commons の検索結果を、重ならないように並べる
// 記事の画像はおまけなので、取れなくても(記事がない・ウィキペディアが落ちている)Commons の結果は出す
export async function searchPhotos(name: string): Promise<Photo[]> {
  const leadPhotos = leadImageTitle(name)
    .then((lead) => (lead ? commons({ titles: lead }) : []))
    .catch(() => [])
  const [lead, found] = await Promise.all([
    leadPhotos,
    commons({ generator: 'search', gsrnamespace: '6', gsrlimit: String(SEARCH_LIMIT), gsrsearch: name }),
  ])
  return mergePhotos(lead, found)
}

export function mergePhotos(...lists: Photo[][]): Photo[] {
  const seen = new Set<string>()
  return lists.flat().filter((p) => !seen.has(p.sourceUrl) && seen.add(p.sourceUrl))
}

async function leadImageTitle(name: string): Promise<string | null> {
  const json = await get<QueryResponse>(WIKIPEDIA_API, { prop: 'pageimages', piprop: 'name', redirects: '1', titles: name })
  const file = json.query?.pages?.[0]?.pageimage
  return file ? `File:${file}` : null
}

async function commons(params: Record<string, string>): Promise<Photo[]> {
  const json = await get<QueryResponse>(COMMONS_API, {
    ...params,
    prop: 'imageinfo',
    iiprop: 'url|extmetadata|mime',
    iiurlwidth: String(THUMB_WIDTH),
    iiextmetadatafilter: 'ObjectName|Artist|LicenseShortName|LicenseUrl',
  })
  return toPhotos(json)
}

// 検索結果は index(関連の高い順)で並べる。写真にできないものは落とす
export function toPhotos(json: QueryResponse): Photo[] {
  const pages = [...(json.query?.pages ?? [])].sort((a, b) => (a.index ?? 0) - (b.index ?? 0))
  return pages.flatMap((page) => {
    const photo = page.imageinfo?.[0] && toPhoto(page.imageinfo[0])
    return photo ? [photo] : []
  })
}

// 出典を出せないもの(作者・ライセンスが取れない)と、写真でないもの(SVG・PDF など)は候補にしない
export function toPhoto(info: ImageInfo): Photo | null {
  if (!info.thumburl || !info.descriptionurl || !MIME_TYPES.includes(info.mime ?? '')) return null
  const author = plainText(info.extmetadata?.Artist?.value)
  const license = plainText(info.extmetadata?.LicenseShortName?.value)
  if (!author || !license) return null
  const licenseUrl = plainText(info.extmetadata?.LicenseUrl?.value)
  return {
    // 計測用のクエリ(utm_*)は保存しない
    src: withoutQuery(info.thumburl),
    title: plainText(info.extmetadata?.ObjectName?.value) || fileTitle(info.descriptionurl),
    author,
    license,
    licenseUrl: licenseUrl ? licenseUrl.replace(/^(https?:)?\/\//, 'https://') : null,
    sourceUrl: info.descriptionurl,
  }
}

// Artist は HTML(作者ページへのリンクなど)で来るので、文字だけにする。表示は React がエスケープする
function plainText(value: unknown): string {
  if (typeof value !== 'string') return ''
  return value
    .replace(/<[^>]*>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&quot;/g, '"')
    .replace(/&#0?39;/g, "'")
    .replace(/&#(x?)([0-9a-f]+);/gi, (_, hex: string, n: string) => String.fromCodePoint(parseInt(n, hex ? 16 : 10)))
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
    .replace(/\s+/g, ' ')
    .trim()
}

// タイトルが登録されていないときは、ファイル名(拡張子を除く)をタイトルにする
function fileTitle(descriptionUrl: string) {
  const name = decodeURIComponent(descriptionUrl.split('/').pop() ?? '')
  return name.replace(/^File:/, '').replace(/\.[^.]+$/, '').replace(/_/g, ' ')
}

function withoutQuery(url: string) {
  const u = new URL(url)
  u.search = ''
  return u.toString()
}

async function get<T>(api: string, params: Record<string, string>): Promise<T> {
  // 匿名で読むだけなので origin=* で CORS を通す
  const query = new URLSearchParams({ action: 'query', format: 'json', formatversion: '2', origin: '*', ...params })
  const res = await fetch(`${api}?${query}`)
  if (!res.ok) throw new Error(`${new URL(api).host} が ${res.status} を返しました`)
  // MediaWiki はエラーも 200 で返すので、本文を見る。見逃すと「見つかりませんでした」と出てしまう
  const json = (await res.json()) as T & { error?: { info?: string } }
  if (json.error) throw new Error(json.error.info ?? 'API がエラーを返しました')
  return json
}
