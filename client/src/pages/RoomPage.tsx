import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import '../styles/RoomPage.css'

const nicknameStorageKey = 'zoom-clone-nickname'

function RoomPage() {
  const { roomId = '' } = useParams()
  const nickname = useMemo(() => localStorage.getItem(nicknameStorageKey) ?? '이름 없음', [])

  return (
    <main className="room-page">
      <section className="room-card">
        <p className="room-kicker">Room Page</p>
        <h1>{roomId}</h1>
        <p className="room-description">현재 입장한 사용자: {nickname}</p>
        <p className="room-note">이번 단계에서는 회의 ID를 확인하는 화면까지만 구현합니다.</p>
        <Link to="/" className="room-link">
          홈으로 돌아가기
        </Link>
      </section>
    </main>
  )
}

export default RoomPage
