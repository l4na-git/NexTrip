import type { CSSProperties } from 'react'
import checkIcon from '../assets/check-ink.svg'
import type { CandidateCardView } from '../presenters/candidateCards'
import { PhotoCredit } from './PhotoCredit'
import { Placeholder } from './Placeholder'
import { StackedInterestBar } from './StackedInterestBar'
import styles from './CandidateCard.module.css'

type Props = {
  card: CandidateCardView
  // 関心度の順位(1 から)
  rank: number
  // large は選んでいる候補、small はほかの候補(押すと選ぶ)
  size: 'large' | 'small'
  // 横向きの低い画面では、写真を低くして縦に収める
  compact?: boolean
  onSelect: () => void
}

export function CandidateCard({ card, rank, size, compact = false, onSelect }: Props) {
  const selected = size === 'large'
  return (
    <div
      className={[styles.card, styles[size], compact && styles.compact].filter(Boolean).join(' ')}
      // 入れ替えのアニメーションで、同じ候補のカードを大きいカードと小さいカードの間でつなぐ
      style={{ viewTransitionName: `card-${card.spotId}` } as CSSProperties}
    >
      <button type="button" className={styles.button} aria-pressed={selected} onClick={onSelect}>
        <span className={styles.photoArea}>
          {card.photo ? (
            // 名前は下に書いてあるので、読み上げでは写真を飛ばす
            <img src={card.photo.src} alt="" loading="lazy" className={styles.photo} />
          ) : (
            <Placeholder label="［ 写真 ］" size="sm" radius={2} className={styles.photo} />
          )}
          <span className={styles.rank}>{rank}</span>
        </span>
        <span className={styles.info}>
          <span className={styles.heading}>
            <span className={styles.name}>{card.name}</span>
            <span className={`${styles.tag} ${card.level === 'high' ? styles.tagHigh : ''}`}>{card.reaction}</span>
          </span>
          {selected && <StackedInterestBar segments={card.segments} />}
        </span>
      </button>
      {/* 「ここに決める」で決まるのがこのカードだと分かるように、選んでいる印を付ける */}
      {selected && (
        <span className={styles.check} aria-hidden="true">
          <img src={checkIcon} alt="" width={14} height={14} />
        </span>
      )}
      {/* ライセンスが求める出典。リンクを置くので、ボタンの外に出す */}
      {card.photo && <PhotoCredit photo={card.photo} className={styles.credit} />}
    </div>
  )
}
