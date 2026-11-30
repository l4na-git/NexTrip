import { describe, expect, it } from 'vitest'
import { parseCatalog } from './catalog'

const valid = () => ({
  keywords: [
    { id: 'nature', label: '自然' },
    { id: 'relax', label: 'のんびり' },
  ],
  images: [{ id: 'waterside', placeType: 'waterside', label: '川・湖・海', image: { src: null }, keywordIds: ['nature'] }],
  spots: [{ id: 'waterside-1', name: '野火止用水', placeType: 'waterside', keywordIds: ['nature', 'relax'], lat: 35.79, lng: 139.55 }],
})

describe('parseCatalog', () => {
  it('正しいデータはそのまま返す', () => {
    expect(parseCatalog(valid())).toEqual(valid())
  })

  it.each([
    ['オブジェクトでない', () => null, 'catalog はオブジェクト'],
    ['配列がない', () => ({ ...valid(), spots: undefined }), 'spots は配列'],
    ['画像が空', () => ({ ...valid(), images: [] }), 'images が空'],
    ['空の名前', () => ({ ...valid(), keywords: [{ id: 'nature', label: ' ' }] }), 'keywords[0](nature).label'],
    ['id の重複', () => ({ ...valid(), keywords: [...valid().keywords, { id: 'nature', label: '別' }] }), '"nature" が重複'],
    ['キーワードの重複', () => ({ ...valid(), spots: [{ ...valid().spots[0], keywordIds: ['nature', 'nature'] }] }), '"nature" が重複'],
    ['存在しないキーワード', () => ({ ...valid(), keywords: [valid().keywords[0]] }), '"relax" が keywords にありません'],
    ['画像のない placeType', () => ({ ...valid(), spots: [{ ...valid().spots[0], placeType: 'sea' }] }), '"sea" の画像がありません'],
    ['範囲外の緯度', () => ({ ...valid(), spots: [{ ...valid().spots[0], lat: 135 }] }), 'spots[0](野火止用水).lat'],
    ['数値でない経度', () => ({ ...valid(), spots: [{ ...valid().spots[0], lng: '139' }] }), 'spots[0](野火止用水).lng'],
  ])('%s は理由つきで拒否する', (_, input, message) => {
    expect(() => parseCatalog(input())).toThrow(message)
  })
})
