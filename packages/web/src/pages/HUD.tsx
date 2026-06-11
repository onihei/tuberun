import { useGameStore } from '../stores/game-store'

/** プレイ中のHUD。重要情報は上部に集約し、下部（親指ゾーン）は空けておく */
export function HUD() {
  const score = useGameStore((s) => s.score)
  const combo = useGameStore((s) => s.combo)
  const zone = useGameStore((s) => s.zone)
  const best = useGameStore((s) => s.best)
  const countdown = useGameStore((s) => s.countdown)
  const flashSeq = useGameStore((s) => s.flashSeq)
  const swipeCount = useGameStore((s) => s.swipeCount)
  const bonus = useGameStore((s) => s.bonus)
  const phase = useGameStore((s) => s.phase)

  return (
    <div className="hud">
      <div className="hud-top safe-top">
        <div className="hud-zone">ZONE {zone + 1}</div>
        <div className="hud-score-block">
          <div className="hud-score">{score.toLocaleString()}</div>
          {combo > 1 && <div className="hud-combo">×{combo} COMBO</div>}
        </div>
        <div className="hud-best">BEST {best.toLocaleString()}</div>
      </div>

      {bonus && (
        <div className="hud-bonus" key={bonus.seq}>
          {bonus.text}
        </div>
      )}

      {countdown !== null && (
        <div className="hud-countdown" key={countdown}>
          {countdown > 0 ? countdown : 'GO!'}
        </div>
      )}

      {phase === 'playing' && swipeCount < 3 && countdown === null && (
        <div className="hud-hint safe-bottom">← スワイプで回転 →</div>
      )}

      {flashSeq > 0 && <div className="hud-flash" key={flashSeq} />}
    </div>
  )
}
