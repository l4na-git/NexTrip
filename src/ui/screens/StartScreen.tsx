import { useEffect, useRef, useState } from 'react'
import type { Keyword, Spot } from '../../domain/model'
import checkIcon from '../assets/check.svg'
import { Button } from '../components/Button'
import { PhotoCredit } from '../components/PhotoCredit'
import { PolaroidStack } from '../components/PolaroidStack'
import styles from './StartScreen.module.css'

const DATA_SOURCE_URL = 'https://opendata.pref.saitama.lg.jp/datasets/1013'

// ポラロイドで最初に出すスポットの id
const HERO_SPOT_ID = '8'

// おすすめの組み合わせ。名前と写真はカタログから引き、写真は先頭のスポットのものを出す
const places = [
  { title: '自然でのんびり', keywordIds: ['nature', 'relax'], spotIds: ['2', '10', '6'] },
  { title: '歴史とレトロをめぐる', keywordIds: ['retro', 'art'], spotIds: ['7', '8', '3'] },
  { title: '食べ歩きでにぎやかに', keywordIds: ['gourmet', 'lively'], spotIds: ['4', '5'] },
  { title: '思いきり体を動かす', keywordIds: ['active', 'scenic'], spotIds: ['1', '11'] },
  { title: '温泉でひと休み', keywordIds: ['relax', 'retro'], spotIds: ['12'] },
]

const privacy = [
  { title: '顔画像は保存しません', body: '映像を記録したり、送ったりすることはありません。' },
  // PC やタブレットでも使えるので「スマホ」ではなく「端末」と書く
  { title: '顔検出は端末の中で処理', body: '計算はすべてこの端末の中で行います。' },
  {
    title: '使うのは、準備と写真を見る間だけ',
    body: '写真を見終わると、カメラは止まります。いつでも途中でやめられます。',
  },
]

// カード 1 枚ぶんの送り幅(幅と間)は、表示されたカードから測る
function cardStep(carousel: HTMLElement) {
  const [a, b] = carousel.children as HTMLCollectionOf<HTMLElement>
  return b ? b.offsetLeft - a.offsetLeft : 1
}

type Props = {
  spots: Spot[]
  keywords: Keyword[]
  imageCount: number
  onStart: () => void
}

