import type { Photo } from '../../domain/model'

type Props = {
  photo: Photo
  className?: string
}

// タイトル(元のページへ)・作者・ライセンス(条文へ)と、枠に合わせて切り抜いていること
export function PhotoCredit({ photo, className }: Props) {
  return (
    <p className={className}>
      写真:{' '}
      <a href={photo.sourceUrl} target="_blank" rel="noreferrer">
        {photo.title}
      </a>{' '}
      / {photo.author} /{' '}
      {photo.licenseUrl ? (
        <a href={photo.licenseUrl} target="_blank" rel="noreferrer">
          {photo.license}
        </a>
      ) : (
        photo.license
      )}
      (Wikimedia Commons、トリミング)
    </p>
  )
}
