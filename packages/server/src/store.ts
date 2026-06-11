import { mkdirSync, readFileSync } from 'node:fs'
import { writeFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  HIGHSCORE_TOP,
  insertScore,
  type ScoreEntry,
} from '@tuberun/shared'

const here = dirname(fileURLToPath(import.meta.url))
const dataDir = process.env.TUBERUN_DATA_DIR ?? join(here, '..', 'data')
const dataFile = join(dataDir, 'highscores.json')

function load(): ScoreEntry[] {
  try {
    const raw = readFileSync(dataFile, 'utf8')
    const parsed: unknown = JSON.parse(raw)
    if (!Array.isArray(parsed)) return []
    return parsed.filter(
      (e): e is ScoreEntry =>
        typeof e === 'object' &&
        e !== null &&
        typeof (e as ScoreEntry).name === 'string' &&
        typeof (e as ScoreEntry).score === 'number',
    )
  } catch {
    return []
  }
}

let scores: ScoreEntry[] = load()
let pendingWrite: Promise<void> = Promise.resolve()

function persist(): void {
  const snapshot = JSON.stringify(scores)
  pendingWrite = pendingWrite
    .then(() => writeFile(dataFile, snapshot, 'utf8'))
    .catch((err) => {
      console.error('highscore persist failed:', err)
    })
}

export function getTopScores(): ScoreEntry[] {
  return scores.slice(0, HIGHSCORE_TOP)
}

export function addScore(entry: ScoreEntry): number {
  const { list, rank } = insertScore(scores, entry)
  scores = list
  persist()
  return rank
}

mkdirSync(dataDir, { recursive: true })
