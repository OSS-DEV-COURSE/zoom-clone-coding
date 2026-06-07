type VideoGridProps = {
  nickname: string
}

function VideoGrid({ nickname }: VideoGridProps) {
  return (
    <section className="video-grid" aria-label="회의 화면 영역">
      <div className="video-tile">
        <div className="video-tile-badge">ME</div>
        <div className="video-tile-content">
          <strong>{nickname}</strong>
          <p>카메라를 준비 중입니다</p>
        </div>
      </div>
    </section>
  )
}

export default VideoGrid
