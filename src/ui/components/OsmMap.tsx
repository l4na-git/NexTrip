// 目的地の周りが見える広さ(緯度・経度の差)
const MAP_SPAN = 0.01

type Props = {
  lat: number
  lng: number
  // 読み上げで何の地図か分かるようにする(例: 「平林寺の地図」)
  title: string
  className?: string
}

// ピン付きの地図。キーがいらない OpenStreetMap の埋め込みを使う。出典は埋め込みの中に出る
export function OsmMap({ lat, lng, title, className }: Props) {
  const bbox = [lng - MAP_SPAN, lat - MAP_SPAN, lng + MAP_SPAN, lat + MAP_SPAN].join(',')
  const src = `https://www.openstreetmap.org/export/embed.html?bbox=${bbox}&layer=mapnik&marker=${lat},${lng}`
  return <iframe className={className} src={src} title={title} loading="lazy" />
}
