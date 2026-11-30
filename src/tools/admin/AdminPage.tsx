import { useEffect, useState } from 'react'
import type { Catalog } from '../../application/tripSession'
import type { Keyword } from '../../domain/model'
import { parseCatalog } from '../../infrastructure/catalog'
import { OsmMap } from '../../ui/components/OsmMap'
import { idProblem, imageUsers, keywordCounts, keywordUsers, move, nextSpotId, spotsInImageOrder, toggle } from './edit'
import styles from './AdminPage.module.css'

const ENDPOINT = '/__admin/catalog'
// 新しいスポットの最初の位置(さいたま市役所のあたり)。追加したあと地図を見て直す
const DEFAULT_POSITION = { lat: 35.8617, lng: 139.6455 }

type Status = { kind: 'info' | 'error' | 'success'; text: string }

export function AdminPage() {
  const [catalog, setCatalog] = useState<Catalog | null>(null)
  // 最後に読み込んだ・保存した内容。保存していない変更があるかの比較に使う
  const [saved, setSaved] = useState('')
  const [status, setStatus] = useState<Status>({ kind: 'info', text: '読み込み中…' })

  useEffect(() => {
    fetch(ENDPOINT)
      .then((res) => (res.ok ? res.json() : Promise.reject(new Error(`読み込めませんでした(${res.status})`))))
      .then((json: unknown) => {
        const loaded = parseCatalog(json)
        setCatalog(loaded)
        setSaved(JSON.stringify(loaded))
        setStatus({ kind: 'info', text: '' })
      })
      .catch((error: unknown) => setStatus({ kind: 'error', text: message(error) }))
  }, [])

  const dirty = catalog !== null && JSON.stringify(catalog) !== saved

  // 閉じる・再読み込みで、保存していない変更を失わないように確かめる
  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const save = async () => {
    if (!catalog) return
    try {
      // サーバーでも同じ確認をするが、送る前に確かめて、理由をすぐ出す
      parseCatalog(catalog)
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(catalog),
      })
      if (!res.ok) throw new Error(await res.text())
      setSaved(JSON.stringify(catalog))
      setStatus({ kind: 'success', text: `保存しました(src/data/catalog.json)。git diff で確認してコミットしてください` })
    } catch (error) {
      setStatus({ kind: 'error', text: `保存できませんでした: ${message(error)}` })
    }
  }

  return (
    <div className={styles.page}>
      <p className={styles.banner}>開発用ページです。本番ビルドには含まれません。</p>
      <header className={styles.bar}>
        <h1 className={styles.title}>データの管理</h1>
        <span className={styles.dirty}>{dirty ? '保存していない変更があります' : ''}</span>
        <button type="button" className={styles.button} onClick={save} disabled={!dirty}>
          保存
        </button>
      </header>
      {status.text && (
        <p className={`${styles.status} ${styles[status.kind]}`} role={status.kind === 'error' ? 'alert' : 'status'}>
          {status.text}
        </p>
      )}
      {catalog && (
        <>
          <KeywordSection catalog={catalog} onChange={setCatalog} />
          <MatrixSection catalog={catalog} onChange={setCatalog} />
          <ImageSection catalog={catalog} onChange={setCatalog} />
          <SpotSection catalog={catalog} onChange={setCatalog} />
        </>
      )}
    </div>
  )
}

type SectionProps = {
  catalog: Catalog
  onChange: (catalog: Catalog) => void
}

