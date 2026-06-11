import { useCallback, useEffect } from 'react'
import { audio } from '../audio/audio-engine'
import { runtime } from '../game/runtime'
import { useSwipe } from '../hooks/useSwipe'
import { useGameStore } from '../stores/game-store'
import { GameOverOverlay } from './GameOverOverlay'
import { HUD } from './HUD'

interface Props {
  onRetry: () => void
  onTitle: () => void
}

const COUNTDOWN_STEP_MS = 700

export function GamePage({ onRetry, onTitle }: Props) {
  const phase = useGameStore((s) => s.phase)
  const runSeq = useGameStore((s) => s.runSeq)

  // カウントダウン → スタート
  useEffect(() => {
    const { setCountdown, setPhase } = useGameStore.getState()
    const timers: ReturnType<typeof setTimeout>[] = []
    for (let i = 0; i < 3; i++) {
      timers.push(
        setTimeout(() => {
          setCountdown(3 - i)
          audio.playSe('count')
        }, i * COUNTDOWN_STEP_MS),
      )
    }
    timers.push(
      setTimeout(() => {
        setCountdown(0) // "GO!"
        audio.playSe('go')
        runtime.start()
        setPhase('playing')
        audio.startBgm('game')
        audio.setIntensity(0.3)
      }, 3 * COUNTDOWN_STEP_MS),
    )
    timers.push(
      setTimeout(() => setCountdown(null), 3 * COUNTDOWN_STEP_MS + 650),
    )
    return () => timers.forEach(clearTimeout)
  }, [runSeq])

  const handleSwipe = useCallback((dir: -1 | 1) => {
    if (useGameStore.getState().phase !== 'playing') return
    if (runtime.swipe(dir)) {
      audio.playSe('swipe')
      useGameStore.getState().bumpSwipe()
    }
  }, [])

  const swipeHandlers = useSwipe(handleSwipe)

  // PCキーボード
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.repeat) return
      if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') handleSwipe(-1)
      if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') handleSwipe(1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [handleSwipe])

  // バックグラウンド移行で一時停止
  useEffect(() => {
    const onVisibility = () => {
      const s = useGameStore.getState()
      if (document.hidden && s.phase === 'playing') {
        s.setPhase('paused')
        audio.stopBgm(0.2)
      }
    }
    document.addEventListener('visibilitychange', onVisibility)
    return () => document.removeEventListener('visibilitychange', onVisibility)
  }, [])

  const resume = useCallback(() => {
    useGameStore.getState().setPhase('playing')
    audio.startBgm('game')
  }, [])

  return (
    <div className="page game-page">
      {/* 画面全域スワイプ領域（HUDより下のレイヤー） */}
      <div className="swipe-layer" {...swipeHandlers} />
      <HUD />
      {phase === 'paused' && (
        <div className="page overlay" onPointerUp={resume}>
          <div className="paused-card">
            <div className="paused-title">一時停止</div>
            <div className="paused-hint">タップで再開</div>
          </div>
        </div>
      )}
      {phase === 'gameover' && <GameOverOverlay onRetry={onRetry} onTitle={onTitle} />}
    </div>
  )
}
