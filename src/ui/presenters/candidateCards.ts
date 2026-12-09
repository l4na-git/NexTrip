import type { Keyword, Photo } from '../../domain/model'
import { reactionLevel, type RankedSpot, type ReactionLevel } from '../../domain/recommendation/spotRanking'

// 比較画面のカード 1 枚に表示する内容。カードはこれを描くだけにする
export type CandidateCardView = {
  spotId: string
  name: string
  // ない間は仮置きを出す
  photo: Photo | null
  // 表情からの反応の区分と、その文言(「表情からの推定」であることは画面の説明文で伝える)
  level: ReactionLevel
  reaction: string
  // キーワードごとの内訳。割合の大きい順で、バー全体の長さがスポットの関心度になる
  segments: { id: string; label: string; percent: number }[]
}

// 関心度は全員の合計なので、「みんな笑顔に」のように全員の様子とは言い切らない
const reactionText: Record<ReactionLevel, string> = {
  high: '反応が良い',
  medium: '気になる様子',
  low: '反応ひかえめ',
}

// 順位づけしたスポットと、キーワードごとの割合から、比較画面のカードの内容を作る
export function toCandidateCards(
  ranked: RankedSpot[],
  keywords: Keyword[],
  percents: Record<string, number>,
): CandidateCardView[] {
  const labelOf = new Map(keywords.map((k) => [k.id, k.label]))
  return ranked.map(({ spot, interest }) => {
    const level = reactionLevel(interest)
    return {
      spotId: spot.id,
      name: spot.name,
      photo: spot.photo ?? null,
      level,
      reaction: reactionText[level],
      segments: spot.keywordIds
        .map((id) => ({ id, label: labelOf.get(id) ?? id, percent: percents[id] ?? 0 }))
        .sort((a, b) => b.percent - a.percent),
    }
  })
}
