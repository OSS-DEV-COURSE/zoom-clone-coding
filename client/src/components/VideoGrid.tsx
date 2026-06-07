import VideoTile from './VideoTile'
import type { RemoteMediaStateMap, RemoteStream } from '../types/meeting'

type VideoGridProps = {
  localStream: MediaStream | null
  remoteStreams: RemoteStream[]
  remoteMediaStates: RemoteMediaStateMap
  nickname: string
  isVideoEnabled: boolean
  isLoading: boolean
  error: string | null
}

function getVideoGridClassName(participantCount: number) {
  if (participantCount <= 1) {
    return 'video-grid-tiles layout-single'
  }

  if (participantCount === 2) {
    return 'video-grid-tiles layout-duo'
  }

  if (participantCount <= 4) {
    return 'video-grid-tiles layout-quad'
  }

  return 'video-grid-tiles layout-auto'
}

function VideoGrid({
  localStream,
  remoteStreams,
  remoteMediaStates,
  nickname,
  isVideoEnabled,
  isLoading,
  error,
}: VideoGridProps) {
  const participantCount = remoteStreams.length + 1
  const gridClassName = getVideoGridClassName(participantCount)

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
        <div className={gridClassName}>
          <VideoTile
            stream={localStream}
            nickname={nickname}
            isVideoEnabled={isVideoEnabled}
            muted
            isLocal
          />
          {remoteStreams.map((remoteStream) => (
            <VideoTile
              key={remoteStream.userId}
              stream={remoteStream.stream}
              nickname={remoteStream.nickname}
              isVideoEnabled={
                remoteMediaStates[remoteStream.userId]?.isVideoEnabled ?? true
              }
            />
          ))}
        </div>
      ) : null}
    </section>
  )
}

export default VideoGrid