function KeywordSection({ catalog, onChange }: SectionProps) {
  const [id, setId] = useState('')
  const [label, setLabel] = useState('')
  const problem = id === '' ? null : idProblem(id, catalog.keywords.map((k) => k.id))

  const update = (index: number, keyword: Keyword) =>
    onChange({ ...catalog, keywords: catalog.keywords.map((k, i) => (i === index ? keyword : k)) })

  const add = () => {
    onChange({ ...catalog, keywords: [...catalog.keywords, { id, label: label.trim() }] })
    setId('')
    setLabel('')
  }

  return (
    <section className={styles.card}>
      <h2 className={styles.heading}>キーワード({catalog.keywords.length})</h2>
      <ul className={styles.rows}>
        {catalog.keywords.map((keyword, index) => {
          const users = keywordUsers(catalog, keyword.id)
          return (
            <li key={keyword.id} className={styles.row}>
              <code className={styles.id}>{keyword.id}</code>
              <input
                className={styles.input}
                aria-label={`${keyword.id} の表示名`}
                value={keyword.label}
                onChange={(e) => update(index, { ...keyword, label: e.target.value })}
              />
              <span className={styles.note} title={users.join('、')}>
                {users.length} か所で使用
              </span>
              <button
                type="button"
                className={styles.ghost}
                disabled={users.length > 0}
                title={users.length > 0 ? `使われているので削除できません: ${users.join('、')}` : undefined}
                onClick={() => onChange({ ...catalog, keywords: catalog.keywords.filter((_, i) => i !== index) })}
              >
                削除
              </button>
            </li>
          )
        })}
      </ul>
      <div className={styles.add}>
        <input className={styles.input} aria-label="新しいキーワードの id" placeholder="id(例: night)" value={id} onChange={(e) => setId(e.target.value)} />
        <input className={styles.input} aria-label="新しいキーワードの表示名" placeholder="表示名(例: 夜景)" value={label} onChange={(e) => setLabel(e.target.value)} />
        <button type="button" className={styles.ghost} disabled={id === '' || problem !== null || label.trim() === ''} onClick={add}>
          キーワードを追加
        </button>
        {problem && <span className={styles.problem}>{problem}</span>}
      </div>
    </section>
  )
}

function ImageSection({ catalog, onChange }: SectionProps) {
  const [id, setId] = useState('')
  const [label, setLabel] = useState('')
  const problem = id === '' ? null : idProblem(id, catalog.images.flatMap((m) => [m.id, m.placeType]))

  const setImages = (images: Catalog['images']) => onChange({ ...catalog, images })

  const add = () => {
    setImages([...catalog.images, { id, placeType: id, label: label.trim(), image: { src: null }, keywordIds: [] }])
    setId('')
    setLabel('')
  }

  return (
    <section className={styles.card}>
      <h2 className={styles.heading}>雰囲気画像({catalog.images.length})</h2>
      <p className={styles.note}>候補画面ではこの順に出ます(1 枚 3 秒)。</p>
      <ul className={styles.rows}>
        {catalog.images.map((image, index) => {
          const users = imageUsers(catalog, image.placeType)
          const update = (patch: Partial<typeof image>) =>
            setImages(catalog.images.map((m, i) => (i === index ? { ...m, ...patch } : m)))
          return (
            <li key={image.id} className={styles.item}>
              <div className={styles.row}>
                <code className={styles.id}>{image.id}</code>
                <input
                  className={styles.input}
                  aria-label={`${image.id} の表示名`}
                  value={image.label}
                  onChange={(e) => update({ label: e.target.value })}
                />
                <span className={styles.note}>スポット {users.length} 件</span>
                <button type="button" className={styles.ghost} aria-label={`${image.label} を上へ`} disabled={index === 0} onClick={() => setImages(move(catalog.images, index, -1))}>
                  ↑
                </button>
                <button
                  type="button"
                  className={styles.ghost}
                  aria-label={`${image.label} を下へ`}
                  disabled={index === catalog.images.length - 1}
                  onClick={() => setImages(move(catalog.images, index, 1))}
                >
                  ↓
                </button>
                <button
                  type="button"
                  className={styles.ghost}
                  disabled={users.length > 0}
                  title={users.length > 0 ? `スポットが属しているので削除できません: ${users.join('、')}` : undefined}
                  onClick={() => setImages(catalog.images.filter((_, i) => i !== index))}
                >
                  削除
                </button>
              </div>
            </li>
          )
        })}
      </ul>
      <div className={styles.add}>
        <input className={styles.input} aria-label="新しい画像の id" placeholder="id(例: nightview)" value={id} onChange={(e) => setId(e.target.value)} />
        <input className={styles.input} aria-label="新しい画像の表示名" placeholder="表示名(例: 夜景・展望台)" value={label} onChange={(e) => setLabel(e.target.value)} />
        <button type="button" className={styles.ghost} disabled={id === '' || problem !== null || label.trim() === ''} onClick={add}>
          画像を追加
        </button>
        {problem && <span className={styles.problem}>{problem}</span>}
      </div>
    </section>
  )
}

