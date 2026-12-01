
export type Photo = {
    id: number;
    filename: string;
}

export function PhotoCard({ photo, score }: {photo: Photo, score?: number}) {
    return (
        <figure className="flex flex-col gap-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img 
                src={`/api/photos/${photo.id}/image`} 
                alt={photo.filename} 
                loading="lazy"
                className="aspect-[4/3] w-full rounded-sm bg-card object-cover"
            />
            {score === undefined ? (
                <figcaption className="truncate font-mono text-xs text-muted">{photo.filename}</figcaption>
            ) : (
              <figcaption className="flex flex-col gap-2">
                <div className="flex items-baseline justify-between gap-2">
                    <span className="truncate font-mono text-xs text-muted">{photo.filename}</span>
                    <span className="font-mono text-[15px] font-semibold text-ink">{score.toFixed(2)}</span>
                </div>
                <div className="h-1 rounded-full bg-line">
                    <div className="h-1 rounded-full bg-accent" style={{ width: `${Math.max(0, score) * 100}%` }} />
                </div>
              </figcaption>
            )}
        </figure>
    )
}