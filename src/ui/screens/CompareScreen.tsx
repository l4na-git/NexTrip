import { Button } from '../components/Button'
import { CandidateCard } from '../components/CandidateCard'
import { Screen } from '../components/Screen'
import { ScreenHeader } from '../components/ScreenHeader'
import type { CandidateCardView } from '../presenters/candidateCards'
import styles from './CompareScreen.module.css'

type Props = {
  // 関心度の高い順のカード
  cards: CandidateCardView[]
  selectedId: string | null
  onSelect: (id: string) => void
  onDecide: () => void
}

// 写真のライセンス(CC BY など)が求める、元のページとライセンスへのリンク
function PhotoCredits({ cards }: { cards: CandidateCardView[] }) {
  const withPhoto = cards.flatMap((card) => (card.photo ? [{ name: card.name, photo: card.photo }] : []))
  if (withPhoto.length === 0) return null
  return (
    <p className={styles.credits}>
      写真の出典(Wikimedia Commons):
      {withPhoto.map(({ name, photo }) => (
        <span key={name} className={styles.creditItem}>
          <a href={photo.sourceUrl} target="_blank" rel="noreferrer">
            {name}
          </a>
          ({photo.author} /{' '}
          {photo.licenseUrl ? (
            <a href={photo.licenseUrl} target="_blank" rel="noreferrer">
              {photo.license}
            </a>
          ) : (
            photo.license
          )}
          )
        </span>
      ))}
    </p>
  )
}

export function CompareScreen({ cards, selectedId, onSelect, onDecide }: Props) {
  return (
    <Screen orientation="landscape">
      <ScreenHeader />
      <h1 className={styles.title}>候補を比べる</h1>
      <div className={styles.cards}>
        {cards.map((card) => (
          <CandidateCard
            key={card.spotId}
            card={card}
            selected={card.spotId === selectedId}
            onSelect={() => onSelect(card.spotId)}
          />
        ))}
      </div>
      <div className={styles.action}>
        <Button onClick={onDecide}>この候補に決める</Button>
      </div>
      <PhotoCredits cards={cards} />
    </Screen>
  )
}
