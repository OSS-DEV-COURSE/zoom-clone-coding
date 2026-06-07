import { useEffect, useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import ControlBar from '../components/ControlBar'
import VideoGrid from '../components/VideoGrid'
import { useMediaStream } from '../hooks/useMediaStream'
import '../styles/RoomPage.css'

const nicknameStorageKey = 'zoom-clone-nickname'

function RoomPage() {
  const navigate = useNavigate()
  const { roomId = '' } = useParams()
  const nickname = useMemo(() => localStorage.getItem(nicknameStorageKey)?.trim() ?? '', [])
  const { localStream, isLoading, error } = useMediaStream()

  useEffect(() => {
    if (!nickname) {
      navigate('/', { replace: true })
    }
  }, [navigate, nickname])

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
              nickname={nickname}
              isLoading={isLoading}
              error={error}
            />
          </div>

          <aside className="room-sidebar">
            <div className="room-panel">
              <p className="room-panel-label">Media Status</p>
              <h2>내 미디어 상태</h2>
              <p>
                {isLoading
                  ? '카메라와 마이크 권한을 요청하는 중입니다.'
                  : error
                    ? '브라우저 권한 또는 장치 상태를 확인해주세요.'
                    : '카메라와 마이크 스트림을 정상적으로 연결했습니다.'}
              </p>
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
                  <dt>미디어 상태</dt>
                  <dd>{isLoading ? '권한 요청 중' : error ? '연결 실패' : '연결 완료'}</dd>
                </div>
              </dl>
            </div>
          </aside>
        </section>
      </section>

      <ControlBar />
    </main>
  )
}

export default RoomPage
