import { describe, expect, it } from 'vitest'
import {
  staticImageRepository,
  staticKeywordRepository,
  staticSpotRepository,
} from './staticData'

// リポジトリ経由で検証する。実装を差し替えても、同じ検証を使い回せる。
// 形や参照の正しさは parseCatalog が読み込み時に確かめる(catalog.test.ts)。ここは中身の妥当さだけを見る
describe('static data', () => {
  const images = staticImageRepository.list()
  const keywords = staticKeywordRepository.list()
  const spots = staticSpotRepository.list()

  // 件数はデータを足すたびに変わるので固定しない。空でないことだけを確かめる
  it('画像・キーワード・スポットがそれぞれ 1 件以上ある', () => {
    expect(images.length).toBeGreaterThan(0)
    expect(keywords.length).toBeGreaterThan(0)
    expect(spots.length).toBeGreaterThan(0)
  })

  // 保存はできるが、画像に笑っても候補が出ないので気づけるようにする
  it('各 placeType にスポットが1件以上ある', () => {
    for (const image of images) {
      expect(spots.some((s) => s.placeType === image.placeType)).toBe(true)
    }
  })

  it('list() を呼ぶたびに同じ内容を返す', () => {
    expect(staticImageRepository.list()).toEqual(images)
    expect(staticKeywordRepository.list()).toEqual(keywords)
    expect(staticSpotRepository.list()).toEqual(spots)
  })
})
