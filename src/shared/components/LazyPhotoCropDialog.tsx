import { lazy, Suspense } from 'react'
import type { ComponentProps } from 'react'

// The cropper library is only downloaded when a photo is picked.
const PhotoCropDialog = lazy(() =>
  import('@/shared/components/PhotoCropDialog').then((module) => ({
    default: module.PhotoCropDialog,
  })),
)

export function LazyPhotoCropDialog(
  props: ComponentProps<typeof PhotoCropDialog>,
) {
  return (
    <Suspense fallback={null}>
      <PhotoCropDialog {...props} />
    </Suspense>
  )
}
