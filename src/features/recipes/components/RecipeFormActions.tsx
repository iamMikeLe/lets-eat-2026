import { Button } from '@/shared/components/ui/button'

type RecipeFormActionsProps = {
  submitLabel: string
  isSubmitDisabled: boolean
  onCancel: () => void
}

// On a phone the bar is fixed above the tab bar so Save is always in reach.
export function RecipeFormActions({
  submitLabel,
  isSubmitDisabled,
  onCancel,
}: RecipeFormActionsProps) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 flex gap-2 border-t border-border bg-background p-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] sm:static sm:z-auto sm:border-0 sm:bg-transparent sm:p-0">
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
