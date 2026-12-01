import { Fragment, useEffect, useRef, useState } from 'react'
import type { Catalog } from '../../application/tripSession'
import { parseCatalog } from '../../infrastructure/catalog'
import { OsmMap } from '../../ui/components/OsmMap'
import { groupSpots, idProblem, imageUsers, keywordCounts, keywordUsers, move, nextSpotId, toggle } from './edit'
import styles from './AdminPage.module.css'

const ENDPOINT = '/__admin/catalog'
// 新しいスポットの最初の位置(さいたま市役所のあたり)。追加したあと地図を見て直す
const DEFAULT_POSITION = { lat: 35.8617, lng: 139.6455 }

const SECTIONS = [
  { id: 'matrix', label: '対応表' },
  { id: 'spots', label: 'スポット' },
  { id: 'images', label: '雰囲気画像' },
  { id: 'keywords', label: 'キーワード' },
]

type Status = { kind: 'error' | 'success'; text: string }

export function AdminPage() {
  const [catalog, setCatalog] = useState<Catalog | null>(null)
  // 最後に読み込んだ・保存した内容。保存していない変更があるかの比較に使う
  const [saved, setSaved] = useState('')
  const [status, setStatus] = useState<Status | null>(null)
  // 通信中に続けて押され、同じ保存が何回も飛ばないようにする
  const [saving, setSaving] = useState(false)
  // 読み込んだ(保存した)ときのファイルの中身。外でファイルが変わっていたら上書きしないよう、保存に添える
  const [base, setBase] = useState('')
  // 数値として読めない座標の欄(「スポットの id:lat」の形)。ある間は保存させない
  const [invalidFields, setInvalidFields] = useState<ReadonlySet<string>>(new Set())

  useEffect(() => {
    fetch(ENDPOINT)
      .then((res) => (res.ok ? res.text() : Promise.reject(new Error(`読み込めませんでした(${res.status})`))))
      .then((text) => {
        const loaded = parseCatalog(JSON.parse(text))
        setCatalog(loaded)
        setSaved(JSON.stringify(loaded))
        setBase(text)
      })
      .catch((error: unknown) => setStatus({ kind: 'error', text: message(error) }))
  }, [])

  const dirty = catalog !== null && JSON.stringify(catalog) !== saved
  // 削除したスポットの欄は数えない
  const invalidCount = catalog ? [...invalidFields].filter((key) => catalog.spots.some((s) => key.startsWith(`${s.id}:`))).length : 0

  const setFieldInvalid = (key: string, invalid: boolean) =>
    setInvalidFields((prev) => {
      if (prev.has(key) === invalid) return prev
      const next = new Set(prev)
      if (invalid) next.add(key)
      else next.delete(key)
      return next
    })

  // 閉じる・再読み込みで、保存していない変更を失わないように確かめる
  useEffect(() => {
    if (!dirty) return
    const warn = (event: BeforeUnloadEvent) => event.preventDefault()
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [dirty])

  const edit = (next: Catalog) => {
    setCatalog(next)
    // 前の保存の結果は、編集を始めたら古くなるので消す
    setStatus(null)
  }

  const save = async () => {
    if (!catalog || saving || invalidCount > 0) return
    setSaving(true)
    try {
      // サーバーでも同じ確認をするが、送る前に確かめて、理由をすぐ出す
      parseCatalog(catalog)
      const res = await fetch(ENDPOINT, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ base, catalog }),
      })
      if (!res.ok) throw new Error(await res.text())
      setBase(await res.text())
      setSaved(JSON.stringify(catalog))
      setStatus({ kind: 'success', text: '保存しました。git diff src/data/catalog.json で確認してコミットしてください' })
    } catch (error) {
      setStatus({ kind: 'error', text: `保存できませんでした: ${message(error)}` })
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className={styles.page}>
      <header className={styles.bar}>
        <div className={styles.titleBlock}>
          <h1 className={styles.title}>データの管理</h1>
          <span className={styles.badge}>開発用・本番には含まれません</span>
        </div>
        <nav className={styles.nav} aria-label="節へ移動">
          {SECTIONS.map((s) => (
            <a key={s.id} href={`#${s.id}`} className={styles.navLink}>
              {s.label}
            </a>
          ))}
        </nav>
        <div className={styles.saveBlock}>
          <span className={`${styles.dirty} ${invalidCount > 0 ? styles.problem : ''}`} aria-live="polite">
            {invalidCount > 0
              ? `緯度・経度が数値でない欄が ${invalidCount} つあります`
              : dirty
                ? '● 保存していない変更があります'
                : catalog
                  ? '変更はありません'
                  : ''}
          </span>
          <button type="button" className={styles.primary} onClick={save} disabled={!dirty || saving || invalidCount > 0}>
            {saving ? '保存中…' : '保存'}
          </button>
        </div>
      </header>
      {status && (
        <p className={`${styles.status} ${styles[status.kind]}`} role={status.kind === 'error' ? 'alert' : 'status'}>
          {status.text}
        </p>
      )}
      {!catalog && !status && <p className={styles.status}>読み込み中…</p>}
      {catalog && (
        <>
          <MatrixSection catalog={catalog} onChange={edit} />
          <SpotSection catalog={catalog} onChange={edit} onFieldInvalid={setFieldInvalid} />
          <ImageSection catalog={catalog} onChange={edit} />
          <KeywordSection catalog={catalog} onChange={edit} />
        </>
      )}
    </div>
  )
}

