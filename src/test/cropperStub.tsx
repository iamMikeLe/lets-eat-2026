import { useEffect } from 'react'

// The crop area the stubbed cropper reports. jsdom has no layout, so the real
// react-easy-crop never measures a picture there.
export const STUB_CROP_AREA = { x: 10, y: 20, width: 400, height: 300 }

type CropperStubProps = {
  onCropComplete: (
    area: typeof STUB_CROP_AREA,
    areaPixels: typeof STUB_CROP_AREA,
  ) => void
}

export default function CropperStub({ onCropComplete }: CropperStubProps) {
  useEffect(() => {
    onCropComplete(STUB_CROP_AREA, STUB_CROP_AREA)
  }, [onCropComplete])
  return <div data-testid="cropper" />
}
