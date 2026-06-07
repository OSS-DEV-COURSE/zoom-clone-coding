import { useEffect, useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import ControlBar from '../components/ControlBar'
import VideoGrid from '../components/VideoGrid'
import '../styles/RoomPage.css'

const nicknameStorageKey = 'zoom-clone-nickname'

function RoomPage() {
  const navigate = useNavigate()
  const { roomId = '' } = useParams()
  const nickname = useMemo(() => localStorage.getItem(nicknameStorageKey)?.trim() ?? '', [])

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
            <VideoGrid nickname={nickname} />
          </div>

          <aside className="room-sidebar">
            <div className="room-panel">
              <p className="room-panel-label">Side Panel</p>
              <h2>오른쪽 패널 영역</h2>
              <p>
                참가자 목록, 채팅, 공유 화면 정보는 다음 단계부터 이 영역에 차례대로 연결합니다.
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
