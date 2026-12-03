import cameraIcon from '../assets/camera.svg'
import clockIcon from '../assets/clock.svg'
import phoneIcon from '../assets/phone.svg'
import stopIcon from '../assets/stop.svg'
import { Button } from '../components/Button'
import { Screen } from '../components/Screen'
import { ScreenHeader } from '../components/ScreenHeader'
import styles from './ConsentScreen.module.css'

// カメラが動くのは準備(check)と写真を見る間(candidate)だけ。「やめる」で最初の画面に戻るとカメラも止まる
const points = [
  { icon: clockIcon, title: '使うのは、準備と写真を見る間だけ', body: '写真を見終わると、カメラは止まります' },
  // PC やタブレットでも使えるので「スマホ」ではなく「端末」と書く
  { icon: phoneIcon, title: 'この端末の中だけで処理', body: '顔画像は保存も送信もしません' },
  { icon: stopIcon, title: 'いつでもやめられる', body: '「やめる」ボタンで、カメラは止まります' },
]

type Props = {
  onAgree: () => void
  onDecline: () => void
}

// 説明を読む画面なので縦向きで出す。横向きが前提のカメラ確認へ進むときに「画面を横にしてください」が出る
export function ConsentScreen({ onAgree, onDecline }: Props) {
  return (
    <Screen orientation="portrait">
      <ScreenHeader className={styles.header} />
      <section className={styles.explanation}>
        <span className={styles.cameraCircle}>
          <img src={cameraIcon} alt="" width={28} height={28} />
        </span>
        <h1 className={styles.title}>
          カメラで、
          <br />
          みんなの笑顔を見ます
        </h1>
        <p className={styles.lead}>
          写真を見たときの笑顔をもとに、
          <br />
          みんなに合いそうな行き先の候補を出します。
        </p>
        <ul className={styles.points}>
          {points.map((point) => (
            <li key={point.title} className={styles.point}>
              <span className={styles.pointIcon}>
                <img src={point.icon} alt="" width={20} height={20} />
              </span>
              <div className={styles.pointText}>
                <p className={styles.pointTitle}>{point.title}</p>
                <p className={styles.pointBody}>{point.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>
      <div className={styles.sheet}>
        {/* 本物の確認はブラウザごとに見た目もボタン名も違うので、イメージは出さず文で伝える */}
        <p className={styles.notice}>
          このあとブラウザの確認で、
          <br />
          カメラを「許可」してください
        </p>
        <Button size="lg" fullWidth onClick={onAgree}>
          わかった
        </Button>
        <button type="button" className={styles.decline} onClick={onDecline}>
          やめる（最初の画面に戻る）
        </button>
        <p className={styles.note}>カメラを使わない場合、このアプリは利用できません。</p>
      </div>
    </Screen>
  )
}
