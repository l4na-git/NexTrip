import { describe, expect, it } from 'vitest'
import { parseCatalog } from './catalog'

const valid = () => ({
  keywords: [
    { id: 'nature', label: '自然' },
    { id: 'relax', label: 'のんびり' },
  ],
  images: [{ id: 'waterside', label: '川・湖・海', image: { src: null }, keywordIds: ['nature'] }],
  spots: [{ id: '1', name: '野火止用水', keywordIds: ['nature', 'relax'], lat: 35.79, lng: 139.55 }],
})

describe('parseCatalog', () => {
  it('正しいデータはそのまま返す', () => {
    expect(parseCatalog(valid())).toEqual(valid())
  })

  const photo = {
    src: 'https://upload.wikimedia.org/a.jpg',
    title: '平林寺の山門',
    author: '撮影者',
    license: 'CC BY-SA 4.0',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:A.jpg',
  }

  it('写真はあればそのまま返し、null は写真なしとして読む', () => {
    const withPhoto = { ...valid(), spots: [{ ...valid().spots[0], photo }] }
    expect(parseCatalog(withPhoto)).toEqual(withPhoto)
    expect(parseCatalog({ ...valid(), spots: [{ ...valid().spots[0], photo: null }] })).toEqual(valid())
  })

  it.each([
    ['オブジェクトでない', () => null, 'catalog はオブジェクト'],
    ['配列がない', () => ({ ...valid(), spots: undefined }), 'spots は配列'],
    ['画像が空', () => ({ ...valid(), images: [] }), 'images が空'],
    ['空の名前', () => ({ ...valid(), keywords: [{ id: 'nature', label: ' ' }] }), 'keywords[0](nature).label'],
    ['id の重複', () => ({ ...valid(), keywords: [...valid().keywords, { id: 'nature', label: '別' }] }), '"nature" が重複'],
    ['キーワードの重複', () => ({ ...valid(), spots: [{ ...valid().spots[0], keywordIds: ['nature', 'nature'] }] }), '"nature" が重複'],
    ['存在しないキーワード', () => ({ ...valid(), keywords: [valid().keywords[0]] }), '"relax" が keywords にありません'],
    ['範囲外の緯度', () => ({ ...valid(), spots: [{ ...valid().spots[0], lat: 135 }] }), 'spots[0](野火止用水).lat'],
    ['http の写真', () => ({ ...valid(), spots: [{ ...valid().spots[0], photo: { ...photo, src: 'http://x/a.jpg' } }] }), 'spots[0](野火止用水).photo.src'],
    ['タイトルのない写真', () => ({ ...valid(), spots: [{ ...valid().spots[0], photo: { ...photo, title: ' ' } }] }), 'spots[0](野火止用水).photo.title'],
    ['作者のない写真', () => ({ ...valid(), spots: [{ ...valid().spots[0], photo: { ...photo, author: '' } }] }), 'spots[0](野火止用水).photo.author'],
    ['数値でない経度', () => ({ ...valid(), spots: [{ ...valid().spots[0], lng: '139' }] }), 'spots[0](野火止用水).lng'],
  ])('%s は理由つきで拒否する', (_, input, message) => {
    expect(() => parseCatalog(input())).toThrow(message)
  })
})
