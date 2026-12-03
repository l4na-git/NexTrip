import { useCallback, useEffect, useState, type CSSProperties } from "react";
import cameraOffIcon from "../assets/camera-off.svg";
import checkIcon from "../assets/check-ink.svg";
import { Button } from "../components/Button";
import { CameraPreview } from "../components/CameraPreview";
import { FaceEmoji } from "../components/FaceEmoji";
import { Screen } from "../components/Screen";
import type { CameraErrorReason, CameraState } from "../hooks/useCamera";
import { canStartCandidate } from "../../application/cameraGate";
import { GET_READY_MS } from "../../application/timing";
import type { SmileMeterStatus } from "../hooks/useSmileMeter";
import type { SmileStart } from "../hooks/useImageReaction";
import styles from "./CheckScreen.module.css";

// カメラが使えない原因ごとの案内。確認を閉じただけなら再試行で許可を求め直せるので、設定への案内はその次に置く
// note は小さい字で添える補足
const cameraErrorGuides: Record<
  CameraErrorReason,
  { title: string; lead: string; note?: string; retryable: boolean }
> = {
  denied: {
    title: "カメラを許可してください",
    // ボタン名はブラウザごとに違うので、「「許可」を選んで」ではなく、何をするかを書く
    lead: "「もう一度試す」を押して、確認が出たらカメラを「許可」してください。",
    note: "確認が出ないときは、ブラウザの設定（サイトの権限）でカメラを許可してください。",
    retryable: true,
  },
  inUse: {
    title: "カメラを使えません",
    lead: "他のアプリがカメラを使っているか、カメラが切断された可能性があります。他のアプリを閉じて、「もう一度試す」を押してください。",
    retryable: true,
  },
  notFound: {
    title: "カメラが見つかりません",
    lead: "インカメラのある端末で開いてください。",
    retryable: false,
  },
  insecure: {
    title: "このページではカメラを使えません",
    lead: "カメラは HTTPS の安全な接続でのみ使えます。正しい URL(https://〜)で開き直してください。",
    retryable: false,
  },
  unknown: {
    title: "カメラを起動できませんでした",
    lead: "ブラウザの許可と他のアプリの使用状況を確認して、「もう一度試す」を押してください。",
    retryable: true,
  },
};

// アプリは明るさなどを判定していないので、確かめ終わったように見える言い切りではなく、自分で確かめる問いにする
const tips = ["全員の顔が写っているか", "明るさは十分か", "顔が隠れていないか"];

type Props = {
  camera: CameraState;
  // 表情を検出するモデルの読み込み状況。準備ができるまで次へ進ませない
  detector: SmileMeterStatus;
  // いま映っている顔の数
  faceCount: number;
  // 誰かが笑顔になった瞬間。笑顔に反応する演出のきっかけにする
  smileStart: SmileStart | null;
  onVideo: (video: HTMLVideoElement | null) => void;
  onRetry: () => void;
  onConfirm: () => void;
  // カメラが使えないときの操作。許可を変えたあとの取得のやり直しと、トップへの戻り
  onRetryCamera: () => void;
  onBack: () => void;
};

