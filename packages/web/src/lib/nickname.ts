// susipero サイト共通のニックネーム（nasbi/kaeru と共有）
const STORAGE_KEY_NICKNAME = 'susipero:nickname'
const LEGACY_KEYS = ['nasbi:userName', 'kaeru:userName', 'sumomo:userName']

function safeStorage(): Storage | null {
  try {
    return window.localStorage
  } catch {
    return null
  }
}

export function getNickname(): string | null {
  const storage = safeStorage()
  if (!storage) return null
  const current = storage.getItem(STORAGE_KEY_NICKNAME)
  if (current) return current
  for (const key of LEGACY_KEYS) {
    const legacy = storage.getItem(key)
    if (legacy) {
      storage.setItem(STORAGE_KEY_NICKNAME, legacy)
      return legacy
    }
  }
  return null
}

export function setNickname(name: string): void {
  safeStorage()?.setItem(STORAGE_KEY_NICKNAME, name)
}

const STORAGE_KEY_BEST = 'tuberun:best'

export function getBestScore(): number {
  const raw = safeStorage()?.getItem(STORAGE_KEY_BEST)
  const n = raw ? Number(raw) : 0
  return Number.isFinite(n) && n > 0 ? Math.floor(n) : 0
}

export function setBestScore(score: number): void {
  safeStorage()?.setItem(STORAGE_KEY_BEST, String(Math.floor(score)))
}
