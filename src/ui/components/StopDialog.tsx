import { useId, useRef } from 'react'
import { Button } from './Button'
import styles from './StopDialog.module.css'

type Props = {
  onStop: () => void
  // 確認を開いている間は、呼び出し側で候補の切り替えなどを止める
  onOpenChange?: (open: boolean) => void
}

// 計測の途中でやめるためのボタン。結果が消えるので、押したらまず確認する
export function StopDialog({ onStop, onOpenChange }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)
  const keepGoing = useRef<HTMLButtonElement>(null)
  const titleId = useId()
  const leadId = useId()

  const open = () => {
    dialog.current?.showModal()
    // 誤って開いたときにそのまま戻れるよう、「続ける」を選んだ状態にする。
    // showModal は先頭の「やめる」にフォーカスを移し、React の autoFocus は開くたびには効かないので、ここで当て直す
    keepGoing.current?.focus()
    onOpenChange?.(true)
  }

  return (
    <>
      <button type="button" className={styles.trigger} onClick={open}>
        やめる
      </button>
      {/* Esc キーで閉じたときも close が届くので、「続ける」と同じ扱いになる */}
      <dialog
        ref={dialog}
        className={styles.dialog}
        aria-labelledby={titleId}
        aria-describedby={leadId}
        onClose={() => onOpenChange?.(false)}
      >
        <h2 id={titleId} className={styles.title}>
          計測をやめて最初の画面に戻りますか？
        </h2>
        <p id={leadId} className={styles.lead}>
          ここまでの計測は残りません。次に始めるときは、最初の候補からやり直しになります。
        </p>
        <div className={styles.buttons}>
          <Button variant="soft" onClick={onStop}>
            やめる
          </Button>
          <Button ref={keepGoing} onClick={() => dialog.current?.close()}>
            続ける
          </Button>
        </div>
      </dialog>
    </>
  )
}
