import { Button } from '../components/Button'
import { PhotoCredit } from '../components/PhotoCredit'
import { Screen } from '../components/Screen'
import { ScreenHeader } from '../components/ScreenHeader'
import { SHORT_LANDSCAPE, useMediaQuery } from '../hooks/useNeedsRotate'
import type { Spot } from '../../domain/model'
import styles from './ResultScreen.module.css'

type Props = {
  spot: Spot
  onRestart: () => void
}

export function ResultScreen({ spot, onRestart }: Props) {
  const landscape = useMediaQuery(SHORT_LANDSCAPE)
  const canShare = typeof navigator.share === 'function'

  const openMap = () => {
    const query = encodeURIComponent(`${spot.lat},${spot.lng}`)
    window.open(`https://www.google.com/maps/search/?api=1&query=${query}`, '_blank', 'noopener')
  }

  const share = () => {
    void navigator.share({ title: 'NexTrip', text: `${spot.name}に行こう` }).catch(() => {})
  }

  return (
    <Screen
      orientation={landscape ? 'landscape' : 'portrait'}
      className={`${styles.screen} ${landscape ? styles.landscape : ''}`}
    >
      {/* 写真を画面いっぱいに敷き、上下を暗くして白い文字を読めるようにする。
          写真がないときも、下の明るい背景の上で白い文字やボタンが見えるよう、暗くするのは残す */}
      <div className={styles.backdrop}>
        {/* 名前は見出しにあるので、読み上げでは写真を飛ばす */}
        {spot.photo && <img src={spot.photo.src} alt="" className={styles.photo} />}
      </div>
      <div className={styles.top}>
        {!landscape && <ScreenHeader className={styles.logo} />}
        {/* 計測結果を捨てる操作なので、「地図を開く」から離れた右上に、サブの見た目で置く。
            ボタンの形は全画面まとめて Figma にそろえるので、ここでは共通の Button のまま */}
        <span className={styles.restart}>
          <Button variant="soft" onClick={onRestart}>
            最初の画面に戻る
          </Button>
        </span>
      </div>
      {/* 写真に文字を重ねているので、出典にも「加工」と書く */}
      {spot.photo && <PhotoCredit photo={spot.photo} note="トリミング・加工" className={styles.credit} />}
      <section className={styles.decision}>
        <p className={styles.label}>みんなで決めた行き先</p>
        <h1 className={styles.title}>{spot.name}に行こう</h1>
        <div className={styles.actions}>
          <Button size="lg" fullWidth={!landscape} onClick={openMap}>
            地図を開く
          </Button>
          {/* 共有できない環境(Firefox の PC 版など)では、押しても何も起きないので出さない */}
          {canShare && (
            <Button size="lg" variant="soft" onClick={share}>
              共有
            </Button>
          )}
        </div>
      </section>
    </Screen>
  )
}
