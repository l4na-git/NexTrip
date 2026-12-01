import type { CandidateCardView } from '../presenters/candidateCards'
import { Placeholder } from './Placeholder'
import { StackedInterestBar } from './StackedInterestBar'
import styles from './CandidateCard.module.css'

type Props = {
  card: CandidateCardView
  selected: boolean
  onSelect: () => void
}

export function CandidateCard({ card, selected, onSelect }: Props) {
  return (
    <button
      type="button"
      className={`${styles.card} ${selected ? styles.selected : ''}`}
      aria-pressed={selected}
      onClick={onSelect}
    >
      <span className={styles.photoArea}>
        {card.photo ? (
          // 名前は下に書いてあるので、読み上げでは写真を飛ばす
          <img src={card.photo.src} alt="" loading="lazy" className={`${styles.photo} ${styles.image}`} />
        ) : (
          <Placeholder label="［ 写真 ］" size="sm" radius={8} className={styles.photo} />
        )}
      </span>
      {/* カードはボタンなので、リンクは比較画面の下の「写真の出典」に置く */}
      {card.photo && (
        <span className={styles.credit}>
          写真: {card.photo.author} / {card.photo.license}
        </span>
      )}
      <span className={styles.name}>{card.name}</span>
      <span className={styles.reaction}>{card.reaction}</span>
      <StackedInterestBar segments={card.segments} />
    </button>
  )
}
