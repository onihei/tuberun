import type {
  HighscoreListPayload,
  ScoreEntry,
  SubmitScoreResponse,
} from '@tuberun/shared'

export async function fetchHighscores(): Promise<ScoreEntry[]> {
  const res = await fetch('/api/highscores')
  if (!res.ok) throw new Error(`highscores fetch failed: ${res.status}`)
  const payload = (await res.json()) as HighscoreListPayload
  return payload.top
}

export async function submitScore(
  name: string,
  score: number,
  zone: number,
): Promise<SubmitScoreResponse> {
  const res = await fetch('/api/highscores', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name, score, zone }),
  })
  if (!res.ok) throw new Error(`score submit failed: ${res.status}`)
  return (await res.json()) as SubmitScoreResponse
}