function SpotSection({ catalog, onChange }: SectionProps) {
  // 地図は 1 件ずつ開く。全件分の地図を一度に読み込まないため
  const [mapOpen, setMapOpen] = useState<string | null>(null)
  const [newPlaceType, setNewPlaceType] = useState(catalog.images[0]?.placeType ?? '')
  const labelOf = new Map(catalog.images.map((m) => [m.placeType, m.label]))
  const sorted = spotsInImageOrder(catalog)

  const setSpots = (spots: Catalog['spots']) => onChange({ ...catalog, spots })

  const add = () => {
    const id = nextSpotId(catalog, newPlaceType)
    setSpots([...catalog.spots, { id, name: '新しいスポット', placeType: newPlaceType, keywordIds: [], ...DEFAULT_POSITION }])
    setMapOpen(id)
  }

  return (
    <section className={styles.card}>
      <h2 className={styles.heading}>スポット({catalog.spots.length})</h2>
      <ul className={styles.rows}>
        {sorted.map(({ spot, index }) => {
          const update = (patch: Partial<typeof spot>) =>
            setSpots(catalog.spots.map((s, i) => (i === index ? { ...s, ...patch } : s)))
          return (
            <li key={spot.id} className={styles.item}>
              <div className={styles.row}>
                <code className={styles.id}>{spot.id}</code>
                <input
                  className={`${styles.input} ${styles.wide}`}
                  aria-label={`${spot.id} の名前`}
                  value={spot.name}
                  onChange={(e) => update({ name: e.target.value })}
                />
                <select
                  className={styles.input}
                  aria-label={`${spot.name} の画像の種類`}
                  value={spot.placeType}
                  onChange={(e) => update({ placeType: e.target.value })}
                >
                  {catalog.images.map((m) => (
                    <option key={m.placeType} value={m.placeType}>
                      {m.label}
                    </option>
                  ))}
                </select>
                <button type="button" className={styles.ghost} onClick={() => setSpots(catalog.spots.filter((_, i) => i !== index))}>
                  削除
                </button>
              </div>
              <div className={styles.row}>
                <label className={styles.field}>
                  緯度
                  <input className={styles.input} type="number" step="0.000001" value={spot.lat} onChange={(e) => update({ lat: e.target.valueAsNumber })} />
                </label>
                <label className={styles.field}>
                  経度
                  <input className={styles.input} type="number" step="0.000001" value={spot.lng} onChange={(e) => update({ lng: e.target.valueAsNumber })} />
                </label>
                <button
                  type="button"
                  className={styles.ghost}
                  aria-expanded={mapOpen === spot.id}
                  onClick={() => setMapOpen(mapOpen === spot.id ? null : spot.id)}
                >
                  {mapOpen === spot.id ? '地図を閉じる' : '地図で確認'}
                </button>
                <span className={styles.note}>{labelOf.get(spot.placeType) ?? '画像がありません'}</span>
              </div>
              {mapOpen === spot.id && Number.isFinite(spot.lat) && Number.isFinite(spot.lng) && (
                <OsmMap lat={spot.lat} lng={spot.lng} title={`${spot.name}の地図`} className={styles.map} />
              )}
            </li>
          )
        })}
      </ul>
      <div className={styles.add}>
        <select className={styles.input} aria-label="新しいスポットの画像の種類" value={newPlaceType} onChange={(e) => setNewPlaceType(e.target.value)}>
          {catalog.images.map((m) => (
            <option key={m.placeType} value={m.placeType}>
              {m.label}
            </option>
          ))}
        </select>
        <button type="button" className={styles.ghost} disabled={newPlaceType === ''} onClick={add}>
          スポットを追加
        </button>
      </div>
    </section>
  )
}

