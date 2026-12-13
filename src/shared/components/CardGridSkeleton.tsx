type CardGridSkeletonProps = {
  label: string
}

export function CardGridSkeleton({ label }: CardGridSkeletonProps) {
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
          <div className="aspect-[16/10] w-full bg-muted" />
          <div className="space-y-3 p-4">
            <div className="h-4 w-2/3 rounded bg-muted" />
            <div className="h-3 w-1/2 rounded bg-muted" />
          </div>
        </div>
      ))}
    </div>
  )
}
