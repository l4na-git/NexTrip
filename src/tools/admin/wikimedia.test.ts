import { describe, expect, it } from 'vitest'
import { mergePhotos, toPhoto, toPhotos } from './wikimedia'

// Commons の imageinfo の応答(必要なところだけ)
const info = (name: string, patch: object = {}) => ({
  thumburl: `https://upload.wikimedia.org/wikipedia/commons/thumb/0/0d/${name}/960px-${name}?utm_source=commons.wikimedia.org`,
  descriptionurl: `https://commons.wikimedia.org/wiki/File:${name}`,
  mime: 'image/jpeg',
  extmetadata: {
    ObjectName: { value: '平林寺の山門' },
    Artist: { value: '<a href="//commons.wikimedia.org/wiki/User:Zeimusu">Zeimusu</a> &amp; friends' },
    LicenseShortName: { value: 'CC BY-SA 3.0' },
    LicenseUrl: { value: 'http://creativecommons.org/licenses/by-sa/3.0/' },
  },
  ...patch,
})

describe('wikimedia', () => {
  it('imageinfo を写真にする(作者は文字だけ、URL は計測用のクエリなし・https)', () => {
    expect(toPhoto(info('A.jpg'))).toEqual({
      src: 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/0d/A.jpg/960px-A.jpg',
      title: '平林寺の山門',
      author: 'Zeimusu & friends',
      license: 'CC BY-SA 3.0',
      licenseUrl: 'https://creativecommons.org/licenses/by-sa/3.0/',
      sourceUrl: 'https://commons.wikimedia.org/wiki/File:A.jpg',
    })
  })

  it('写真でないもの・出典を出せないものは候補にしない', () => {
    expect(toPhoto(info('A.svg', { mime: 'image/svg+xml' }))).toBeNull()
    expect(toPhoto(info('A.jpg', { extmetadata: { LicenseShortName: { value: 'CC0' } } }))).toBeNull()
    expect(toPhoto(info('A.jpg', { thumburl: undefined }))).toBeNull()
  })

  it('タイトルが登録されていなければ、ファイル名をタイトルにする', () => {
    const { Artist, LicenseShortName } = info('A.jpg').extmetadata
    const photo = toPhoto(info('Heirinji_inner%20gate.jpg', { extmetadata: { Artist, LicenseShortName } }))
    expect(photo?.title).toBe('Heirinji inner gate')
  })

  it('ライセンスの URL がなければ null にする', () => {
    const { Artist, LicenseShortName } = info('A.jpg').extmetadata
    expect(toPhoto(info('A.jpg', { extmetadata: { Artist, LicenseShortName } }))?.licenseUrl).toBeNull()
  })

  it('検索結果は関連の高い順に並べ、写真にできないものは落とす', () => {
    const json = {
      query: {
        pages: [
          { index: 2, imageinfo: [info('B.jpg')] },
          { index: 3, imageinfo: [info('C.pdf', { mime: 'application/pdf' })] },
          { index: 1, imageinfo: [info('A.jpg')] },
        ],
      },
    }
    expect(toPhotos(json).map((p) => p.sourceUrl)).toEqual([
      'https://commons.wikimedia.org/wiki/File:A.jpg',
      'https://commons.wikimedia.org/wiki/File:B.jpg',
    ])
  })

  it('記事の代表画像を先頭にし、検索結果と重なったものは 1 つにする', () => {
    const a = toPhoto(info('A.jpg'))!
    const b = toPhoto(info('B.jpg'))!
    expect(mergePhotos([b], [a, b]).map((p) => p.sourceUrl)).toEqual([b.sourceUrl, a.sourceUrl])
  })
})
