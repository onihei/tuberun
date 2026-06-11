import { validateNickname } from '@tuberun/shared'
import { useState } from 'react'

interface Props {
  existingName: string | null
  /** タイトルの「変更」から来たときは復帰高速パスを使わず入力欄を出す */
  editMode?: boolean
  submitting: boolean
  onEnter: (name: string) => void
}

/**
 * 初回入場画面。「入室」がユーザージェスチャーとなり、
 * ここで AudioContext を初期化（unlock）してからタイトルへ進む。
 */
export function WelcomePage({ existingName, editMode = false, submitting, onEnter }: Props) {
  const isReturning = existingName != null && !editMode
  const [value, setValue] = useState(editMode ? (existingName ?? '') : '')
  const [error, setError] = useState<string | null>(null)

  const handleSubmit = () => {
    if (submitting) return
    if (isReturning && existingName) {
      onEnter(existingName)
      return
    }
    const result = validateNickname(value)
    if (!result.ok) {
      setError(result.reason)
      return
    }
    onEnter(result.value)
  }

  return (
    <div className="page welcome-page">
      <div className="welcome-card">
        <div className="welcome-logo">TUBE RUN</div>
        {isReturning ? (
          <>
            <h2 className="welcome-heading">ようこそ</h2>
            <div className="welcome-name">{existingName} さん</div>
          </>
        ) : (
          <>
            <h2 className="welcome-heading">ニックネームを入力</h2>
            <input
              className="welcome-input"
              value={value}
              maxLength={20}
              placeholder="20文字まで"
              onChange={(e) => {
                setValue(e.target.value)
                setError(null)
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') handleSubmit()
              }}
            />
            {error && <div className="welcome-error">{error}</div>}
          </>
        )}
        <button
          type="button"
          className="btn btn-primary welcome-enter"
          disabled={submitting}
          onClick={handleSubmit}
        >
          入　室
        </button>
      </div>
    </div>
  )
}
