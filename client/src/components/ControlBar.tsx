type ControlBarProps = {
  isAudioEnabled: boolean
  onToggleAudio: () => void
}

function ControlBar({ isAudioEnabled, onToggleAudio }: ControlBarProps) {
  return (
    <footer className="control-bar" aria-label="회의 컨트롤바">
      <div className="control-bar-inner">
        <button
          type="button"
          aria-pressed={!isAudioEnabled}
          onClick={onToggleAudio}
          className={isAudioEnabled ? 'control-button' : 'control-button inactive'}
        >
          {isAudioEnabled ? '음소거' : '음소거 해제'}
        </button>
        <button type="button" className="control-button">
          비디오
        </button>
        <button type="button" className="control-button">
          채팅
        </button>
        <button type="button" className="control-button danger">
          나가기
        </button>
      </div>
    </footer>
  )
}

export default ControlBar