// 行(画像・スポット)× 列(キーワード)の対応表。マスを押して付け外しし、列ごとの件数で偏りを見る
function MatrixSection({ catalog, onChange }: SectionProps) {
  const keywordIds = catalog.keywords.map((k) => k.id)
  const spotCounts = keywordCounts(catalog.spots, keywordIds)
  const imageCounts = keywordCounts(catalog.images, keywordIds)
  const labelOf = new Map(catalog.images.map((m) => [m.placeType, m.label]))

  const setImageKeywords = (index: number, ids: string[]) =>
    onChange({ ...catalog, images: catalog.images.map((m, i) => (i === index ? { ...m, keywordIds: ids } : m)) })
  const setSpotKeywords = (index: number, ids: string[]) =>
    onChange({ ...catalog, spots: catalog.spots.map((s, i) => (i === index ? { ...s, keywordIds: ids } : s)) })

  const cells = (name: string, selected: string[], set: (ids: string[]) => void) =>
    catalog.keywords.map((keyword) => (
      <td key={keyword.id} className={styles.cell}>
        <input
          type="checkbox"
          aria-label={`${name} に ${keyword.label}`}
          checked={selected.includes(keyword.id)}
          onChange={(e) => set(toggle(selected, keyword.id, e.target.checked))}
        />
      </td>
    ))

  return (
    <section className={styles.card}>
      <h2 className={styles.heading}>キーワードの対応表</h2>
      <p className={styles.note}>マスを押すと付け外しできます。キーワードの多い画像・スポットほど点数が高くなるので、数をそろえるのがおすすめです。</p>
      <div className={styles.matrixScroll}>
        <table className={styles.matrix}>
          <thead>
            <tr>
              <th scope="col" className={styles.rowHead}>
                名前
              </th>
              {catalog.keywords.map((keyword) => (
                <th key={keyword.id} scope="col">
                  {keyword.label}
                </th>
              ))}
              <th scope="col">数</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <th scope="colgroup" colSpan={keywordIds.length + 2} className={styles.group}>
                雰囲気画像
              </th>
            </tr>
            {catalog.images.map((image, index) => (
              <tr key={image.id}>
                <th scope="row" className={styles.rowHead}>
                  {image.label}
                </th>
                {cells(image.label, image.keywordIds, (ids) => setImageKeywords(index, ids))}
                <td className={styles.cell}>{image.keywordIds.length}</td>
              </tr>
            ))}
            <tr>
              <th scope="colgroup" colSpan={keywordIds.length + 2} className={styles.group}>
                スポット
              </th>
            </tr>
            {spotsInImageOrder(catalog).map(({ spot, index }) => (
              <tr key={spot.id}>
                <th scope="row" className={styles.rowHead}>
                  {spot.name}
                  <span className={styles.sub}>{labelOf.get(spot.placeType)}</span>
                </th>
                {cells(spot.name, spot.keywordIds, (ids) => setSpotKeywords(index, ids))}
                <td className={styles.cell}>{spot.keywordIds.length}</td>
              </tr>
            ))}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" className={styles.rowHead}>
                スポット数(画像数)
              </th>
              {keywordIds.map((id) => (
                <td key={id} className={`${styles.cell} ${spotCounts[id] === 0 ? styles.zero : ''}`}>
                  {spotCounts[id]}({imageCounts[id]})
                </td>
              ))}
              <td />
            </tr>
          </tfoot>
        </table>
      </div>
    </section>
  )
}

function message(error: unknown) {
  return error instanceof Error ? error.message : String(error)
}
