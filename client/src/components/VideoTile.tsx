import { useEffect, useRef } from 'react'

type VideoTileProps = {
  stream: MediaStream | null
  nickname: string
  isVideoEnabled?: boolean
  muted?: boolean
  isLocal?: boolean
}

function VideoTile({
  stream,
  nickname,
  isVideoEnabled = true,
  muted = false,
  isLocal = false,
}: VideoTileProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null)

  useEffect(() => {
    const videoElement = videoRef.current

    if (!videoElement) {
      return
    }

    videoElement.srcObject = stream

    return () => {
      videoElement.srcObject = null
    }
  }, [stream])

  return (
    <article className={isVideoEnabled ? 'video-tile' : 'video-tile video-tile-off'}>
      <div className="video-tile-badge">{isLocal ? 'ME' : 'GUEST'}</div>
      {stream && isVideoEnabled ? (
        <video
          ref={videoRef}
          className="video-element"
          autoPlay
          playsInline
          muted={muted}
        />
      ) : null}
      <div className="video-tile-content">
        <strong>{nickname}</strong>
        <p>
          {isVideoEnabled
            ? isLocal
              ? '내 카메라와 마이크가 연결되었습니다'
              : '카메라를 준비 중입니다'
            : '비디오 꺼짐'}
        </p>
      </div>
    </article>
  )
}

export default VideoTile
