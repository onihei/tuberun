import { existsSync } from 'node:fs'
import { dirname, join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'
import { serveStatic } from '@hono/node-server/serve-static'
import { Hono } from 'hono'
import {
  sanitizeScore,
  sanitizeZone,
  validateNickname,
  type HighscoreListPayload,
  type SubmitScoreResponse,
} from '@tuberun/shared'
import { addScore, getTopScores } from './store.js'

export function createApp(): Hono {
  const here = dirname(fileURLToPath(import.meta.url))
  const webDist = join(here, '..', '..', 'web', 'dist')
  // serveStatic は cwd 相対パスしか受けないため変換する
  const webRoot = relative(process.cwd(), webDist) || '.'

  const app = new Hono()

  app.get('/api/highscores', (c) => {
    const payload: HighscoreListPayload = { top: getTopScores() }
    return c.json(payload)
  })

  app.post('/api/highscores', async (c) => {
    let body: unknown
    try {
      body = await c.req.json()
    } catch {
      return c.json({ error: 'invalid json' }, 400)
    }
    const { name, score, zone } = (body ?? {}) as Record<string, unknown>
    const nameResult = validateNickname(typeof name === 'string' ? name : '')
    if (!nameResult.ok) return c.json({ error: nameResult.reason }, 400)
    const safeScore = sanitizeScore(score)
    if (safeScore === null) return c.json({ error: 'invalid score' }, 400)

    const rank = addScore({
      name: nameResult.value,
      score: safeScore,
      zone: sanitizeZone(zone),
      at: new Date().toISOString(),
    })
    const payload: SubmitScoreResponse = { rank, top: getTopScores() }
    return c.json(payload)
  })

  // 未知のAPIパスにSPAフォールバックでindex.htmlを返さない
  app.all('/api/*', (c) => c.json({ error: 'not found' }, 404))

  if (existsSync(webDist)) {
    app.use('*', serveStatic({ root: webRoot }))
    app.get('*', serveStatic({ path: join(webRoot, 'index.html') }))
  }

  return app
}
