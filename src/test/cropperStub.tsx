import { useEffect } from 'react'

import { STUB_CROP_AREA } from '@/test/cropArea'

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
