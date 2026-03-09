const API_ORIGIN = 'https://api.mike-le.info'
const AUTH_LOCAL_URL = `${API_ORIGIN}/api/auth/local`

type AuthLocalResponse = {
  jwt: string
}

export async function loginWithStrapi(
  identifier: string,
  password: string,
): Promise<string> {
  const response = await fetch(AUTH_LOCAL_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ identifier, password }),
  })

  const responseJson = (await response.json()) as AuthLocalResponse

  if (!response.ok || !responseJson.jwt) {
    throw new Error('Authentication failed. Please check credentials.')
  }

  return responseJson.jwt
}
