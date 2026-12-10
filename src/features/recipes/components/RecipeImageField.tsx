import type { useRecipeImageField } from '@/features/recipes/components/useRecipeImageField'
import { Button } from '@/shared/components/ui/button'
import { Input } from '@/shared/components/ui/input'

type RecipeImageFieldProps = {
  image: ReturnType<typeof useRecipeImageField>
  savedImageUrl: string | undefined
}

export function RecipeImageField({
  image,
  savedImageUrl,
}: RecipeImageFieldProps) {
  return (
    <div className="space-y-1">
      <Input
        type="file"
        accept="image/*"
        disabled={image.isCompressingImage}
        onChange={image.onImageFileChange}
      />
      {image.imageUploadError ? (
        <p className="text-xs text-red-600">{image.imageUploadError}</p>
      ) : (
        <p className="text-xs text-muted-foreground">
          Upload a meal photo. The uploaded image URL is saved in this meal.
        </p>
      )}
      {(image.imagePreviewUrl || savedImageUrl) &&
      !image.isUploadingImage &&
      !image.isCompressingImage ? (
        <Button type="button" variant="outline" onClick={image.onRemoveImage}>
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
        <div className="space-y-1">
          <div className="h-2 w-full overflow-hidden rounded bg-muted">
            <div
              className="h-full bg-primary transition-all"
              style={{ width: `${image.uploadProgressPercent}%` }}
            />
          </div>
          <p className="text-xs text-muted-foreground">
            Uploading image... {image.uploadProgressPercent}%
          </p>
        </div>
      ) : null}
      {image.imagePreviewUrl ? (
        <div className="mt-2 aspect-[16/9] w-full overflow-hidden rounded-md border bg-muted">
          <img
            src={image.imagePreviewUrl}
            alt="Meal preview"
            className="h-full w-full object-cover"
          />
        </div>
      ) : null}
    </div>
  )
}
