import { normalizeDish } from './mapping'
import {
  DISHES_URL,
  buildAuthHeaders,
  handleProtectedAuthFailure,
  parseProtectedJsonResponse,
  type StrapiSingleResponse,
} from './strapi'
import type { Dish, DishPayload } from './types'

export async function createDish(payload: DishPayload): Promise<Dish> {
  const response = await fetch(DISHES_URL, {
    method: 'POST',
    headers: buildAuthHeaders(),
    body: JSON.stringify({ data: payload }),
  })
  const responseJson =
    await parseProtectedJsonResponse<StrapiSingleResponse<unknown>>(response)
  if (!responseJson.data) throw new Error('Failed to create dish')
  return normalizeDish(responseJson.data)
}

export async function updateDish(
  id: string,
  payload: Partial<DishPayload>,
): Promise<Dish> {
  const response = await fetch(`${DISHES_URL}/${id}`, {
    method: 'PUT',
    headers: buildAuthHeaders(),
    body: JSON.stringify({ data: payload }),
  })
  const responseJson =
    await parseProtectedJsonResponse<StrapiSingleResponse<unknown>>(response)
  if (!responseJson.data) throw new Error(`Failed to update dish "${id}"`)
  return normalizeDish(responseJson.data)
}

export async function deleteDish(id: string): Promise<void> {
  const response = await fetch(`${DISHES_URL}/${id}`, {
    method: 'DELETE',
    headers: buildAuthHeaders(false),
  })
  if (!response.ok) {
    handleProtectedAuthFailure(response.status)
    throw new Error(`Failed to delete dish "${id}"`)
  }
}
