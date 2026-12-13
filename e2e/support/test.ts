import { expect, test as base } from '@playwright/test'

import { mockApi, type MockApi } from './mockApi'

// Every test gets the mocked API, and fails if the page called anything the mock does not know.
export const test = base.extend<{ api: MockApi }>({
  api: [
    async ({ context }, provide) => {
      const api = await mockApi(context)
      await provide(api)
      expect(api.unmocked, 'requests to the API that are not mocked').toEqual(
        [],
      )
    },
    { auto: true },
  ],
})

export { expect }
