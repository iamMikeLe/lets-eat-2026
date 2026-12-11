// Builds an unsigned JWT-shaped string whose payload carries the given expiry (seconds since epoch).
export function buildTestToken(expiresAtSeconds: number): string {
  const payload = btoa(JSON.stringify({ id: 1, exp: expiresAtSeconds }))
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '')

  return `header.${payload}.signature`
}

export function buildExpiredTestToken(): string {
  return buildTestToken(Math.floor(Date.now() / 1000) - 3600)
}

export function buildValidTestToken(): string {
  return buildTestToken(Math.floor(Date.now() / 1000) + 3600)
}
