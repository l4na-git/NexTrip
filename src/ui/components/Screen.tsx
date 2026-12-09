import type { ReactNode } from 'react'
import styles from './Screen.module.css'

type Props = {
  orientation: 'portrait' | 'landscape'
  // 画面ごとに外枠へ足す指定(画像を画面いっぱいに敷くときなど)
  className?: string
  children: ReactNode
}

export function Screen({ orientation, className, children }: Props) {
  return (
    <main className={[styles.screen, styles[orientation], className].filter(Boolean).join(' ')}>
      {/* 横向きは、背景を画面の高さいっぱいに塗り、中身は高さを抑えて上下の真ん中に置く */}
      {orientation === 'landscape' ? <div className={styles.frame}>{children}</div> : children}
    </main>
  )
}
