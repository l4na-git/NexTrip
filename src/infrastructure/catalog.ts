import type { Catalog } from '../application/tripSession'
import type { AtmosphereImage, Keyword, Photo, Spot } from '../domain/model'

// catalog.json の中身を確かめて Catalog にする。アプリの読み込みと、管理画面からの保存の両方で使う。
// 不正なら、どこが悪いか分かるメッセージで throw する
export function parseCatalog(json: unknown): Catalog {
  const root = record(json, 'catalog')
  const keywords = list(root.keywords, 'keywords').map((item, i): Keyword => {
    const k = record(item, `keywords[${i}]`)
    const at = where('keywords', i, k.id)
    return { id: text(k.id, `${at}.id`), label: text(k.label, `${at}.label`) }
  })
  const images = list(root.images, 'images').map((item, i): AtmosphereImage => {
    const m = record(item, `images[${i}]`)
    const at = where('images', i, m.id)
    const image = record(m.image, `${at}.image`)
    if (image.src !== null && typeof image.src !== 'string') throw new Error(`${at}.image.src は文字列か null です`)
    return {
      id: text(m.id, `${at}.id`),
      label: text(m.label, `${at}.label`),
      image: { src: image.src },
      keywordIds: texts(m.keywordIds, `${at}.keywordIds`),
    }
  })
  const spots = list(root.spots, 'spots').map((item, i): Spot => {
    const s = record(item, `spots[${i}]`)
    const at = where('spots', i, s.name)
    const spot: Spot = {
      id: text(s.id, `${at}.id`),
      name: text(s.name, `${at}.name`),
      keywordIds: texts(s.keywordIds, `${at}.keywordIds`),
      lat: between(s.lat, -90, 90, `${at}.lat`),
      lng: between(s.lng, -180, 180, `${at}.lng`),
    }
    if (s.photo !== undefined && s.photo !== null) spot.photo = photo(s.photo, `${at}.photo`)
    return spot
  })

  if (images.length === 0) throw new Error('images が空です')
  unique(keywords.map((k) => k.id), 'keywords の id')
  unique(images.map((m) => m.id), 'images の id')
  unique(spots.map((s) => s.id), 'spots の id')

  const keywordIds = new Set(keywords.map((k) => k.id))
  for (const [owner, item] of [...images.map((m) => [`画像 ${m.id}`, m] as const), ...spots.map((s) => [`スポット ${s.name}`, s] as const)]) {
    for (const id of item.keywordIds) {
      if (!keywordIds.has(id)) throw new Error(`${owner} のキーワード "${id}" が keywords にありません`)
    }
  }

  return { keywords, images, spots }
}

// エラーの場所。管理画面では並びの位置だけだとどの行か分からないので、名前か id を添える(例: spots[7](平林寺))
function where(list: string, index: number, name: unknown) {
  return typeof name === 'string' && name.trim() !== '' ? `${list}[${index}](${name})` : `${list}[${index}]`
}

function photo(value: unknown, at: string): Photo {
  const p = record(value, at)
  if (p.licenseUrl !== null && p.licenseUrl !== undefined) url(p.licenseUrl, `${at}.licenseUrl`)
  return {
    src: url(p.src, `${at}.src`),
    title: text(p.title, `${at}.title`),
    author: text(p.author, `${at}.author`),
    license: text(p.license, `${at}.license`),
    licenseUrl: (p.licenseUrl as string | null | undefined) ?? null,
    sourceUrl: url(p.sourceUrl, `${at}.sourceUrl`),
  }
}

// 画面からそのまま読み込む・リンクするので、https だけを受け付ける
function url(value: unknown, at: string): string {
  if (typeof value !== 'string' || !value.startsWith('https://')) throw new Error(`${at} は https:// で始まる URL です`)
  return value
}

function record(value: unknown, at: string): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw new Error(`${at} はオブジェクトです`)
  return value as Record<string, unknown>
}

function list(value: unknown, at: string): unknown[] {
  if (!Array.isArray(value)) throw new Error(`${at} は配列です`)
  return value
}

function text(value: unknown, at: string): string {
  if (typeof value !== 'string' || value.trim() === '') throw new Error(`${at} は空でない文字列です`)
  return value
}

// 同じ id が 2 つあると点数が水増しされるので、重複も拒否する
function texts(value: unknown, at: string): string[] {
  const values = list(value, at).map((v, i) => text(v, `${at}[${i}]`))
  unique(values, at)
  return values
}

function between(value: unknown, min: number, max: number, at: string): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
    throw new Error(`${at} は ${min}〜${max} の数値です`)
  }
  return value
}

function unique(values: string[], what: string) {
  const seen = new Set<string>()
  for (const v of values) {
    if (seen.has(v)) throw new Error(`${what} "${v}" が重複しています`)
    seen.add(v)
  }
}
