import { useEffect, useMemo } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import ControlBar from '../components/ControlBar'
import VideoGrid from '../components/VideoGrid'
import { useMediaStream } from '../hooks/useMediaStream'
import { useSocket } from '../hooks/useSocket'
import '../styles/RoomPage.css'

const nicknameStorageKey = 'zoom-clone-nickname'

function RoomPage() {
  const navigate = useNavigate()
  const { roomId = '' } = useParams()
  const nickname = useMemo(() => localStorage.getItem(nicknameStorageKey)?.trim() ?? '', [])
  const { localStream, isLoading, error } = useMediaStream()
  const { activityLogs, userId } = useSocket({
    roomId,
    nickname,
    enabled: Boolean(roomId && nickname),
  })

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
