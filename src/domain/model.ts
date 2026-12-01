export type Keyword = {
  id: string
  label: string
}

export type AtmosphereImage = {
  id: string
  // 画面に出す名前
  label: string
  // 画像の入る場所。null の間はプレースホルダーを表示する
  image: { src: string | null }
  // 雰囲気キーワードの入る場所。keywords の id を指定する
  keywordIds: string[]
}

export type Spot = {
  id: string
  name: string
  keywordIds: string[]
  lat: number
  lng: number
}
