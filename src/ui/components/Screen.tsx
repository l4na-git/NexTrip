import type { ReactNode } from 'react'
import styles from './Screen.module.css'

type Props = {
  orientation: 'portrait' | 'landscape'
  children: ReactNode
}

export function Screen({ orientation, children }: Props) {
  return (
    <main className={`${styles.screen} ${styles[orientation]}`}>
      {/* 横向きは、背景を画面の高さいっぱいに塗り、中身は高さを抑えて上下の真ん中に置く */}
      {orientation === 'landscape' ? <div className={styles.frame}>{children}</div> : children}
    </main>
  )
}
