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
