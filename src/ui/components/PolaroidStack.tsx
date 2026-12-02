import { useEffect, useState } from 'react'
import type { Spot } from '../../domain/model'
import { PhotoCredit } from './PhotoCredit'
import styles from './PolaroidStack.module.css'

const TURN_MS = 3500

// 3 枚のカードの置き場所。0 が手前(写真が見える)、1 がその後ろ、2 がいちばん下
const SLOT_CLASSES = [styles.slot0, styles.slot1, styles.slot2]
// 置き場所ごとに、手前のスポットから何枚ずれた写真を持つか。
// 2 は下へ回っている途中なので、さっきまで手前にあった写真のまま
const SLOT_OFFSETS = [0, 1, -1]

type Props = {
  spots: Spot[]
  firstSpotId: string
}

// 写真の重なり。上の写真が横へめくれていちばん下へ回り、すぐ下の写真が手前に出る
export function PolaroidStack({ spots, firstSpotId }: Props) {
  const photoSpots = spots.filter((s) => s.photo)
  const first = Math.max(0, photoSpots.findIndex((s) => s.id === firstSpotId))
  const [turn, setTurn] = useState(0)
  // タップで止める・もう一度タップで動かす
  const [stopped, setStopped] = useState(false)
  // 出典のリンクにフォーカスがある間も止める(キーボードで読むとき)
  const [focused, setFocused] = useState(false)
  const paused = stopped || focused

  useEffect(() => {
    if (paused || photoSpots.length < 2) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const id = window.setInterval(() => setTurn((t) => t + 1), TURN_MS)
    return () => window.clearInterval(id)
  }, [paused, photoSpots.length])

  if (photoSpots.length === 0) return <div className={styles.stack} />

  return (
    <div
      className={styles.stack}
      onClick={(e) => {
        // 出典のリンクを押したときは、止める・動かすを切り替えない
        if (!(e.target as Element).closest('a')) setStopped((v) => !v)
      }}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
    >
      {[0, 1, 2].map((card) => {
        const slot = (((card - turn) % 3) + 3) % 3
        const n = photoSpots.length
        const spot = photoSpots[(((first + turn + SLOT_OFFSETS[slot]) % n) + n) % n]
        const front = slot === 0
        return (
          <figure
            key={card}
            className={`${styles.card} ${SLOT_CLASSES[slot]} ${turn > 0 && slot === 2 ? styles.moving : ''}`}
            aria-hidden={!front}
            inert={!front}
          >
            {/* 次の写真も先に読み込んでおき、めくったときに白くならないようにする */}
            <img src={spot.photo!.src} alt="" className={styles.photo} />
            <figcaption className={styles.caption}>
              <span className={styles.name}>{spot.name}</span>
              <PhotoCredit photo={spot.photo!} className={styles.credit} />
            </figcaption>
            <div className={styles.backFace}>
              <div className={styles.backSquare}>
                <span className={styles.backLogo}>NexTrip</span>
                <span className={styles.backText}>次はどこ？</span>
              </div>
            </div>
          </figure>
        )
      })}
    </div>
  )
}
