import '@testing-library/jest-dom/vitest'
import { cleanup } from '@testing-library/react'
import { afterAll, afterEach, beforeAll, vi } from 'vitest'

import { server } from '@/test/server'

// jsdom cannot measure or drag a picture, so the cropper is replaced by a stub.
vi.mock('react-easy-crop', async () => {
  const { CropperStub } = await import('@/test/cropperStub')
  return { default: CropperStub }
})

// jsdom has no object URLs; photo previews use them.
URL.createObjectURL ??= () => 'blob:test'
URL.revokeObjectURL ??= () => {}

beforeAll(() => {
  server.listen({ onUnhandledRequest: 'error' })
})

afterEach(() => {
  cleanup()
  server.resetHandlers()
  window.localStorage.clear()
  window.sessionStorage.clear()
})

afterAll(() => {
  server.close()
})
