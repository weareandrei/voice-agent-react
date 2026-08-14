const STORAGE_KEY = 'oya_onboarding_seen'

export const hasSeenOnboarding = (): boolean => {
  try {
    return localStorage.getItem(STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

export const markOnboardingSeen = (): void => {
  try {
    localStorage.setItem(STORAGE_KEY, '1')
  } catch {
    // Ignore quota / private-mode failures — dialog just won't stick.
  }
}
