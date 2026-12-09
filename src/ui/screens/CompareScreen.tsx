import { flushSync } from 'react-dom'
import { Button } from '../components/Button'
import { CandidateCard } from '../components/CandidateCard'
import { Screen } from '../components/Screen'
import { ScreenHeader } from '../components/ScreenHeader'
import { useMediaQuery } from '../hooks/useNeedsRotate'
import type { CandidateCardView } from '../presenters/candidateCards'
import styles from './CompareScreen.module.css'

type Props = {
  // 関心度の高い順のカード
  cards: CandidateCardView[]
  selectedId: string | null
  onSelect: (id: string) => void
  onDecide: () => void
}

// 横の形は、横向きのスマホのように高さが足りないときだけ。PC やタブレットは縦の形の方が、選んでいるカードを大きく見せられる
const SHORT_LANDSCAPE = '(orientation: landscape) and (max-height: 500px)'

export function CompareScreen({ cards, selectedId, onSelect, onDecide }: Props) {
  const landscape = useMediaQuery(SHORT_LANDSCAPE)
  const selected = cards.find((c) => c.spotId === selectedId) ?? cards[0]
  const others = cards.filter((c) => c !== selected)
  const rankOf = (card: CandidateCardView) => cards.indexOf(card) + 1

  // 入れ替えるときは、同じ候補のカードが大きいカードと小さいカードの位置の間を動くようにする(View Transitions)。
  // 対応していないブラウザでは、動きなしでそのまま入れ替える
  const select = (id: string) => {
    if (id === selected?.spotId) return
    if (!document.startViewTransition) {
      onSelect(id)
      return
    }
    // 入れ替え後のカードの写真は作り直されるので、描けるまで待ってから動かす(待たないとスマホで白い四角になる)
    document.startViewTransition(async () => {
      flushSync(() => onSelect(id))
      await Promise.all([...document.images].map((img) => img.decode().catch(() => {})))
    })
  }

  const card = (c: CandidateCardView, size: 'large' | 'small') => (
    <CandidateCard
      key={c.spotId}
      card={c}
      rank={rankOf(c)}
      size={size}
      compact={landscape}
      onSelect={() => select(c.spotId)}
    />
  )

  const heading = (
    <div className={styles.heading}>
      <h1 className={styles.title}>どこが気になった？</h1>
      <p className={styles.lead}>表情からの推定で、反応がよかった順</p>
    </div>
  )
  const decide = (
    <Button size="lg" fullWidth={!landscape} onClick={onDecide}>
      ここに決める
    </Button>
  )

  if (landscape) {
    // 選んでいるカードを真ん中に、ほかの候補を左右に置く
    return (
      <Screen orientation="landscape">
        <div className={styles.landscapeTop}>
          {heading}
          {decide}
        </div>
        <div className={styles.row}>
          {others[0] && <div className={styles.side}>{card(others[0], 'small')}</div>}
          <div className={styles.center}>{card(selected, 'large')}</div>
          {others[1] && <div className={styles.side}>{card(others[1], 'small')}</div>}
        </div>
      </Screen>
    )
  }

  return (
    <Screen orientation="portrait" className={styles.portrait}>
      <ScreenHeader className={styles.logo} />
      {heading}
      {card(selected, 'large')}
      {others.length > 0 && (
        <section className={styles.others}>
          <h2 className={styles.othersTitle}>ほかの候補（タップで入れ替え）</h2>
          <div className={styles.otherCards}>{others.map((c) => card(c, 'small'))}</div>
        </section>
      )}
      <div className={styles.action}>{decide}</div>
    </Screen>
  )
}
