import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

import { clearAllDrafts } from '@/shared/forms/useFormDraft'

describe('clearAllDrafts', () => {
  beforeEach(() => {
    window.sessionStorage.clear()
  })

  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('removes every draft and leaves other keys alone', () => {
    window.sessionStorage.setItem('lets-eat-draft:/recipes/new', '{}')
    window.sessionStorage.setItem('lets-eat-draft:/places/3/edit', '{}')
    window.sessionStorage.setItem('other-key', 'keep')

    clearAllDrafts()

    expect(window.sessionStorage.length).toBe(1)
    expect(window.sessionStorage.getItem('other-key')).toBe('keep')
  })

  it('does not throw when storage is blocked', () => {
    vi.spyOn(Storage.prototype, 'key').mockImplementation(() => {
      throw new DOMException('blocked', 'SecurityError')
    })
    window.sessionStorage.setItem('lets-eat-draft:/recipes/new', '{}')

    expect(() => clearAllDrafts()).not.toThrow()
  })
})
