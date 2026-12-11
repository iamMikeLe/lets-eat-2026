import { Button } from '@/shared/components/ui/button'

type RecipeFormActionsProps = {
  submitLabel: string
  isSubmitDisabled: boolean
  onCancel: () => void
}

// On a phone the bar sticks just above the bottom tab bar so Save stays in reach.
export function RecipeFormActions({
  submitLabel,
  isSubmitDisabled,
  onCancel,
}: RecipeFormActionsProps) {
  return (
    <div className="sticky bottom-[calc(4.0625rem+env(safe-area-inset-bottom))] z-10 flex gap-2 border-t border-border bg-background p-3 sm:static sm:z-auto sm:border-0 sm:bg-transparent sm:p-0">
      <Button
        type="submit"
        disabled={isSubmitDisabled}
        className="flex-1 sm:flex-none"
      >
        {submitLabel}
      </Button>
      <Button
        type="button"
        variant="outline"
        onClick={onCancel}
        className="flex-1 sm:flex-none"
      >
        Cancel
      </Button>
    </div>
  )
}
