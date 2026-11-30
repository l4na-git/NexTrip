import { Button } from '../components/Button'
import { Placeholder } from '../components/Placeholder'
import { Screen } from '../components/Screen'
import { ScreenHeader } from '../components/ScreenHeader'
import styles from './StartScreen.module.css'

const DATA_SOURCE_URL = 'https://opendata.pref.saitama.lg.jp/datasets/1013'

const steps =['条件を決める', 'カメラで確認する', '候補を比べて決定']

type Props = {
  onStart: () => void
}

export function StartScreen({ onStart }: Props) {
  return (
    <Screen orientation="portrait">
      <section className={styles.intro}>
        <ScreenHeader className={styles.header} />
        <h1 className={styles.title}>
          次のおでかけを
          <br />
          みんなで決めよう
        </h1>
        <p className={styles.lead}>
          1台のスマホを囲んで、表情の反応も参考にしながら候補を選びます。
        </p>
      </section>

      <Placeholder label="［イラスト ］" className={styles.illustration} />

      <section className={styles.how}>
        <h2 className={styles.howTitle}>進め方</h2>
        <ol className={styles.steps}>
          {steps.map((step, i) => (
            <li key={step} className={styles.step}>
              <span className={styles.number}>{i + 1}</span>
              {step}
            </li>
          ))}
        </ol>
      </section>

      <div className={styles.action}>
        <Button size="lg" fullWidth onClick={onStart}>
          はじめる
        </Button>
        {/* 公共データ利用規約（第1.0版）で、出典と加工したことの記載が求められている */}
        <p className={styles.credit}>
          おでかけ先の候補は、埼玉県のオープンデータをもとに選んでいます。
          <br />
          出典：
          <a href={DATA_SOURCE_URL} target="_blank" rel="noopener noreferrer">
            「【埼玉県】観光地情報（TTLデータ）」
          </a>
          （埼玉県オープンデータポータルサイト）を加工して作成
        </p>
      </div>
    </Screen>
  )
}
