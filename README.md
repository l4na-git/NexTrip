# NexTrip

1 台のスマホを囲んで、みんなの表情の反応を参考に、行き先をいっしょに決めるアプリです。

雰囲気の違う画像を順に見せ、表情(笑顔など)から「どんな雰囲気が好みか」を推定します。好反応だったキーワードの割合から、合いそうなスポットを提案します。

- 顔の検出はすべて端末内で行い、顔画像は保存しません。保存するのは計測した数値だけです。
- 表情からの推定は、あくまで参考値です。

> **開発状況:** 作成中です。この内容はこれから作ろうとしているものも含まれています。

## 全体像

### サービスの流れ

```mermaid
flowchart TD
  start(("開始")) --> consent["同意<br/>顔の検出は端末内で処理し、顔画像は保存しない"]
  consent --> check["カメラ確認<br/>全員が写っているか"]

  subgraph s1["1. 雰囲気の違う画像を見せる"]
    show["画像を表示<br/>場所タイプ + 雰囲気キーワード<br/>(画像の数だけ・各3秒)"]
  end

  subgraph s2["2. 表情から好みを推定する"]
    smile["笑顔 = 好反応"]
    neutral["無表情 = 反応なし"]
    agg["好反応のキーワードを集計<br/>全体に占める割合 (合計100%)"]
    smile --> agg
    neutral --> agg
  end

  subgraph s3["3. スポットを提案する"]
    rank["キーワードに合うスポットを順位づけ"]
    compare["上位3件を提案<br/>関心度をキーワードの内訳で表示"]
    rank --> compare
  end

  check --> show
  show --> smile
  show --> neutral
  agg --> rank
  compare --> decide["みんなで1つ選ぶ"]
  decide --> result["結果<br/>地図を開く・共有"]
```

画像は「川・湖・海」「温泉・スパ・サウナ」のような場所のジャンルです。それぞれに雰囲気キーワード(のんびり、にぎやか、など)が付いています。画像の種類と数、キーワード、スポットは、開発用の管理画面で変えられます。

### 画面遷移

```mermaid
stateDiagram-v2
  state "開始" as Start
  state "同意" as Consent
  state "カメラ確認" as Check
  state "候補表示 (画像の数だけ)" as Candidate
  state "誰も見つかりません (注意)" as NoFace
  state "比較" as Compare
  state "結果" as Result

  [*] --> Start
  Start --> Consent: みんなではじめる
  Consent --> Check: わかった
  Check --> Candidate: はじめる (「いくよ！」のあと)
  Candidate --> Compare: すべての画像を見終わる
  Candidate --> NoFace: 誰も写らない状態が約1秒続く
  NoFace --> Candidate: 人が見つかる (同じ画像から再開)
  Candidate --> Check: カメラが使えなくなる (原因を案内)
  Candidate --> Check: 表情の検出が止まる (読み込み直しを案内)
  Compare --> Result: この候補に決める
  Result --> Start: 最初の画面に戻る
  Check --> Start: やめる
  Candidate --> Start: やめる (確認して計測を捨てる)
  NoFace --> Start: やめる (確認して計測を捨てる)

  note right of Check
    モデルの読み込みが終わるまで
    ボタンは「準備中」で押せない
  end note
  note right of Compare
    開始・同意・比較・結果は縦向きでも表示。
    それ以外は縦向きだと「画面を横にしてください」を出す
  end note
```

### 計算の流れ

```mermaid
flowchart LR
  Img["画像<br/>(キーワード 2〜3個)"]
  Spot["スポット<br/>(キーワード 2個以上)"]
  KW(["キーワード<br/>(画像とスポットで共通)"])
  R["① 画像ごとの関心度<br/>(3秒間の笑顔から計測)"]
  S["② キーワードの割合<br/>(合計 100%)"]
  T["③ スポットの関心度<br/>(最大 100)"]
  Top["上位 3 件を提案"]

  Img -- 雰囲気を付ける --> KW
  Spot -- 雰囲気を付ける --> KW
  Img --> R
  R --> S
  KW --> S
  S --> T
  Spot --> T
  T --> Top
```

1. **画像ごとの関心度(0〜100):** 画像を見ている 3 秒間の、笑顔だった時間の割合と、笑顔の強さを合成します。写っている全員の平均を使います。
2. **キーワードの割合:** 各キーワードの重みを「そのキーワードを持つ画像の関心度の合計」とし、全体に占める割合(合計 100%)にします。
3. **スポットの関心度:** そのスポットのキーワードの割合の合計(最大 100)です。高い順に上位 3 件を提案します。

### 写真の取得