export function StartScreen({ spots, keywords, imageCount, onStart }: Props) {
  const spotById = new Map(spots.map((s) => [s.id, s]))
  const keywordLabels = new Map(keywords.map((k) => [k.id, k.label]))
  const steps = ['みんなで画面をのぞく', `${imageCount}枚の写真に、素直に反応する`, 'いちばん盛り上がった場所へ']
  const [placeIndex, setPlaceIndex] = useState(0)
  const carousel = useRef<HTMLUListElement>(null)

  // PC のマウスでも動かせるように、ドラッグとホイールでカードを送る(指では元から横に動く)
  useEffect(() => {
    const el = carousel.current
    if (!el) return
    const atEnd = () => el.scrollLeft + el.clientWidth >= el.scrollWidth - 1
    // 最後のカードは左端まで寄らないので、右端にいたら最後のカードとみなす
    const current = () => (atEnd() ? el.children.length - 1 : Math.round(el.scrollLeft / cardStep(el)))
    const goTo = (index: number) => el.scrollTo({ left: index * cardStep(el) })

    let wheelUntil = 0
    const onWheel = (e: WheelEvent) => {
      // 横向きのスクロール(トラックパッド)はそのまま
      if (Math.abs(e.deltaX) >= Math.abs(e.deltaY)) return
      const dir = e.deltaY > 0 ? 1 : -1
      // 端まで来たら、ページの縦スクロールに戻す
      if ((dir < 0 && el.scrollLeft <= 0) || (dir > 0 && atEnd())) return
      e.preventDefault()
      // トラックパッドは 1 回で何度も届くので、少しの間は 1 枚ぶんしか送らない
      if (e.timeStamp < wheelUntil) return
      wheelUntil = e.timeStamp + 400
      goTo(current() + dir)
    }

    let drag: { id: number; x: number; left: number; moved: boolean } | null = null
    const onDown = (e: PointerEvent) => {
      if (e.pointerType === 'mouse' && e.button === 0) {
        drag = { id: e.pointerId, x: e.clientX, left: el.scrollLeft, moved: false }
      }
    }
    const onMove = (e: PointerEvent) => {
      if (!drag || e.pointerId !== drag.id) return
      // カルーセルの外でボタンを離したときは、離したことが届かないのでここで終える
      if ((e.buttons & 1) === 0) {
        drag = null
        return
      }
      const dx = e.clientX - drag.x
      if (!drag.moved) {
        // 少し動くまではクリック(出典のリンク)として扱う
        if (Math.abs(dx) < 5) return
        drag.moved = true
        // 以後のクリックはカルーセルに届き、引いて離してもリンクは開かない
        el.setPointerCapture(e.pointerId)
        el.classList.add(styles.dragging)
        window.getSelection()?.removeAllRanges()
      }
      el.scrollLeft = drag.left - dx
    }
    const onUp = () => {
      if (drag?.moved) {
        el.classList.remove(styles.dragging)
        goTo(current())
      }
      drag = null
    }
    // 写真をつかんだときに、画像そのもののドラッグが始まらないようにする
    const onDragStart = (e: DragEvent) => e.preventDefault()

    el.addEventListener('wheel', onWheel, { passive: false })
    el.addEventListener('pointerdown', onDown)
    el.addEventListener('pointermove', onMove)
    el.addEventListener('pointerup', onUp)
    el.addEventListener('pointercancel', onUp)
    el.addEventListener('dragstart', onDragStart)
    return () => {
      el.removeEventListener('wheel', onWheel)
      el.removeEventListener('pointerdown', onDown)
      el.removeEventListener('pointermove', onMove)
      el.removeEventListener('pointerup', onUp)
      el.removeEventListener('pointercancel', onUp)
      el.removeEventListener('dragstart', onDragStart)
    }
  }, [])

  // 上と下の「はじめる」がどちらも全部は見えていない間だけ、画面の下にボタンを出す
  const heroCta = useRef<HTMLDivElement>(null)
  const lastCta = useRef<HTMLDivElement>(null)
  const [showFixed, setShowFixed] = useState(false)
  useEffect(() => {
    const visible = new Set<Element>()
    // 一部が見切れているボタンは見えていないものとして扱い、下に押せるボタンを出す
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.intersectionRatio >= 0.99) visible.add(e.target)
          else visible.delete(e.target)
        }
        setShowFixed(visible.size === 0)
      },
      // 端数で 1 にちょうど届かないことがあるので、0.99 でも知らせてもらう
      { threshold: [0, 0.99, 1] },
    )
    for (const el of [heroCta.current, lastCta.current]) if (el) observer.observe(el)
    return () => observer.disconnect()
  }, [])

  return (
    <main className={styles.page}>
      <section className={styles.hero}>
        <div className={styles.heroTop}>
          <p className={styles.logo}>NexTrip</p>
          <p className={styles.chip}>埼玉のおでかけ先 {spots.length}か所</p>
        </div>
        <h1 className={styles.title}>
          次、
          <br />
          どこ行く？
        </h1>
        <p className={styles.lead}>
          写真をめくって、みんながいちばん
          <br />
          笑顔になった場所へ。
        </p>

        <PolaroidStack spots={spots} firstSpotId={HERO_SPOT_ID} />

        <div ref={heroCta} className={styles.heroAction}>
          <Button size="lg" fullWidth onClick={onStart}>
            みんなではじめる
          </Button>
        </div>
        <a href="#how" className={styles.howLink}>
          使い方を見る ↓
        </a>
      </section>

      <section id="how" className={styles.how}>
        <div className={styles.heading}>
          <p className={styles.eyebrow}>HOW IT WORKS</p>
          <h2 className={styles.headingLarge}>
            迷ったら、
            <br />
            笑顔におまかせ。
          </h2>
        </div>
        <ol className={styles.steps}>
          {steps.map((step, i) => (
            <li key={step} className={styles.step}>
              <span className={styles.stepNumber}>{i + 1}</span>
              {step}
            </li>
          ))}
        </ol>
        <p className={styles.facts}>
          スマホ1台<span aria-hidden="true">·</span>写真{imageCount}枚<span aria-hidden="true">·</span>約1分
        </p>
      </section>

      <section className={styles.places}>
        <div className={styles.heading}>
          <p className={styles.eyebrow}>PLACES</p>
          <h2 className={styles.headingMedium}>
            こんな場所を
            <br />
            おすすめします
          </h2>
          <p className={styles.headingLead}>
            その日の気分に合う場所を、埼玉県のオープンデータから選んだ{spots.length}か所の中から見つけます。
          </p>
        </div>
        <ul
          ref={carousel}
          className={styles.carousel}
          onScroll={(e) => {
            const el = e.currentTarget
            // 最後のカードは左端まで寄らないので、右端に着いたら最後とみなす
            const atEnd = el.scrollLeft + el.clientWidth >= el.scrollWidth - 1
            setPlaceIndex(atEnd ? places.length - 1 : Math.round(el.scrollLeft / cardStep(el)))
          }}
        >
          {places.map((place) => {
            const placeSpots = place.spotIds.flatMap((id) => spotById.get(id) ?? [])
            const photo = placeSpots[0]?.photo
            return (
              <li key={place.title} className={styles.placeCard}>
                <div className={styles.placeBody}>
                  {photo ? (
                    <img src={photo.src} alt="" loading="lazy" className={styles.placePhoto} />
                  ) : (
                    <div className={styles.placePhoto} />
                  )}
                  <div className={styles.placeText}>
                    <h3 className={styles.placeTitle}>{place.title}</h3>
                    <div className={styles.tags}>
                      {place.keywordIds.map((id) => (
                        <span key={id} className={`${styles.tag} ${styles[`tag-${id}`]}`}>
                          # {keywordLabels.get(id)}
                        </span>
                      ))}
                    </div>
                    <p className={styles.placeSpots}>{placeSpots.map((s) => s.name).join('、')}</p>
                  </div>
                </div>
                {photo && <PhotoCredit photo={photo} className={styles.placeCredit} />}
              </li>
            )
          })}
        </ul>
        <div className={styles.dots} aria-hidden="true">
          {places.map((place, i) => (
            <span key={place.title} className={i === placeIndex ? styles.dotActive : styles.dot} />
          ))}
        </div>
      </section>

      <section className={styles.privacy}>
        <div className={styles.heading}>
          <p className={styles.eyebrow}>PRIVACY</p>
          <h2 className={styles.headingMedium}>
            カメラは、笑顔を
            <br />
            見つけるためだけに。
          </h2>
        </div>
        <ul className={styles.privacyList}>
          {privacy.map((item) => (
            <li key={item.title} className={styles.privacyItem}>
              <span className={styles.checkCircle}>
                <img src={checkIcon} alt="" width={16} height={16} />
              </span>
              <div className={styles.privacyText}>
                <p className={styles.privacyTitle}>{item.title}</p>
                <p className={styles.privacyBody}>{item.body}</p>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className={styles.last}>
        <h2 className={styles.lastTitle}>さあ、どこ行く？</h2>
        <p className={styles.lastLead}>準備はスマホ1台と、いつものメンバーだけ。</p>
        <div ref={lastCta} className={styles.lastAction}>
          <Button size="lg" fullWidth onClick={onStart}>
            みんなではじめる
          </Button>
        </div>
      </section>

      <footer className={styles.footer}>
        <p className={styles.footerLogo}>NexTrip</p>
        {/* 公共データ利用規約（第1.0版）で、出典と加工したことの記載が求められている */}
        <p className={styles.footerText}>
          おでかけ先の候補は
          <a href={DATA_SOURCE_URL} target="_blank" rel="noopener noreferrer">
            「【埼玉県】観光地情報（TTLデータ）」
          </a>
          （埼玉県オープンデータポータルサイト）を加工して作成しています。
          <br />
          写真は Wikimedia Commons のものを使い、それぞれの写真に作者とライセンスを記載しています。
        </p>
      </footer>

      {showFixed && (
        <div className={styles.fixedBar}>
          <Button size="lg" fullWidth onClick={onStart}>
            みんなではじめる
          </Button>
        </div>
      )}
    </main>
  )
}

