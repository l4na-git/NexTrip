import { useCallback, useSyncExternalStore } from 'react'

export function useMediaQuery(query: string) {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mql = window.matchMedia(query)
      mql.addEventListener('change', onChange)
      return () => mql.removeEventListener('change', onChange)
    },
    [query],
  )
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  )
}

// 横の形にするのは、横向きのスマホのように高さが足りないときだけ。PC やタブレットは縦の形の方が、中身を大きく見せられる
export const SHORT_LANDSCAPE = '(orientation: landscape) and (max-height: 500px)'

// タッチ操作が主体の端末(スマホ)が縦向きのときだけ true。PC では常に false。
export function useNeedsRotate() {
  const isTouch = useMediaQuery('(pointer: coarse) and (hover: none)')
  const isPortrait = useMediaQuery('(orientation: portrait)')
  return isTouch && isPortrait
}
