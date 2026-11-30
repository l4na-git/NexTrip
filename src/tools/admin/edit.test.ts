import { describe, expect, it } from 'vitest'
import type { Catalog } from '../../application/tripSession'
import { groupSpots, idProblem, imageUsers, keywordCounts, keywordUsers, move, nextSpotId, toggle } from './edit'

const catalog: Catalog = {
  keywords: [
    { id: 'nature', label: '自然' },
    { id: 'relax', label: 'のんびり' },
  ],
  images: [{ id: 'waterside', placeType: 'waterside', label: '川・湖・海', image: { src: null }, keywordIds: ['nature'] }],
  spots: [
    { id: 'waterside-1', name: '野火止用水', placeType: 'waterside', keywordIds: ['relax'], lat: 35.79, lng: 139.55 },
    { id: 'waterside-3', name: '彩湖', placeType: 'waterside', keywordIds: [], lat: 35.82, lng: 139.62 },
  ],
}

describe('admin edit', () => {
  it('キーワードを使っている画像とスポットを挙げる', () => {
    expect(keywordUsers(catalog, 'nature')).toEqual(['画像「川・湖・海」'])
    expect(keywordUsers(catalog, 'relax')).toEqual(['スポット「野火止用水」'])
    expect(keywordUsers(catalog, 'unused')).toEqual([])
  })

  it('画像に属しているスポットを挙げる', () => {
    expect(imageUsers(catalog, 'waterside')).toEqual(['野火止用水', '彩湖'])
  })

  it('id の形と重複を確かめる', () => {
    expect(idProblem('night-view2', ['nature'])).toBeNull()
    expect(idProblem('Nature', [])).toMatch('英小文字')
    expect(idProblem('', [])).toMatch('英小文字')
    expect(idProblem('nature', ['nature'])).toMatch('もう使われています')
  })

  it('スポットの id は空いている一番小さい番号にする', () => {
    expect(nextSpotId(catalog, 'waterside')).toBe('waterside-2')
    expect(nextSpotId(catalog, 'onsen')).toBe('onsen-1')
  })

  it('並びを入れ替え、端は越えない', () => {
    expect(move(['a', 'b', 'c'], 1, -1)).toEqual(['b', 'a', 'c'])
    expect(move(['a', 'b', 'c'], 2, 1)).toEqual(['a', 'b', 'c'])
  })

  it('チェックで id を足し外しする', () => {
    expect(toggle(['a'], 'b', true)).toEqual(['a', 'b'])
    expect(toggle(['a'], 'a', true)).toEqual(['a'])
    expect(toggle(['a', 'b'], 'a', false)).toEqual(['b'])
  })

  it('キーワードごとの件数を数え、使われていないものは 0 にする', () => {
    expect(keywordCounts(catalog.spots, ['nature', 'relax', 'unused'])).toEqual({ nature: 0, relax: 1, unused: 0 })
  })

  it('スポットを画像ごとにまとめ、もとの位置を持たせる', () => {
    const groups = groupSpots(catalog)
    expect(groups.map((g) => g.image.id)).toEqual(['waterside'])
    expect(groups[0].spots.map((s) => s.index)).toEqual([0, 1])
  })
})
