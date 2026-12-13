import { describe, expect, it } from 'vitest'

import { parseJsonResponse } from './strapiRequest'

describe('parseJsonResponse', () => {
  it('returns the parsed body of a successful response', async () => {
    const response = new Response(JSON.stringify({ data: [1] }), {
      status: 200,
    })

    await expect(parseJsonResponse(response)).resolves.toEqual({ data: [1] })
  })

  it('throws the Strapi error from a failed JSON response', async () => {
    const response = new Response(
      JSON.stringify({ error: { message: 'Nope' } }),
      { status: 400 },
    )

    await expect(parseJsonResponse(response)).rejects.toThrow(
      '"message":"Nope"',
    )
  })

  it('throws the status when a failed response is not JSON', async () => {
    const response = new Response('<html>Bad Gateway</html>', { status: 502 })

    await expect(parseJsonResponse(response)).rejects.toThrow(
      'Request failed with status 502',
    )
  })
})
