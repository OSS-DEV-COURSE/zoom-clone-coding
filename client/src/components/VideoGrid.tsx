import VideoTile from './VideoTile'
import type { RemoteStream } from '../hooks/usePeerConnection'

type VideoGridProps = {
  localStream: MediaStream | null
  remoteStreams: RemoteStream[]
  nickname: string
  isLoading: boolean
  error: string | null
}

function VideoGrid({ localStream, remoteStreams, nickname, isLoading, error }: VideoGridProps) {
  return (
    <section className="video-grid" aria-label="회의 화면 영역">
      {isLoading ? (
        <div className="video-grid-message">
          <strong>카메라와 마이크 권한을 요청하는 중입니다.</strong>
          <p>브라우저 권한 팝업이 나타나면 허용해주세요.</p>
        </div>
      ) : null}

      {!isLoading && error ? (
        <div className="video-grid-message error">
          <strong>미디어를 불러오지 못했습니다.</strong>
          <p>{error}</p>
        </div>
      ) : null}

      {!isLoading && !error ? (
        <div className={remoteStreams.length > 0 ? 'video-grid-tiles split' : 'video-grid-tiles'}>
          <VideoTile stream={localStream} nickname={nickname} muted isLocal />
          {remoteStreams.map((remoteStream) => (
            <VideoTile
              key={remoteStream.userId}
              stream={remoteStream.stream}
              nickname={remoteStream.nickname ?? remoteStream.userId}
            />
          ))}
        </div>
      ) : null}
    </section>
  )
}

export default VideoGrid
