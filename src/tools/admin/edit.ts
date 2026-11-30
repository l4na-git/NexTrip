import type { Catalog } from '../../application/tripSession'

// 管理画面の編集操作。画面から切り離して、テストできるようにする

// 新しく足す id に使える形。JSON や URL にそのまま使えるよう、英小文字・数字・ハイフンだけにする
export const ID_PATTERN = /^[a-z0-9][a-z0-9-]*$/

// キーワードを使っている画像・スポットの名前。削除できない理由として出す
export function keywordUsers(catalog: Catalog, keywordId: string): string[] {
  return [
    ...catalog.images.filter((m) => m.keywordIds.includes(keywordId)).map((m) => `画像「${m.label}」`),
    ...catalog.spots.filter((s) => s.keywordIds.includes(keywordId)).map((s) => `スポット「${s.name}」`),
  ]
}

// 画像に属しているスポットの名前
export function imageUsers(catalog: Catalog, placeType: string): string[] {
  return catalog.spots.filter((s) => s.placeType === placeType).map((s) => s.name)
}

// 足そうとしている id の問題。問題がなければ null
export function idProblem(id: string, existing: string[]): string | null {
  if (!ID_PATTERN.test(id)) return 'id は英小文字・数字・ハイフンで書いてください'
  if (existing.includes(id)) return `id "${id}" はもう使われています`
  return null
}

// `${placeType}-${連番}` で、まだ使われていない一番小さい番号を振る
export function nextSpotId(catalog: Catalog, placeType: string): string {
  const ids = new Set(catalog.spots.map((s) => s.id))
  let n = 1
  while (ids.has(`${placeType}-${n}`)) n += 1
  return `${placeType}-${n}`
}

// 配列の index 番目を、offset(-1 なら上、+1 なら下)へ動かす。端を越えるときはそのまま返す
export function move<T>(items: T[], index: number, offset: number): T[] {
  const to = index + offset
  if (to < 0 || to >= items.length) return items
  const next = [...items]
  ;[next[index], next[to]] = [next[to], next[index]]
  return next
}

// チェックボックスの on / off で、id を足すか外す。並びはもとの順を保つ
export function toggle(ids: string[], id: string, on: boolean): string[] {
  if (on) return ids.includes(id) ? ids : [...ids, id]
  return ids.filter((x) => x !== id)
}

// キーワードごとに、付いている件数を数える。対応表の最後の行で、偏りに気づけるようにする
export function keywordCounts(items: { keywordIds: string[] }[], keywordIds: string[]): Record<string, number> {
  return Object.fromEntries(keywordIds.map((id) => [id, items.filter((item) => item.keywordIds.includes(id)).length]))
}

// スポットを画像の並びでまとめる。index は catalog.spots の中の位置(書き換えに使う)。保存する並びは変えない
export function spotsInImageOrder(catalog: Catalog) {
  const order = new Map(catalog.images.map((m, i) => [m.placeType, i]))
  return catalog.spots
    .map((spot, index) => ({ spot, index }))
    .sort((a, b) => (order.get(a.spot.placeType) ?? 0) - (order.get(b.spot.placeType) ?? 0))
}
