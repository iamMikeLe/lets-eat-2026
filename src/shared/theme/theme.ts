export type ThemeMode = 'light' | 'dark'

// Also read by the inline script in index.html; keep the key in sync.
const THEME_STORAGE_KEY = 'lets-eat-theme'

function isThemeMode(value: unknown): value is ThemeMode {
  return value === 'light' || value === 'dark'
}

export function getPreferredTheme(): ThemeMode {
  if (typeof window === 'undefined') {
    return 'light'
  }

  let storedTheme: string | null = null
  try {
    storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY)
  } catch {
    // Storage is blocked; follow the system theme.
  }

  if (isThemeMode(storedTheme)) {
    return storedTheme
  }

  return window.matchMedia('(prefers-color-scheme: dark)').matches
    ? 'dark'
    : 'light'
}

export function applyTheme(mode: ThemeMode): void {
  if (typeof window === 'undefined') {
    return
  }

  const rootElement = window.document.documentElement
  rootElement.classList.toggle('dark', mode === 'dark')
  try {
    window.localStorage.setItem(THEME_STORAGE_KEY, mode)
  } catch {
    // Storage is blocked; the theme still applies for this visit.
  }
}

// Sets the class only; the choice is saved when the user picks a theme.
export function applyStartingTheme(): void {
  if (typeof window === 'undefined') {
    return
  }

  window.document.documentElement.classList.toggle(
    'dark',
    getPreferredTheme() === 'dark',
  )
}

export function toggleTheme(mode: ThemeMode): ThemeMode {
  return mode === 'dark' ? 'light' : 'dark'
}
