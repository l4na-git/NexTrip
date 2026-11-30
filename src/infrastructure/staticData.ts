import type { AtmosphereImage, Keyword, Spot } from '../domain/model'
import type { ImageRepository, KeywordRepository, SpotRepository } from '../domain/ports'

const keywords: Keyword[] = [
  { id: 'nature', label: '自然' },
  { id: 'scenic', label: '絶景' },
  { id: 'relax', label: 'のんびり' },
  { id: 'lively', label: 'にぎやか' },
  { id: 'retro', label: '歴史・レトロ' },
  { id: 'art', label: 'アート・学び' },
  { id: 'active', label: 'アクティブ' },
  { id: 'gourmet', label: 'グルメ' },
]

// キーワードの多い画像・スポットほど点数が高くなるので、どれも 2 つにそろえる
const atmosphereImages: AtmosphereImage[] = [
  { id: 'waterside', placeType: 'waterside', label: '川・湖・海', image: { src: null }, keywordIds: ['nature', 'relax'] },
  { id: 'gourmet', placeType: 'gourmet', label: 'カフェ・レストラン・食べ歩き', image: { src: null }, keywordIds: ['gourmet', 'lively'] },
  { id: 'mountain', placeType: 'mountain', label: '山・森・高原', image: { src: null }, keywordIds: ['nature', 'scenic'] },
  { id: 'culture', placeType: 'culture', label: '歴史・文化', image: { src: null }, keywordIds: ['retro', 'art'] },
  { id: 'activity', placeType: 'activity', label: 'アクティビティ', image: { src: null }, keywordIds: ['lively', 'active'] },
  { id: 'onsen', placeType: 'onsen', label: '温泉・スパ・サウナ', image: { src: null }, keywordIds: ['relax', 'retro'] },
]

// 「【埼玉県】観光地情報（TTLデータ）」を加工。季節限定のものは除いた（画面の出典表示は StartScreen）
// 出典: 埼玉県オープンデータポータルサイト https://opendata.pref.saitama.lg.jp/datasets/1013（公共データ利用規約 第1.0版）
const spots: Spot[] = [
  { id: 'waterside-1', name: '彩湖・道満グリーンパーク', placeType: 'waterside', keywordIds: ['scenic', 'active'], lat: 35.825075, lng: 139.624474 }, // 戸田市
  { id: 'waterside-2', name: '野火止用水', placeType: 'waterside', keywordIds: ['nature', 'relax'], lat: 35.793886, lng: 139.559386 }, // 新座市
  { id: 'gourmet-1', name: '七ツ梅酒造跡', placeType: 'gourmet', keywordIds: ['retro', 'gourmet'], lat: 36.195484, lng: 139.278518 }, // 深谷市
  { id: 'gourmet-2', name: 'ふっかちゃん横丁', placeType: 'gourmet', keywordIds: ['lively', 'gourmet'], lat: 36.194124, lng: 139.282276 }, // 深谷市
  { id: 'gourmet-3', name: '道の駅みなの', placeType: 'gourmet', keywordIds: ['relax', 'gourmet'], lat: 36.076959, lng: 139.10965 }, // 皆野町
  { id: 'mountain-1', name: '鐘撞堂山', placeType: 'mountain', keywordIds: ['nature', 'scenic'], lat: 36.136551, lng: 139.19157 }, // 深谷市
  { id: 'culture-1', name: '平林寺', placeType: 'culture', keywordIds: ['scenic', 'retro'], lat: 35.789845, lng: 139.560181 }, // 新座市
  { id: 'culture-2', name: '大宮盆栽村', placeType: 'culture', keywordIds: ['retro', 'art'], lat: 35.926751, lng: 139.633251 }, // さいたま市
  { id: 'culture-3', name: 'リリアパーク（川口西公園）', placeType: 'culture', keywordIds: ['relax', 'art'], lat: 35.803723, lng: 139.715085 }, // 川口市
  { id: 'activity-1', name: '川口市立グリーンセンター', placeType: 'activity', keywordIds: ['nature', 'lively'], lat: 35.846157, lng: 139.726272 }, // 川口市
  { id: 'activity-2', name: '深谷グリーンパーク', placeType: 'activity', keywordIds: ['lively', 'active'], lat: 36.177884, lng: 139.249818 }, // 深谷市
  { id: 'onsen-1', name: '百観音温泉', placeType: 'onsen', keywordIds: ['relax', 'retro'], lat: 36.091497, lng: 139.676958 }, // 久喜市
]

export const staticKeywordRepository: KeywordRepository = { list: () => keywords }
export const staticImageRepository: ImageRepository = { list: () => atmosphereImages }
export const staticSpotRepository: SpotRepository = { list: () => spots }
