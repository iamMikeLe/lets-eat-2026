import type { useRecipeImageField } from '@/features/recipes/components/useRecipeImageField'
import { LazyPhotoCropDialog } from '@/shared/components/LazyPhotoCropDialog'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'
import { FOOD_PHOTO_FRAME } from '@/shared/lib/compressImage'

type RecipeImageFieldProps = {
  image: ReturnType<typeof useRecipeImageField>
  savedImageUrl: string | undefined
}

export function RecipeImageField({
  image,
  savedImageUrl,
}: RecipeImageFieldProps) {
  return (
    <div className="space-y-1.5">
      <label htmlFor="recipe-image" className="text-sm font-medium">
        Photo
      </label>
      <Input
        id="recipe-image"
        type="file"
        accept="image/*"
        aria-describedby="recipe-image-description"
        aria-invalid={image.imageUploadError ? true : undefined}
        disabled={image.isCompressingImage}
        onChange={image.onImageFileChange}
        className="h-auto min-h-11 py-2"
      />
      {image.imageUploadError ? (
        <p id="recipe-image-description" className="text-sm text-destructive">
          {image.imageUploadError}
        </p>
      ) : (
        <p
          id="recipe-image-description"
          className="text-xs text-muted-foreground"
        >
          Upload a meal photo. The uploaded image URL is saved in this meal.
        </p>
      )}
      {(image.imagePreviewUrl || savedImageUrl) &&
      !image.isUploadingImage &&
      !image.isCompressingImage ? (
        <Button
          type="button"
          variant="outline"
          onClick={image.onRemoveImage}
          className="scroll-mb-[calc(9rem+env(safe-area-inset-bottom))] sm:scroll-mb-0"
        >
          Remove image
        </Button>
      ) : null}
      {image.isImageMarkedForRemoval ? (
        <p className="text-xs text-muted-foreground">
          Image will be removed when you save changes.
        </p>
      ) : null}
      {image.isCompressingImage ? (
        <p className="text-xs text-muted-foreground">Compressing image...</p>
      ) : null}
      {image.isUploadingImage ? (
        <div className="space-y-1.5">
          <div
            role="progressbar"
            aria-label="Image upload"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={image.uploadProgressPercent}
            className="h-2.5 w-full overflow-hidden rounded-full bg-secondary"
          >
            <div
              className="h-full rounded-full bg-primary transition-all"
              style={{ width: `${image.uploadProgressPercent}%` }}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Uploading image... {image.uploadProgressPercent}%
          </p>
        </div>
      ) : null}
      {image.imagePreviewUrl ? (
        <div className="mt-2 aspect-[4/3] w-full overflow-hidden rounded-md border bg-muted">
          <img
            src={image.imagePreviewUrl}
            alt="Meal preview"
            className="h-full w-full object-cover"
          />
        </div>
      ) : null}
      {image.cropSourceFile ? (
        <LazyPhotoCropDialog
          file={image.cropSourceFile}
          frame={FOOD_PHOTO_FRAME}
          onApply={image.onCropApply}
          onCancel={image.onCropCancel}
        />
      ) : null}
    </div>
  )
}
