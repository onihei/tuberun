export const NICKNAME_MAX = 20

export type NicknameResult =
  | { ok: true; value: string }
  | { ok: false; reason: string }

export function validateNickname(raw: string): NicknameResult {
  const value = raw.trim()
  if (!value) return { ok: false, reason: '名前を入力してください' }
  if ([...value].length > NICKNAME_MAX) {
    return { ok: false, reason: `${NICKNAME_MAX}文字以内で入力してください` }
  }
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(value)) {
    return { ok: false, reason: '使用できない文字が含まれています' }
  }
  return { ok: true, value }
}

export interface ScoreEntry {
  name: string
  score: number
  zone: number
  at: string
}

export interface HighscoreListPayload {
  top: ScoreEntry[]
}

export interface SubmitScoreResponse {
  rank: number
  top: ScoreEntry[]
}

export const HIGHSCORE_KEEP = 100
export const HIGHSCORE_TOP = 20
export const SCORE_MAX = 99_999_999

export function sanitizeScore(n: unknown): number | null {
  if (typeof n !== 'number' || !Number.isFinite(n)) return null
  const v = Math.floor(n)
  if (v < 0 || v > SCORE_MAX) return null
  return v
}

export function sanitizeZone(n: unknown): number {
  if (typeof n !== 'number' || !Number.isFinite(n)) return 0
  return Math.max(0, Math.min(999, Math.floor(n)))
}

export interface InsertResult {
  list: ScoreEntry[]
  rank: number
}

/** スコア降順リストへ挿入し、1始まりの順位を返す（同点は先着優先）。 */
export function insertScore(
  list: ScoreEntry[],
  entry: ScoreEntry,
  keep: number = HIGHSCORE_KEEP,
): InsertResult {
  const next = [...list]
  let i = next.findIndex((e) => entry.score > e.score)
  if (i === -1) i = next.length
  next.splice(i, 0, entry)
  return { list: next.slice(0, keep), rank: i + 1 }
}