スポットの写真は、開発用の管理画面で [MediaWiki Action API](https://www.mediawiki.org/wiki/API:Query) を使って探し、選んだものを `catalog.json` に保存します。候補は、ウィキペディア(日本語版)の記事の代表画像と、[Wikimedia Commons](https://commons.wikimedia.org/) のファイル検索の結果です。幅 960 の縮小版の URL と、タイトル・作者・ライセンス・元のページを一緒に保存します。

アプリは保存した URL を読むだけで、表示のときに API は呼びません。返る画像の比率はまちまちなので、比較カードでは 4:3 の枠に `object-fit: cover` で表示します。ライセンス(CC BY-SA など)に従い、各カードのすぐ下に、タイトル(元のページへのリンク)・作者・ライセンス(条文へのリンク)と、切り抜いて表示していることを出します。

候補画面の雰囲気画像は自前で用意し、2:1(2000×1000 の WebP、1 枚 300KB 以下)にそろえます。スマホを横に置いたときの写真の枠に合わせた比率です。

## 始め方

必要なもの: Node.js、npm

```sh
npm install      # 顔検出の WASM を public/mediapipe/ にコピーする(postinstall)
npm run dev      # http://localhost:5173
```

| コマンド | 内容 |
|---|---|
| `npm run dev` | 開発サーバーを起動する |
| `npm run build` | 型チェックと本番ビルド |
| `npm run lint` | ESLint |
| `npm test` | 単体テスト(vitest) |

### カメラを使うときの注意

ブラウザのカメラ(`getUserMedia`)は、HTTPS または `localhost` でしか使えません。スマホの実機で試すときは、HTTPS で配信してください。

### 開発用ページ

`npm run dev` の間だけ使えます。本番ビルドには含まれません(ビルドの入口は `index.html` だけのため)。

| ページ | できること | 変更の残し方 |
|---|---|---|
| `/admin.html` | キーワード・雰囲気画像・スポットを編集する | 「保存」で `src/data/catalog.json` が書き換わる。`git diff` で確認してコミットする |
| `/threshold.html` | 笑顔の閾値などを、カメラの映像を見ながら調整する | 「設定をコピー」で写し、`src/domain/reaction/config.ts` の `DEFAULT_SMILE_CONFIG` に貼る |

#### データの管理画面(`/admin.html`)の注意

- 保存の前に、アプリの読み込みと同じ確認(`parseCatalog`)を通します。不正なデータは保存されません
- 保存は、この端末(localhost)で開いた開発サーバーのページからだけ受け付けます。`--host` で LAN に出しても、ほかの端末やほかのサイトからは書き換えられません
- 管理画面を開いたあとに `catalog.json` が変わった(pull、ブランチの切り替えなど)ときは、上書きせずに止めます。再読み込みしてから編集し直してください
- 保存すると、決まった項目(`parseCatalog` が読む項目)以外は消えます。JSON にメモなどを手で足しても残りません

## 技術スタック

- React 19、TypeScript、Vite、CSS Modules
- 顔検出: [MediaPipe](https://ai.google.dev/edge/mediapipe) の `@mediapipe/tasks-vision`(FaceLandmarker のブレンドシェイプ)。モデルと WASM は自前で配信し、外部へは通信しません
- 地図: [OpenStreetMap](https://www.openstreetmap.org/) の埋め込み(結果画面)
- テスト: vitest

## ディレクトリ構成

依存の向きは `ui` / `infrastructure` → `application` → `domain` です。`domain` は React や外部ライブラリに依存しません。この向きは ESLint(`no-restricted-imports`)で確認していて、逆向きの import は `npm run lint` でエラーになります。

```
src/
  main.tsx      composition root(使う実装をここで選ぶ)
  domain/       ドメイン。React・ブラウザ・外部ライブラリに依存しない
    model.ts          型(画像・キーワード・スポット)
    ports.ts          データ取得の interface
    reaction/         表情の計測(笑顔の積算、関心度、画像ごとの計測)
    recommendation/   キーワードの割合の集計と、スポットの順位づけ
  application/  アプリケーションのルール。React に依存しない
    tripSession.ts    セッションの画面遷移と計測結果(reducer)
    ports.ts          表情の検出器の interface
    cameraGate.ts     表情判定に進めるか
    timing.ts         候補の表示時間
  infrastructure/   ports などの実装
    catalog.ts        catalog.json の中身の確認
    staticData.ts     catalog.json から読む Repository
    mediapipe/        MediaPipe による顔検出
  ui/           React の画面
    App.tsx           セッションの状態に合わせた画面の出し分け
    screens/          画面と、画面ごとの向きの要否
    components/       画面で使う部品
    presenters/       画面に出す内容(文言・並び順)を、ドメインの結果から作る
    hooks/            セッションの状態、カメラの起動、向きの判定、表情の検出
  data/         画像・キーワード・スポットのデータ(catalog.json)
  tools/        開発用ページ(閾値の確認、データの管理)
public/mediapipe/   顔検出のモデルと WASM
```
