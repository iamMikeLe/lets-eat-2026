import { useEffect, useRef, useState } from 'react'
import type { FieldValues, UseFormReturn } from 'react-hook-form'
import { useLocation } from 'react-router-dom'
import { z } from 'zod'

import { SessionExpiredError } from '@/shared/auth/sessionExpired'
import { clearAuthToken, getAuthToken } from '@/shared/auth/token'

const DRAFT_KEY_PREFIX = 'lets-eat-draft:'
const RESTORED_NOTICE = 'Your draft was restored, please submit again.'
const RESTORED_PHOTO_NOTICE = `${RESTORED_NOTICE} Choose the photo again.`
const SUBMIT_ERROR = 'Could not save. Please try again.'

const storedDraftSchema = z.object({
  values: z.unknown(),
  hadPhoto: z.boolean(),
})

// Removes every saved draft in this tab; called on logout so the next person starts clean.
export function clearAllDrafts() {
  try {
    const storage = window.sessionStorage
    const draftKeys: string[] = []
    for (let index = 0; index < storage.length; index += 1) {
      const key = storage.key(index)
      if (key?.startsWith(DRAFT_KEY_PREFIX)) draftKeys.push(key)
    }
    draftKeys.forEach((key) => storage.removeItem(key))
  } catch {
    // Storage is blocked; there are no drafts to remove.
  }
}

// Keeps a form's values in sessionStorage (per route) when the login expires while the form is
// open, so the user comes back to the form as they left it. The draft never leaves the browser.
export function useFormDraft<Values>(valuesSchema: z.ZodType<Values>) {
  const { pathname } = useLocation()
  const storageKey = `${DRAFT_KEY_PREFIX}${pathname}`

  const [restored] = useState(() => {
    try {
      const raw = window.sessionStorage.getItem(storageKey)
      if (raw === null) return null

      const stored = storedDraftSchema.safeParse(JSON.parse(raw))
      const values = valuesSchema.safeParse(
        stored.success ? stored.data.values : null,
      )

      return stored.success && values.success
        ? { values: values.data, hadPhoto: stored.data.hadPhoto }
        : null
    } catch {
      return null
    }
  })
  const [submitError, setSubmitError] = useState<string | null>(null)

  const saveDraft = (values: Values, hasSelectedPhoto: boolean) => {
    try {
      window.sessionStorage.setItem(
        storageKey,
        JSON.stringify({ values, hadPhoto: hasSelectedPhoto }),
      )
    } catch {
      // Storage is blocked; the draft is simply not kept.
    }
  }

  const clearDraft = () => {
    try {
      window.sessionStorage.removeItem(storageKey)
    } catch {
      // Storage is blocked; there is no draft to remove.
    }
  }

  // Runs the save. When the login expired, stores the values and sends the user to login;
  // any other failure shows an error and leaves the form as it is.
  const submitGuarded = async (
    values: Values,
    hasSelectedPhoto: boolean,
    save: () => Promise<void>,
  ) => {
    setSubmitError(null)

    try {
      await save()
    } catch (error) {
      if (error instanceof SessionExpiredError) {
        saveDraft(values, hasSelectedPhoto)
        clearAuthToken()
        return
      }

      setSubmitError(SUBMIT_ERROR)
    }
  }

  return {
    draft: restored?.values ?? null,
    notice: restored
      ? restored.hadPhoto
        ? RESTORED_PHOTO_NOTICE
        : RESTORED_NOTICE
      : null,
    submitError,
    submitGuarded,
    saveDraft,
    clearDraft,
  }
}

// Saves the form as a draft while the user types or picks a photo, so nothing is lost when the
// login expires and the form closes before a submit. Programmatic resets (loading a saved
// record) are skipped. Leaving the form while still logged in drops the draft; when the session
// ended, the token is already gone at that point and the draft stays for after login.
export function useDraftAutosave<Values extends FieldValues>(
  form: UseFormReturn<Values>,
  saveDraft: (values: Values, hasSelectedPhoto: boolean) => void,
  clearDraft: () => void,
  hasSelectedPhoto: boolean,
) {
  const latest = useRef({ saveDraft, clearDraft })
  useEffect(() => {
    latest.current = { saveDraft, clearDraft }
  })

  useEffect(() => {
    return () => {
      if (getAuthToken() !== null) latest.current.clearDraft()
    }
  }, [])

  // Saves when a photo is chosen, and again when it is removed so the draft no longer asks for it.
  const hadPhoto = useRef(false)
  useEffect(() => {
    if (hasSelectedPhoto || hadPhoto.current) {
      latest.current.saveDraft(form.getValues(), hasSelectedPhoto)
    }
    hadPhoto.current = hasSelectedPhoto
  }, [form, hasSelectedPhoto])

  useEffect(() => {
    const subscription = form.watch((_values, { name }) => {
      if (name) saveDraft(form.getValues(), hasSelectedPhoto)
    })
    return () => subscription.unsubscribe()
  }, [form, saveDraft, hasSelectedPhoto])
}
