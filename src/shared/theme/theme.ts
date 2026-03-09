export type ThemeMode = 'light' | 'dark'

const THEME_STORAGE_KEY = 'lets-eat-theme'

function isThemeMode(value: unknown): value is ThemeMode {
  return value === 'light' || value === 'dark'
}

export function getPreferredTheme(): ThemeMode {
  if (typeof window === 'undefined') {
    return 'light'
  }

  const storedTheme = window.localStorage.getItem(THEME_STORAGE_KEY)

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
  window.localStorage.setItem(THEME_STORAGE_KEY, mode)
}

export function toggleTheme(mode: ThemeMode): ThemeMode {
  return mode === 'dark' ? 'light' : 'dark'
}
