import type {
  HighscoreListPayload,
  ScoreEntry,
  SubmitScoreResponse,
} from '@tuberun/shared'

// 本番は /tuberun/ 配下で配信されるため、APIはベースパス相対で叩く
// （nginx が /tuberun/api/* → :10160/api/* に rewrite する）
const API_BASE = `${import.meta.env.BASE_URL}api`

export async function fetchHighscores(): Promise<ScoreEntry[]> {
  const res = await fetch(`${API_BASE}/highscores`)
  if (!res.ok) throw new Error(`highscores fetch failed: ${res.status}`)
  const payload = (await res.json()) as HighscoreListPayload
  return payload.top
}

export async function submitScore(
  name: string,
  score: number,
  zone: number,
): Promise<SubmitScoreResponse> {
  const res = await fetch(`${API_BASE}/highscores`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, score, zone }),
  })
  if (!res.ok) throw new Error(`score submit failed: ${res.status}`)
  return (await res.json()) as SubmitScoreResponse
}
