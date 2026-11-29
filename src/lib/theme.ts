export const themeStorageKey = 'theme'
export type Theme = 'light' | 'dark'

export function themePreference(value: string | null): Theme | null {
  return value === 'dark' || value === 'light' ? value : null
}

// Runs while parsing the document so a saved theme also applies to the first paint.
export const initialThemeScript = `try{var t=localStorage.getItem('theme');if(t==='dark'||t==='light')document.documentElement.dataset.theme=t}catch{}`
