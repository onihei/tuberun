import { useEffect } from 'react'
import { fetchHighscores } from '../lib/api'
import { useGameStore } from '../stores/game-store'

interface Props {
  onStart: () => void
  onChangeName: () => void
}

export function TitlePage({ onStart, onChangeName }: Props) {
  const name = useGameStore((s) => s.name)
  const best = useGameStore((s) => s.best)
  const topScores = useGameStore((s) => s.topScores)
  const setTopScores = useGameStore((s) => s.setTopScores)

  // PC: Enter / Space でも開始できるようにする
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return
      if (e.key === 'Enter' || e.key === ' ') onStart()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onStart])

  useEffect(() => {
    let cancelled = false
    fetchHighscores()
      .then((top) => {
        if (!cancelled) setTopScores(top)
      })
      .catch(() => {
        // サーバ未起動でもローカルプレイは可能
      })
    return () => {
      cancelled = true
    }
  }, [setTopScores])

  return (
    <div className="page title-page" onPointerUp={onStart}>
      <div className="title-top safe-top">
        <div className="title-player">
          {name} さん
          <button
            type="button"
            className="btn-link"
            onClick={(e) => {
              e.stopPropagation()
              onChangeName()
            }}
            onPointerUp={(e) => e.stopPropagation()}
          >
            変更
          </button>
        </div>
        {best > 0 && <div className="title-best">BEST {best.toLocaleString()}</div>}
      </div>

      <div className="title-center">
        <h1 className="title-logo">
          TUBE<span className="title-logo-accent">RUN</span>
        </h1>
        <p className="title-tagline">チューブを駆け抜けろ</p>
        <div className="title-start">TAP TO START</div>
      </div>

      <div className="title-bottom safe-bottom">
        {topScores.length > 0 && (
          <div className="ranking">
            <div className="ranking-title">RANKING</div>
            {topScores.slice(0, 5).map((e, i) => (
              <div className="ranking-row" key={`${e.at}-${i}`}>
                <span className="ranking-pos">{i + 1}</span>
                <span className="ranking-name">{e.name}</span>
                <span className="ranking-score">{e.score.toLocaleString()}</span>
              </div>
            ))}
          </div>
        )}
        <div className="title-hint">スワイプ / ←→キー で回転</div>
      </div>
    </div>
  )
}