export function CheckScreen({
  camera,
  detector,
  faceCount,
  smileStart,
  onVideo,
  onRetry,
  onConfirm,
  onRetryCamera,
  onBack,
}: Props) {
  const guide = camera.error
    ? cameraErrorGuides[camera.reason ?? "unknown"]
    : null;
  const canStart = canStartCandidate(camera, detector === "ready");
  // 映像の枠を映像と同じ縦横比にして、上下や左右に余白の帯が出ないようにする。分からない間は 4:3。
  // getSettings() は実際の映像と縦横が食い違うことがある(iOS)ので、届いている映像の大きさを測り、変わるたびに測り直す
  const [video, setVideo] = useState<HTMLVideoElement | null>(null);
  const [ratio, setRatio] = useState(4 / 3);
  const handleVideo = useCallback(
    (v: HTMLVideoElement | null) => {
      setVideo(v);
      onVideo(v);
    },
    [onVideo],
  );
  useEffect(() => {
    if (!video) return;
    const measure = () => {
      if (video.videoWidth && video.videoHeight)
        setRatio(video.videoWidth / video.videoHeight);
    };
    measure();
    video.addEventListener("loadedmetadata", measure);
    video.addEventListener("resize", measure);
    return () => {
      video.removeEventListener("loadedmetadata", measure);
      video.removeEventListener("resize", measure);
    };
  }, [video]);
  // 「はじめる」のあと、「いくよ！」を見せて構える間を取る
  const [starting, setStarting] = useState(false);
  // 待っている途中でカメラや検出が使えなくなったら、待つのをやめる(描画中に state を合わせる)
  if (starting && !canStart) setStarting(false);

  useEffect(() => {
    if (!starting) return;
    const timer = window.setTimeout(onConfirm, GET_READY_MS);
    return () => window.clearTimeout(timer);
  }, [starting, onConfirm]);

  return (
    <Screen orientation="landscape">
      <div className={styles.body}>
        <section className={styles.explanation}>
          {/* 「いくよ！」への切り替えを読み上げる。エラーの案内は自分の role="alert" で読まれるので、二重にならないよう外す */}
          <div className={styles.text} aria-live={guide ? undefined : "polite"}>
            {guide ? (
              <>
                <h1 className={styles.title}>{guide.title}</h1>
                <div className={styles.panel} role="alert">
                  <p>{guide.lead}</p>
                  {guide.note && <p className={styles.note}>{guide.note}</p>}
                </div>
              </>
            ) : starting ? (
              <>
                <h1 className={`${styles.title} ${styles.ready}`}>いくよ！</h1>
                <p className={styles.lead}>
                  あなたの「いいな」を表情で伝えてね。
                </p>
                <div className={styles.track} aria-hidden="true">
                  <div
                    className={styles.fill}
                    style={
                      { "--duration": `${GET_READY_MS}ms` } as CSSProperties
                    }
                  />
                </div>
              </>
            ) : (
              <>
                <h1 className={styles.title}>みんな写ってる？</h1>
                {/* PC やタブレットでも使うので「スマホ」ではなく「端末」と書く */}
                <p className={styles.lead}>
                  全員の顔がカメラに写るように、
                  <br />
                  端末の位置を調整してね。
                </p>
                <ul className={`${styles.panel} ${styles.tips}`}>
                  {tips.map((tip) => (
                    <li key={tip} className={styles.tip}>
                      <span className={styles.tipIcon}>
                        <img src={checkIcon} alt="" width={12} height={12} />
                      </span>
                      {tip}
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
          <div className={styles.action}>
            {guide?.retryable ? (
              <div className={`${styles.buttons} ${styles.split}`}>
                <Button variant="soft" onClick={onBack}>
                  やめる
                </Button>
                <Button onClick={onRetryCamera}>もう一度試す</Button>
              </div>
            ) : guide ? (
              // 試し直せないときは戻るしかないので、行き先をそのまま書く
              <Button variant="soft" onClick={onBack}>
                最初の画面に戻る
              </Button>
            ) : detector === "error" ? (
              <>
                <p className={`${styles.panel} ${styles.error}`} role="alert">
                  表情を検出できませんでした。
                </p>
                <div className={`${styles.buttons} ${styles.split}`}>
                  <Button variant="soft" onClick={onBack}>
                    やめる
                  </Button>
                  <Button onClick={onRetry}>もう一度読み込む</Button>
                </div>
              </>
            ) : (
              // 待っている途中も並びは変えず、「やめる」は待つのを止めて確認に戻るだけにする
              <div className={`${styles.buttons} ${styles.split}`}>
                <Button
                  variant="soft"
                  onClick={starting ? () => setStarting(false) : onBack}
                >
                  やめる
                </Button>
                <Button
                  disabled={!canStart || starting}
                  onClick={() => setStarting(true)}
                >
                  {starting
                    ? "まもなく開始…"
                    : canStart
                      ? "はじめる"
                      : "準備中…"}
                </Button>
              </div>
            )}
          </div>
        </section>
        {/* 映像は切り取らずに全体を見せる(端の人が切れないように)。枠は映像の縦横比に合わせる */}
        <div className={styles.previewCell}>
          <div
            className={styles.previewBox}
            style={{ "--ratio": ratio } as CSSProperties}
          >
            {guide ? (
              <div className={styles.unavailable}>
                <img src={cameraOffIcon} alt="" width={48} height={48} />
                <p>カメラが使えません</p>
              </div>
            ) : (
              <CameraPreview
                {...camera}
                placeholder="カメラを起動中…"
                variant="dark"
                radius={18}
                onVideo={handleVideo}
                glow={smileStart?.id}
                className={styles.preview}
              />
            )}
            {/* 全員が写っているかを一目で確かめられるように、見えている顔の数を出す */}
            {!guide && camera.stream && detector === "ready" && (
              <p className={styles.faces}>
                {faceCount > 0 && (
                  <span className={styles.tipIcon}>
                    <img src={checkIcon} alt="" width={12} height={12} />
                  </span>
                )}
                {faceCount > 0
                  ? `${faceCount}人の顔が見えています`
                  : "顔が見えません"}
              </p>
            )}
          </div>
        </div>
        <FaceEmoji smileStart={smileStart} />
      </div>
    </Screen>
  );
}
