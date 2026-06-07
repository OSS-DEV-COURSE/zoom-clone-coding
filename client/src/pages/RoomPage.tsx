import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import ControlBar from '../components/ControlBar'
import VideoGrid from '../components/VideoGrid'
import { useMediaStream } from '../hooks/useMediaStream'
import { usePeerConnection } from '../hooks/usePeerConnection'
import '../styles/RoomPage.css'

const nicknameStorageKey = 'zoom-clone-nickname'

function RoomPage() {
  const navigate = useNavigate()
  const { roomId = '' } = useParams()
  const nickname = useMemo(() => localStorage.getItem(nicknameStorageKey)?.trim() ?? '', [])
  const { localStream, isLoading, error } = useMediaStream()
  const [isAudioEnabled, setIsAudioEnabled] = useState(true)
  const [isVideoEnabled, setIsVideoEnabled] = useState(true)
  const { activityLogs, remoteStreams, remoteMediaStates, userId, isPeerReady } = usePeerConnection({
    roomId,
    nickname,
    localStream,
    mediaState: {
      isAudioEnabled,
      isVideoEnabled,
    },
    enabled: Boolean(roomId && nickname && localStream && !error),
  })

  useEffect(() => {
    if (!nickname) {
      navigate('/', { replace: true })
    }
  }, [navigate, nickname])

  useEffect(() => {
    if (!localStream) {
      return
    }

    localStream.getAudioTracks().forEach((track) => {
      track.enabled = isAudioEnabled
    })
  }, [isAudioEnabled, localStream])

  useEffect(() => {
    if (!localStream) {
      return
    }

    localStream.getVideoTracks().forEach((track) => {
      track.enabled = isVideoEnabled
    })
  }, [isVideoEnabled, localStream])

  function handleToggleAudio() {
    setIsAudioEnabled((previousState) => !previousState)
  }

  function handleToggleVideo() {
    setIsVideoEnabled((previousState) => !previousState)
  }

  if (!nickname) {
    return null
  }

  return (
    <main className="room-layout">
      <section className="room-shell">
        <header className="room-header">
          <div>
            <p className="room-kicker">Meeting Room</p>
            <h1>{roomId}</h1>
          </div>
          <div className="room-user">
            <span>현재 사용자</span>
            <strong>{nickname}</strong>
          </div>
        </header>

        <section className="room-body">
          <div className="room-stage">
            <VideoGrid
              localStream={localStream}
              remoteStreams={remoteStreams}
              remoteMediaStates={remoteMediaStates}
              nickname={nickname}
              isVideoEnabled={isVideoEnabled}
              isLoading={isLoading}
              error={error}
            />
          </div>

          <aside className="room-sidebar">
            <div className="room-panel">
              <p className="room-panel-label">Connection</p>
              <h2>연결 상태</h2>
              <p>
                {isLoading
                  ? '카메라와 마이크 권한을 요청하는 중입니다.'
                  : error
                    ? 'Peer 연결 전에 미디어 권한이 먼저 필요합니다.'
                    : isPeerReady
                      ? 'Peer 연결 준비가 완료되었습니다.'
                      : 'Peer 연결을 준비하는 중입니다.'}
              </p>
            </div>

            <div className="room-panel">
              <p className="room-panel-label">Activity</p>
              <h2>회의방 이벤트</h2>
              <p>같은 roomId에 누가 들어오고 나가는지 이 영역에서 확인합니다.</p>
              <ul className="activity-list">
                {activityLogs.length === 0 ? (
                  <li className="activity-empty">아직 입장/퇴장 이벤트가 없습니다.</li>
                ) : (
                  activityLogs.map((log) => <li key={log.id}>{log.message}</li>)
                )}
              </ul>
            </div>

            <div className="room-panel muted">
              <p className="room-panel-label">Session</p>
              <h2>기본 정보</h2>
              <dl className="room-meta">
                <div>
                  <dt>회의 ID</dt>
                  <dd>{roomId}</dd>
                </div>
                <div>
                  <dt>닉네임</dt>
                  <dd>{nickname}</dd>
                </div>
                <div>
                  <dt>userId</dt>
                  <dd>{userId}</dd>
                </div>
                <div>
                  <dt>미디어 상태</dt>
                  <dd>{isLoading ? '권한 요청 중' : error ? '연결 실패' : '연결 완료'}</dd>
                </div>
                <div>
                  <dt>마이크 상태</dt>
                  <dd>{isAudioEnabled ? '켜짐' : '꺼짐'}</dd>
                </div>
                <div>
                  <dt>카메라 상태</dt>
                  <dd>{isVideoEnabled ? '켜짐' : '꺼짐'}</dd>
                </div>
                <div>
                  <dt>원격 참가자 수</dt>
                  <dd>{remoteStreams.length}명</dd>
                </div>
              </dl>
            </div>
          </aside>
        </section>
      </section>

      <ControlBar
        isAudioEnabled={isAudioEnabled}
        isVideoEnabled={isVideoEnabled}
        onToggleAudio={handleToggleAudio}
        onToggleVideo={handleToggleVideo}
      />
    </main>
  )
}

export default RoomPage
