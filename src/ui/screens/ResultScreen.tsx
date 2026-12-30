import { Button } from '../components/Button'
import { OsmMap } from '../components/OsmMap'
import { PhotoCredit } from '../components/PhotoCredit'
import { Placeholder } from '../components/Placeholder'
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

  // 計測結果を捨てる操作なので、「地図を開く」から離れた上に、サブの見た目で置く。
  // Tab で先に当たらないよう、コードでは「地図を開く」の後ろに書き、CSS で上に出す
  const restart = (
    <span className={styles.restart}>
      <Button variant="soft" onClick={onRestart}>
        最初の画面に戻る
      </Button>
    </span>
  )

  const photo = (
    <figure className={styles.photoCard}>
      {spot.photo ? (
        // 名前は見出しにあるので、読み上げでは写真を飛ばす
        <img src={spot.photo.src} alt="" className={styles.photo} />
      ) : (
        <Placeholder label="［ 写真 ］" radius={2} className={styles.photo} />
      )}
      {spot.photo && <PhotoCredit photo={spot.photo} className={styles.credit} />}
    </figure>
  )

  const actions = (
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
  )

  const info = (
    <section className={styles.info}>
      <p className={styles.label}>みんなで決めた行き先</p>
      <h1 className={styles.title}>{spot.name}に行こう</h1>
      {/* 写真で行きたい気持ちを、地図でどこにあるかを伝える。
          横向きのスマホは低くて地図が潰れるので出さず、「地図を開く」で見てもらう */}
      {!landscape && (
        <OsmMap lat={spot.lat} lng={spot.lng} title={`${spot.name}の地図`} className={styles.map} />
      )}
    </section>
  )

  if (landscape) {
    // 写真を左に、行き先の名前とボタンを右に並べる
    return (
      <Screen orientation="landscape">
        <div className={styles.row}>
          {photo}
          <div className={styles.side}>
            {info}
            {actions}
            <div className={styles.sideTop}>{restart}</div>
          </div>
        </div>
      </Screen>
    )
  }

  return (
    <Screen orientation="portrait" className={styles.portrait}>
      <div className={styles.top}>
        <ScreenHeader className={styles.logo} />
      </div>
      {photo}
      {info}
      <div className={styles.action}>{actions}</div>
      {restart}
    </Screen>
  )
}
