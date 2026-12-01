import type { ImageRepository, KeywordRepository, SpotRepository } from '../domain/ports'
import { parseCatalog } from './catalog'
// 中身は開発用の管理画面(/admin.html)で編集する。
// スポットは「【埼玉県】観光地情報（TTLデータ）」を加工。季節限定のものは除いた（画面の出典表示は StartScreen）
// 出典: 埼玉県オープンデータポータルサイト https://opendata.pref.saitama.lg.jp/datasets/1013（公共データ利用規約 第1.0版）
import json from '../data/catalog.json'

const { keywords, images, spots } = parseCatalog(json)

export const staticKeywordRepository: KeywordRepository = { list: () => keywords }
export const staticImageRepository: ImageRepository = { list: () => images }
export const staticSpotRepository: SpotRepository = { list: () => spots }
