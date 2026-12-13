// A test-only, unsigned JWT-shaped string that is valid for an hour. The API is mocked, so
// nothing ever verifies it, and no real token is used in these tests.
export function buildTestToken(): string {
  const expiresAt = Math.floor(Date.now() / 1000) + 3600
  const payload = Buffer.from(
    JSON.stringify({ id: 1, exp: expiresAt }),
  ).toString('base64url')

  return `e2e.${payload}.signature`
}
