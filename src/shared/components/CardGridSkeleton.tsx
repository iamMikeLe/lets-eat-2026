// Full class names so Tailwind can see them: 4:3 for food photos, 16:9 for place photos.
const frameClasses = {
  food: 'aspect-[4/3]',
  place: 'aspect-[16/9]',
} as const

type CardGridSkeletonProps = {
  label: string
  frame: keyof typeof frameClasses
}

export function CardGridSkeleton({ label, frame }: CardGridSkeletonProps) {
  return (
    <div
      role="status"
      aria-label={label}
      className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3"
    >
      {Array.from({ length: 6 }, (_, index) => (
        <div
          key={index}
          className="animate-pulse overflow-hidden rounded-xl border border-border/60 bg-card"
        >
          <div className={`${frameClasses[frame]} w-full bg-muted`} />
          <div className="space-y-3 p-4">
            <div className="h-4 w-2/3 rounded bg-muted" />
            <div className="h-3 w-1/2 rounded bg-muted" />
          </div>
        </div>
      ))}
    </div>
  )
}