type SectionProps = {
  catalog: Catalog
  onChange: (catalog: Catalog) => void
}

// 行(画像・スポット)× 列(キーワード)の対応表。マスを押して付け外しし、列ごとの件数で偏りを見る
function MatrixSection({ catalog, onChange }: SectionProps) {
  const keywordIds = catalog.keywords.map((k) => k.id)
  const spotCounts = keywordCounts(catalog.spots, keywordIds)
  const imageCounts = keywordCounts(catalog.images, keywordIds)
  const columns = keywordIds.length + 2

  const setImageKeywords = (index: number, ids: string[]) =>
    onChange({ ...catalog, images: catalog.images.map((m, i) => (i === index ? { ...m, keywordIds: ids } : m)) })
  const setSpotKeywords = (index: number, ids: string[]) =>
    onChange({ ...catalog, spots: catalog.spots.map((s, i) => (i === index ? { ...s, keywordIds: ids } : s)) })

  const row = (key: string, name: string, selected: string[], set: (ids: string[]) => void, kind: 'image' | 'spot') => (
    <tr key={key} className={styles.matrixRow}>
      <th scope="row" className={`${styles.rowHead} ${kind === 'image' ? styles.imageName : ''}`}>
        {name}
      </th>
      {catalog.keywords.map((keyword) => (
        <td key={keyword.id} className={styles.cell}>
          {/* マス全体を押せるようにする */}
          <label className={styles.hit}>
            <input
              type="checkbox"
              aria-label={`${name} に ${keyword.label}`}
              checked={selected.includes(keyword.id)}
              onChange={(e) => set(toggle(selected, keyword.id, e.target.checked))}
            />
          </label>
        </td>
      ))}
      <td className={`${styles.cell} ${styles.total}`}>{selected.length}</td>
    </tr>
  )

  return (
    <section id="matrix" className={styles.card}>
      <div className={styles.sectionHead}>
        <h2 className={styles.heading}>キーワードの対応表</h2>
        <p className={styles.note}>マスを押して付け外しします。キーワードの多い画像・スポットほど点数が高くなるので、数をそろえるのがおすすめです。</p>
      </div>
      <div className={styles.tableScroll}>
        <table className={styles.matrix}>
          <thead>
            <tr>
              <th scope="col" className={styles.rowHead}>
                画像 / スポット
              </th>
              {catalog.keywords.map((keyword) => (
                <th key={keyword.id} scope="col" className={styles.colHead}>
                  {keyword.label}
                </th>
              ))}
              <th scope="col" className={styles.colHead}>
                付けた数
              </th>
            </tr>
          </thead>
          <tbody>
            {groupSpots(catalog).map(({ image, spots }) => {
              const imageIndex = catalog.images.indexOf(image)
              return (
                <Fragment key={image.id}>
                  <tr>
                    <th scope="colgroup" colSpan={columns} className={styles.group}>
                      {image.label}
                      <span className={`${styles.groupCount} ${spots.length === 0 ? styles.zero : ''}`}>スポット {spots.length} 件</span>
                    </th>
                  </tr>
                  {row(`image-${image.id}`, `画像「${image.label}」`, image.keywordIds, (ids) => setImageKeywords(imageIndex, ids), 'image')}
                  {spots.map(({ spot, index }) => row(spot.id, spot.name, spot.keywordIds, (ids) => setSpotKeywords(index, ids), 'spot'))}
                </Fragment>
              )
            })}
          </tbody>
          <tfoot>
            <tr>
              <th scope="row" className={styles.rowHead}>
                スポット数
              </th>
              {keywordIds.map((id) => (
                <td key={id} className={`${styles.cell} ${spotCounts[id] === 0 ? styles.zero : ''}`}>
                  {spotCounts[id]}
                </td>
              ))}
              <td />
            </tr>
            <tr>
              <th scope="row" className={styles.rowHead}>
                画像数
              </th>
              {keywordIds.map((id) => (
                <td key={id} className={`${styles.cell} ${imageCounts[id] === 0 ? styles.zero : ''}`}>
                  {imageCounts[id]}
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

function SpotSection({ catalog, onChange, onFieldInvalid }: SectionProps & { onFieldInvalid: (key: string, invalid: boolean) => void }) {
  // 地図は 1 件ずつ開く。全件分の地図を一度に読み込まないため
  const [mapOpen, setMapOpen] = useState<string | null>(null)
  // 追加したスポットは画像ごとのまとまりに入り、押したボタンから離れた場所に出る。そこへ移って名前を打てるようにする
  const focusAfterAdd = useRef<string | null>(null)
  useEffect(() => {
    const id = focusAfterAdd.current
    if (!id) return
    focusAfterAdd.current = null
    const input = document.getElementById(`spot-name-${id}`) as HTMLInputElement | null
    input?.scrollIntoView({ block: 'center' })
    input?.focus({ preventScroll: true })
    input?.select()
  })
  const [chosenPlaceType, setNewPlaceType] = useState(catalog.images[0]?.placeType ?? '')
  // 選んでいた画像が削除されたら、残っている最初の画像にそろえる(どこにも出ないスポットを作らない)
  const newPlaceType = catalog.images.some((m) => m.placeType === chosenPlaceType)
    ? chosenPlaceType
    : (catalog.images[0]?.placeType ?? '')

  const setSpots = (spots: Catalog['spots']) => onChange({ ...catalog, spots })

  const add = () => {
    const id = nextSpotId(catalog)
    setSpots([...catalog.spots, { id, name: '新しいスポット', placeType: newPlaceType, keywordIds: [], ...DEFAULT_POSITION }])
    setMapOpen(id)
    focusAfterAdd.current = id
  }

  return (
    <section id="spots" className={styles.card}>
      <div className={styles.sectionHead}>
        <h2 className={styles.heading}>スポット({catalog.spots.length})</h2>
        <p className={styles.note}>キーワードは上の対応表で付けます。位置は「地図」で確かめてください。</p>
      </div>
      <div className={styles.tableScroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">名前</th>
              <th scope="col">画像の種類</th>
              <th scope="col">緯度</th>
              <th scope="col">経度</th>
              <th scope="col">
                <span className={styles.visuallyHidden}>操作</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {groupSpots(catalog).flatMap(({ spots }) =>
              spots.map(({ spot, index }) => {
                const update = (patch: Partial<typeof spot>) =>
                  setSpots(catalog.spots.map((s, i) => (i === index ? { ...s, ...patch } : s)))
                const open = mapOpen === spot.id
                return (
                  <Fragment key={spot.id}>
                    <tr>
                      <td className={styles.nameCell}>
                        <input
                          id={`spot-name-${spot.id}`}
                          className={styles.input}
                          aria-label={`スポット ${spot.id} の名前`}
                          value={spot.name}
                          onChange={(e) => update({ name: e.target.value })}
                        />
                        <code className={styles.id}>{spot.id}</code>
                      </td>
                      <td>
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
                      </td>
                      <td>
                        <CoordinateInput
                          label={`${spot.name} の緯度`}
                          value={spot.lat}
                          onChange={(lat) => update({ lat })}
                          onInvalidChange={(invalid) => onFieldInvalid(`${spot.id}:lat`, invalid)}
                        />
                      </td>
                      <td>
                        <CoordinateInput
                          label={`${spot.name} の経度`}
                          value={spot.lng}
                          onChange={(lng) => update({ lng })}
                          onInvalidChange={(invalid) => onFieldInvalid(`${spot.id}:lng`, invalid)}
                        />
                      </td>
                      <td className={styles.actions}>
                        <button type="button" className={styles.ghost} aria-expanded={open} onClick={() => setMapOpen(open ? null : spot.id)}>
                          {open ? '地図を閉じる' : '地図'}
                        </button>
                        <button type="button" className={styles.danger} onClick={() => setSpots(catalog.spots.filter((_, i) => i !== index))}>
                          削除
                        </button>
                      </td>
                    </tr>
                    {open && (
                      <tr>
                        <td colSpan={5}>
                          {Number.isFinite(spot.lat) && Number.isFinite(spot.lng) ? (
                            <OsmMap lat={spot.lat} lng={spot.lng} title={`${spot.name}の地図`} className={styles.map} />
                          ) : (
                            <p className={styles.problem}>緯度・経度を数値で入れると地図が出ます</p>
                          )}
                        </td>
                      </tr>
                    )}
                  </Fragment>
                )
              }),
            )}
          </tbody>
        </table>
      </div>
      <div className={styles.add}>
        <select className={styles.input} aria-label="新しいスポットの画像の種類" value={newPlaceType} onChange={(e) => setNewPlaceType(e.target.value)}>
          {catalog.images.map((m) => (
            <option key={m.placeType} value={m.placeType}>
              {m.label}
            </option>
          ))}
        </select>
        <button type="button" className={styles.ghost} disabled={newPlaceType === ''} onClick={add}>
          ＋ スポットを追加
        </button>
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
    <section id="images" className={styles.card}>
      <div className={styles.sectionHead}>
        <h2 className={styles.heading}>雰囲気画像({catalog.images.length})</h2>
        <p className={styles.note}>候補画面ではこの順に出ます(1 枚 3 秒)。スポットが属している画像は削除できません。</p>
      </div>
      <div className={styles.tableScroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">順番</th>
              <th scope="col">表示名</th>
              <th scope="col">スポット</th>
              <th scope="col">
                <span className={styles.visuallyHidden}>操作</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {catalog.images.map((image, index) => {
              const users = imageUsers(catalog, image.placeType)
              return (
                <tr key={image.id}>
                  <td className={styles.order}>
                    <span className={styles.orderNumber}>{index + 1}</span>
                    <button type="button" className={styles.icon} aria-label={`${image.label} を上へ`} disabled={index === 0} onClick={() => setImages(move(catalog.images, index, -1))}>
                      ↑
                    </button>
                    <button
                      type="button"
                      className={styles.icon}
                      aria-label={`${image.label} を下へ`}
                      disabled={index === catalog.images.length - 1}
                      onClick={() => setImages(move(catalog.images, index, 1))}
                    >
                      ↓
                    </button>
                  </td>
                  <td className={styles.nameCell}>
                    <input
                      className={styles.input}
                      aria-label={`${image.id} の表示名`}
                      value={image.label}
                      onChange={(e) => setImages(catalog.images.map((m, i) => (i === index ? { ...m, label: e.target.value } : m)))}
                    />
                    <code className={styles.id}>{image.id}</code>
                  </td>
                  <td className={users.length === 0 ? styles.zero : undefined}>{users.length} 件</td>
                  <td className={styles.actions}>
                    <button
                      type="button"
                      className={styles.danger}
                      disabled={users.length > 0}
                      title={users.length > 0 ? `スポットが属しているので削除できません: ${users.join('、')}` : undefined}
                      onClick={() => setImages(catalog.images.filter((_, i) => i !== index))}
                    >
                      削除
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <div className={styles.add}>
        <input className={styles.input} aria-label="新しい画像の id" placeholder="id(例: nightview)" value={id} onChange={(e) => setId(e.target.value)} />
        <input className={styles.input} aria-label="新しい画像の表示名" placeholder="表示名(例: 夜景・展望台)" value={label} onChange={(e) => setLabel(e.target.value)} />
        <button type="button" className={styles.ghost} disabled={id === '' || problem !== null || label.trim() === ''} onClick={add}>
          ＋ 画像を追加
        </button>
        {problem && <span className={styles.problem}>{problem}</span>}
      </div>
    </section>
  )
}

function KeywordSection({ catalog, onChange }: SectionProps) {
  const [id, setId] = useState('')
  const [label, setLabel] = useState('')
  const problem = id === '' ? null : idProblem(id, catalog.keywords.map((k) => k.id))

  const add = () => {
    onChange({ ...catalog, keywords: [...catalog.keywords, { id, label: label.trim() }] })
    setId('')
    setLabel('')
  }

  return (
    <section id="keywords" className={styles.card}>
      <div className={styles.sectionHead}>
        <h2 className={styles.heading}>キーワード({catalog.keywords.length})</h2>
        <p className={styles.note}>表示名は対応表の列と、比較画面の内訳に出ます。使われているキーワードは削除できません。</p>
      </div>
      <div className={styles.tableScroll}>
        <table className={styles.table}>
          <thead>
            <tr>
              <th scope="col">表示名</th>
              <th scope="col">使っている数</th>
              <th scope="col">
                <span className={styles.visuallyHidden}>操作</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {catalog.keywords.map((keyword, index) => {
              const users = keywordUsers(catalog, keyword.id)
              return (
                <tr key={keyword.id}>
                  <td className={styles.nameCell}>
                    <input
                      className={styles.input}
                      aria-label={`${keyword.id} の表示名`}
                      value={keyword.label}
                      onChange={(e) =>
                        onChange({ ...catalog, keywords: catalog.keywords.map((k, i) => (i === index ? { ...k, label: e.target.value } : k)) })
                      }
                    />
                    <code className={styles.id}>{keyword.id}</code>
                  </td>
                  <td className={users.length === 0 ? styles.zero : undefined} title={users.join('、')}>
                    {users.length} か所
                  </td>
                  <td className={styles.actions}>
                    <button
                      type="button"
                      className={styles.danger}
                      disabled={users.length > 0}
                      title={users.length > 0 ? `使われているので削除できません: ${users.join('、')}` : undefined}
                      onClick={() => onChange({ ...catalog, keywords: catalog.keywords.filter((_, i) => i !== index) })}
                    >
                      削除
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
      <div className={styles.add}>
        <input className={styles.input} aria-label="新しいキーワードの id" placeholder="id(例: night)" value={id} onChange={(e) => setId(e.target.value)} />
        <input className={styles.input} aria-label="新しいキーワードの表示名" placeholder="表示名(例: 夜景)" value={label} onChange={(e) => setLabel(e.target.value)} />
        <button type="button" className={styles.ghost} disabled={id === '' || problem !== null || label.trim() === ''} onClick={add}>
          ＋ キーワードを追加
        </button>
        {problem && <span className={styles.problem}>{problem}</span>}
      </div>
    </section>
  )
}

type CoordinateInputProps = {
  label: string
  value: number
  onChange: (value: number) => void
  // 数値として読めない状態になった・戻ったことを知らせる。親は、読めない欄がある間は保存させない
  onInvalidChange: (invalid: boolean) => void
}

const isNumberText = (text: string) => text.trim() !== '' && Number.isFinite(Number(text))

// 緯度・経度の入力。打っている途中(空、「-」だけ)は文字のまま持ち、数値として読めたときだけ反映する
function CoordinateInput({ label, value, onChange, onInvalidChange }: CoordinateInputProps) {
  const [text, setText] = useState(String(value))
  const invalid = !isNumberText(text)
  // 行ごと消えたら「読めない」も取り下げる。残すと、同じ id で追加した行に引き継がれて保存できなくなる
  const report = useRef(onInvalidChange)
  useEffect(() => {
    report.current = onInvalidChange
  })
  useEffect(() => () => report.current(false), [])
  return (
    <input
      className={`${styles.input} ${styles.number} ${invalid ? styles.invalid : ''}`}
      inputMode="decimal"
      aria-label={label}
      aria-invalid={invalid}
      value={text}
      onChange={(e) => {
        const next = e.target.value
        setText(next)
        onInvalidChange(!isNumberText(next))
        if (isNumberText(next)) onChange(Number(next))
      }}
    />
  )
}

function message(error: unknown) {
  return error instanceof Error ? error.message : String(error)
}
