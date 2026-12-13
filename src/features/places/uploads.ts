import {
  SessionExpiredError,
  isSessionExpiredStatus,
} from '@/shared/auth/sessionExpired'
import { getAuthToken } from '@/shared/auth/token'

import { resolveImageUrl } from './mapping'
import {
  API_ORIGIN,
  buildAuthHeaders,
  handleProtectedAuthFailure,
  isObject,
  parseProtectedJsonResponse,
  type StrapiUploadFile,
} from './strapi'

const UPLOAD_URL = `${API_ORIGIN}/api/upload/`
const PLACE_UPLOAD_FOLDER_PATH = 'places'

export type UploadProgressCallback = (progressPercent: number) => void

function getUploadFileIdFromMetadataUrl(imageUrl: string): number | null {
  let parsedUrl: URL
  try {
    parsedUrl = new URL(imageUrl, API_ORIGIN)
  } catch {
    return null
  }
  const m = parsedUrl.pathname.match(/^\/api\/upload\/files\/(\d+)$/)
  if (!m) return null
  const parsedId = Number(m[1])
  return Number.isFinite(parsedId) ? parsedId : null
}

function resolveUploadPath(imageUrl: string): string | null {
  if (imageUrl.startsWith(API_ORIGIN)) return imageUrl.slice(API_ORIGIN.length)
  if (imageUrl.startsWith('/')) return imageUrl
  return null
}

function parseUploadFilesList(value: unknown): StrapiUploadFile[] {
  if (!Array.isArray(value)) return []
  return value
    .filter((entry): entry is Record<string, unknown> => isObject(entry))
    .map((entry) => ({
      id: Number(entry.id),
      url: typeof entry.url === 'string' ? entry.url : undefined,
    }))
    .filter((entry) => Number.isFinite(entry.id))
}

async function resolveUploadFileIdByUrl(
  imageUrl: string,
): Promise<number | null> {
  const metadataFileId = getUploadFileIdFromMetadataUrl(imageUrl)
  if (metadataFileId) return metadataFileId

  const uploadPath = resolveUploadPath(imageUrl)
  if (!uploadPath) return null

  const searchParams = new URLSearchParams()
  searchParams.set('filters[$or][0][url][$eq]', uploadPath)
  searchParams.set('filters[$or][1][url][$eq]', imageUrl)
  searchParams.set('pagination[page]', '1')
  searchParams.set('pagination[pageSize]', '1')

  const response = await fetch(
    `${API_ORIGIN}/api/upload/files?${searchParams.toString()}`,
    { headers: buildAuthHeaders(false) },
  )
  const responseJson = await parseProtectedJsonResponse<unknown>(response)
  const uploadFiles = parseUploadFilesList(responseJson)
  return uploadFiles[0]?.id ?? null
}

export async function uploadPlaceImage(
  file: File,
  onProgress?: UploadProgressCallback,
): Promise<string> {
  const formData = new FormData()
  formData.append('files', file)
  formData.append('path', PLACE_UPLOAD_FOLDER_PATH)
  formData.append(
    'fileInfo',
    JSON.stringify({
      name: file.name,
      alternativeText: file.name,
      folderPath: PLACE_UPLOAD_FOLDER_PATH,
    }),
  )

  const responseJson = await new Promise<StrapiUploadFile[]>(
    (resolve, reject) => {
      const xhr = new XMLHttpRequest()
      xhr.open('POST', UPLOAD_URL)
      const token = getAuthToken()
      if (token) xhr.setRequestHeader('Authorization', `Bearer ${token}`)

      xhr.upload.onprogress = (event) => {
        if (!event.lengthComputable || !onProgress) return
        onProgress(Math.round((event.loaded / event.total) * 100))
      }

      xhr.onload = () => {
        if (xhr.status < 200 || xhr.status >= 300) {
          reject(
            isSessionExpiredStatus(xhr.status)
              ? new SessionExpiredError()
              : new Error(`Image upload failed with status ${xhr.status}`),
          )
          return
        }
        try {
          resolve(JSON.parse(xhr.responseText) as StrapiUploadFile[])
        } catch {
          reject(new Error('Invalid upload response payload'))
        }
      }

      xhr.onerror = () =>
        reject(new Error('Network error while uploading image'))
      xhr.send(formData)
    },
  )

  const uploadedFile = responseJson[0]
  if (!uploadedFile?.id) throw new Error('Failed to upload image')

  const uploadedImageUrl = resolveImageUrl(uploadedFile.url)
  if (uploadedImageUrl) return uploadedImageUrl
  throw new Error('Upload succeeded but image URL is missing in response')
}

export async function deletePlaceImageByUrl(imageUrl: string): Promise<void> {
  const uploadFileId = await resolveUploadFileIdByUrl(imageUrl)
  if (!uploadFileId) return

  const response = await fetch(
    `${API_ORIGIN}/api/upload/files/${uploadFileId}`,
    { method: 'DELETE', headers: buildAuthHeaders(false) },
  )

  if (!response.ok) {
    handleProtectedAuthFailure(response.status)
    throw new Error(`Failed to delete uploaded image with id "${uploadFileId}"`)
  }
}
