import { TriangleAlert } from 'lucide-react'

import { EmptyState } from '@/shared/components/EmptyState'

type ErrorAlertProps = {
  title: string
  text: string
  onRetry: () => void
}

export function ErrorAlert({ title, text, onRetry }: ErrorAlertProps) {
  return (
    <div role="alert">
      <EmptyState
        icon={TriangleAlert}
        tone="error"
        title={title}
        text={text}
        action={{ label: 'Try again', onClick: onRetry }}
      />
    </div>
  )
}
