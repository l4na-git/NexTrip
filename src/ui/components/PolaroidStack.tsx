import { useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { Spot } from '../../domain/model'
import { PhotoCredit } from './PhotoCredit'
import styles from './PolaroidStack.module.css'

const TURN_MS = 3500

// 3 枚のカードの置き場所。0 が手前(写真が見える)、1 がその後ろ、2 がいちばん下
const SLOT_CLASSES = [styles.slot0, styles.slot1, styles.slot2]
// 置き場所ごとに、手前のスポットから何枚ずれた写真を持つか。
// 2 は下へ回っている途中なので、さっきまで手前にあった写真のまま
const SLOT_OFFSETS = [0, 1, -1]

const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)')
// 開いている途中で「動きを減らす」を切り替えても追いかける
function subscribeReducedMotion(onChange: () => void) {
  reducedMotion.addEventListener('change', onChange)
  return () => reducedMotion.removeEventListener('change', onChange)
}

type Props = {
  spots: Spot[]
  firstSpotId: string
}

// 写真の重なり。上の写真が横へめくれていちばん下へ回り、すぐ下の写真が手前に出る
export function PolaroidStack({ spots, firstSpotId }: Props) {
  const photoSpots = spots.filter((s) => s.photo)
  const first = Math.max(0, photoSpots.findIndex((s) => s.id === firstSpotId))
  const [turn, setTurn] = useState(0)
  // 一時停止ボタンで止める・動かす
  const [stopped, setStopped] = useState(false)
  // 出典のリンクにフォーカスがある間も止める(読んでいるカードが入れ替わってフォーカスを失わないように)
  const [linkFocused, setLinkFocused] = useState(false)
  const reduced = useSyncExternalStore(subscribeReducedMotion, () => reducedMotion.matches)
  const canMove = photoSpots.length >= 2 && !reduced

  // 画面の外にあるときやタブが裏にあるときは入れ替えない(戻ったときに写真が先へ飛ばないように)
  const stack = useRef<HTMLDivElement>(null)
  const [inView, setInView] = useState(true)
  const [pageVisible, setPageVisible] = useState(!document.hidden)
  useEffect(() => {
    const el = stack.current
    if (!el) return
    const observer = new IntersectionObserver(([entry]) => setInView(entry.isIntersecting))
    observer.observe(el)
    const onVisibility = () => setPageVisible(!document.hidden)
    document.addEventListener('visibilitychange', onVisibility)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVisibility)
    }
  }, [])

  const paused = stopped || linkFocused || !inView || !pageVisible

  useEffect(() => {
    if (paused || !canMove) return
    const id = window.setInterval(() => setTurn((t) => t + 1), TURN_MS)
    return () => window.clearInterval(id)
  }, [paused, canMove])

  if (photoSpots.length === 0) return <div className={styles.stack} />

  return (
    <div
      ref={stack}
      className={styles.stack}
      onFocus={(e) => setLinkFocused(e.target.tagName === 'A')}
      onBlur={() => setLinkFocused(false)}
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
      {canMove && (
        <button
          type="button"
          className={styles.pause}
          aria-label={stopped ? '写真の入れ替えを再開する' : '写真の入れ替えを一時停止する'}
          onClick={() => setStopped((v) => !v)}
        >
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            {stopped ? (
              <path d="M4 2.5v11l9.5-5.5z" fill="currentColor" />
            ) : (
              <path d="M3.5 2.5h3v11h-3zM9.5 2.5h3v11h-3z" fill="currentColor" />
            )}
          </svg>
        </button>
      )}
    </div>
  )
}
