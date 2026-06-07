const controls = [
  { label: '마이크', tone: 'default' },
  { label: '비디오', tone: 'default' },
  { label: '채팅', tone: 'default' },
  { label: '나가기', tone: 'danger' },
] as const

function ControlBar() {
  return (
    <footer className="control-bar" aria-label="회의 컨트롤바">
      <div className="control-bar-inner">
        {controls.map((control) => (
          <button
            key={control.label}
            type="button"
            className={control.tone === 'danger' ? 'control-button danger' : 'control-button'}
          >
            {control.label}
          </button>
        ))}
      </div>
    </footer>
  )
}

export default ControlBar
