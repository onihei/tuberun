import { useMemo, useRef } from 'react'
import type { PointerEvent as ReactPointerEvent } from 'react'

const SWIPE_THRESHOLD_PX = 26

export interface SwipeHandlers {
  onPointerDown: (e: ReactPointerEvent) => void
  onPointerMove: (e: ReactPointerEvent) => void
  onPointerUp: (e: ReactPointerEvent) => void
  onPointerCancel: (e: ReactPointerEvent) => void
}

/**
 * 画面のどこでも使える左右スワイプ。閾値を超えるたびに発火し
 * アンカーを更新するので、長いドラッグで連続レーン移動できる。
 * Pointer Events なのでタッチ・マウス両対応。
 */
export function useSwipe(onSwipe: (dir: -1 | 1) => void): SwipeHandlers {
  const state = useRef<{ pointerId: number | null; anchorX: number }>({
    pointerId: null,
    anchorX: 0,
  })
  const onSwipeRef = useRef(onSwipe)
  onSwipeRef.current = onSwipe

  return useMemo<SwipeHandlers>(() => {
    const end = (e: ReactPointerEvent) => {
      if (state.current.pointerId !== e.pointerId) return
      state.current.pointerId = null
    }
    return {
      onPointerDown: (e) => {
        // 2本目の指でアンカーを上書きしない
        if (state.current.pointerId !== null) return
        state.current.pointerId = e.pointerId
        state.current.anchorX = e.clientX
        e.currentTarget.setPointerCapture?.(e.pointerId)
      },
      onPointerMove: (e) => {
        if (state.current.pointerId !== e.pointerId) return
        const dx = e.clientX - state.current.anchorX
        if (Math.abs(dx) >= SWIPE_THRESHOLD_PX) {
          onSwipeRef.current(dx > 0 ? 1 : -1)
          state.current.anchorX = e.clientX
        }
      },
      onPointerUp: end,
      onPointerCancel: end,
    }
  }, [])
}
