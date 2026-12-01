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

// スポットの写真。Wikimedia Commons などから選び、出典の表示に要る情報も持つ
export type Photo = {
  src: string
  // 作品のタイトル。CC BY-SA 3.0 では、付いていれば出典に出す必要がある
  title: string
  author: string
  license: string
  licenseUrl: string | null
  // 写真の元のページ(Commons のファイルページなど)
  sourceUrl: string
}

export type Spot = {
  id: string
  name: string
  keywordIds: string[]
  lat: number
  lng: number
  // ない間は仮置きを出す
  photo?: Photo
}
