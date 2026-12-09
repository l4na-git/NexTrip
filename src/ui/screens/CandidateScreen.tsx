import { useEffect, useState, type CSSProperties } from 'react'
import checkIcon from '../assets/check-ink.svg'
import { CameraPreview } from '../components/CameraPreview'
import { FaceEmoji } from '../components/FaceEmoji'
import { Placeholder } from '../components/Placeholder'
import { Screen } from '../components/Screen'
import { StopDialog } from '../components/StopDialog'
import { CANDIDATE_DURATION_MS } from '../../application/timing'
import type { AtmosphereImage } from '../../domain/model'
import type { CameraState } from '../hooks/useCamera'
import { MAX_FACES, type SmileStart } from '../hooks/useImageReaction'
import styles from './CandidateScreen.module.css'

type Props = {
  camera: CameraState
  atmosphereImages: AtmosphereImage[]
  index: number
  // 見ていた画像の位置を渡して、次へ進む
  onNext: (index: number) => void
  onVideo: (video: HTMLVideoElement | null) => void
  // いま映っている顔の数。最初のコマを検出するまでは null
  faceCount: number | null
  // 誰かが笑顔になった瞬間。笑顔に反応する演出のきっかけにする
  smileStart: SmileStart | null
  onStop: () => void
  // いまの候補の計測を捨てて、最初から測り直す
  onResume: () => void
}

// 並びでの位置ごとの見せ方。次の画像は右端に少しだけ見せ、送るときは大きくなって今の画像の上に重なる。
// 次の次も画面の外の右に置いておき、送るときに右端へ滑り込ませる(急に現れると右端が止まって見える)
const positions = [
  { offset: -1, className: styles.prev },
  { offset: 0, className: styles.current },
  { offset: 1, className: styles.next },
  { offset: 2, className: styles.after },
]

const pad = (n: number) => String(n).padStart(2, '0')

export function CandidateScreen({
  camera,
  atmosphereImages,
  index,
  onNext,
  onVideo,
  faceCount,
  smileStart,
  onStop,
  onResume,
}: Props) {
  const image = atmosphereImages[index]
  const total = atmosphereImages.length
  const hasNext = index + 1 < total
  const [confirming, setConfirming] = useState(false)
  // 確認から戻るたびに増やし、タイマーと進み具合とズームを 3 秒から張り直す
  const [round, setRound] = useState(0)
  const duration = { '--duration': `${CANDIDATE_DURATION_MS}ms` } as CSSProperties

  // 候補ごとに 3 秒で自動的に次へ進む。index が変わるたびにタイマーを張り直す。
  // やめるかの確認中は進めない
  useEffect(() => {
    if (confirming) return
    const timer = window.setTimeout(() => onNext(index), CANDIDATE_DURATION_MS)
    return () => window.clearTimeout(timer)
  }, [index, onNext, confirming, round])

  const onOpenChange = (open: boolean) => {
    setConfirming(open)
    if (!open) {
      onResume()
      setRound((n) => n + 1)
    }
  }

  return (
    <Screen orientation="landscape" className={styles.stage}>
      {/* 前・今・次・次の次の 4 枚を画像の id で描き、位置のクラスだけを替える。同じ要素が動くので、送る動きは transition で付く */}
      <div className={styles.photos} aria-hidden="true">
        {positions.map(({ offset, className }) => {
          const shown = atmosphereImages[index + offset]
          if (!shown) return null
          return (
            <div key={shown.id} className={`${styles.slide} ${className}`}>
              {/* 見せている間だけ、だんだんズームする。重なられて前になってもズームしたまま(key が同じなので作り直されない) */}
              <div
                key={round}
                className={`${styles.zoom} ${offset <= 0 ? styles.zooming : ''}`}
                style={duration}
              >
                <Placeholder label={`［ 画像：${shown.label} ］`} size="lg" radius={0} className={styles.photo} />
              </div>
            </div>
          )
        })}
      </div>

      <div className={styles.top}>
        <ol className={styles.segments} aria-label={`候補 ${index + 1} / ${total}`}>
          {atmosphereImages.map((c, i) => (
            <li
              key={c.id}
              className={`${styles.segment} ${i < index ? styles.done : ''}`}
              aria-current={i === index ? 'step' : undefined}
            >
              {i === index && <span key={round} className={styles.fill} style={duration} />}
            </li>
          ))}
        </ol>
        <StopDialog onStop={onStop} onOpenChange={onOpenChange} />
      </div>

      <div className={`${styles.bottom} ${hasNext ? styles.withNext : ''}`}>
        <div className={styles.info}>
          <p className={styles.count} aria-hidden="true">
            {pad(index + 1)}
            <span className={styles.total}>/ {pad(total)}</span>
          </p>
          <h1 className={styles.name}>{image.label}</h1>
        </div>
        <div className={styles.cameraArea}>
          {/* 誰かが映像から外れたら気づけるように、見えている人数を出す。笑顔は数えない(笑わないといけない圧を出さない)。
              0 人が続くと顔が見つからない画面に替わるので、0 人と検出前は出さない */}
          {!!faceCount && (
            <p className={styles.faces}>
              {/* カメラ準備の画面の人数の札と同じアイコンにする(☺ だと笑顔の人数に読める) */}
              <span className={styles.facesIcon}>
                <img src={checkIcon} alt="" width={12} height={12} />
              </span>
              {faceCount >= MAX_FACES ? `${MAX_FACES}人以上が見ています` : `${faceCount}人が見ています`}
            </p>
          )}
          <CameraPreview
            {...camera}
            placeholder="ライブカメラ"
            variant="dark"
            onVideo={onVideo}
            glow={smileStart?.id}
            radius={18}
            className={styles.camera}
          />
        </div>
        <FaceEmoji smileStart={smileStart} />
      </div>

      {/* 右端に少し見えている次の画像を押すと、次へ進む。見えている幅より広く、指が当たる幅を取る */}
      {hasNext && (
        <button type="button" className={styles.nextButton} onClick={() => onNext(index)} aria-label="次の候補へ" />
      )}
    </Screen>
  )
}
