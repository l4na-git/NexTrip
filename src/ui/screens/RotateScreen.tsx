import phoneIcon from '../assets/phone-landscape.svg'
import { Screen } from '../components/Screen'
import styles from './RotateScreen.module.css'

const causes = [
  {
    title: '画面の向きがロックされていませんか？',
    body: '設定で向きのロックをオフ（自動回転をオン）にしてください。',
  },
  {
    title: 'LINE や Instagram の中で開いていませんか？',
    body: 'アプリによっては横になりません。「ブラウザで開く」から Safari や Chrome で開き直してください。',
  },
]

export function RotateScreen() {
  return (
    <Screen orientation="portrait">
      <div className={styles.message} role="status">
        {/* Figma の点線のスマホと矢印の代わりに、縦から横へ回して向きを伝える */}
        <span className={styles.figure}>
          <img className={styles.phone} src={phoneIcon} alt="" width={112} height={64} />
        </span>
        {/* タブレットでも出るので「スマホ」ではなく「画面」と書く */}
        <h1 className={styles.title}>画面を横にしてね</h1>
        <p className={styles.lead}>みんなで画面を見やすくするためです。</p>
      </div>
      <section className={styles.sheet}>
        <h2 className={styles.sheetTitle}>横にしても変わらないときは</h2>
        {/* list-style: none だと Safari がリストとして読み上げないので、role で伝える */}
        <ol className={styles.causes} role="list">
          {causes.map((cause) => (
            <li key={cause.title} className={styles.cause}>
              <p className={styles.causeTitle}>{cause.title}</p>
              <p className={styles.causeBody}>{cause.body}</p>
            </li>
          ))}
        </ol>
      </section>
    </Screen>
  )
}
