import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import '../styles/HomePage.css'

const nicknameStorageKey = 'zoom-clone-nickname'

function normalizeRoomId(value: string) {
  return value.trim()
}

function HomePage() {
  const navigate = useNavigate()
  const [nickname, setNickname] = useState(() => localStorage.getItem(nicknameStorageKey) ?? '')
  const [roomId, setRoomId] = useState('')
  const [errorMessage, setErrorMessage] = useState('')

  useEffect(() => {
    localStorage.setItem(nicknameStorageKey, nickname)
  }, [nickname])

  function validateNickname() {
    if (!nickname.trim()) {
      setErrorMessage('닉네임을 입력해주세요.')
      return false
    }

    return true
  }

  function handleCreateRoom() {
    if (!validateNickname()) {
      return
    }

    const nextRoomId = crypto.randomUUID()
    setErrorMessage('')
    navigate(`/room/${nextRoomId}`)
  }

  function handleJoinRoom() {
    if (!validateNickname()) {
      return
    }

    if (!roomId.trim()) {
      setErrorMessage('회의 ID를 입력해주세요.')
      return
    }

    setErrorMessage('')
    navigate(`/room/${normalizeRoomId(roomId)}`)
  }

  return (
    <main className="home-page">
      <section className="home-card">
        <div className="home-copy">
          <p className="home-kicker">Meeting ready</p>
          <h1>Zoom Clone</h1>
          <p className="home-description">
            닉네임을 입력한 뒤 새 회의방을 만들거나, 기존 회의 ID로 바로 참여할 수 있습니다.
          </p>
        </div>

        <div className="home-form">
          <label className="home-field">
            <span>닉네임</span>
            <input
              type="text"
              value={nickname}
              onChange={(event) => setNickname(event.target.value)}
              placeholder="회의에서 사용할 이름을 입력하세요"
              maxLength={20}
            />
          </label>

          <label className="home-field">
            <span>회의 ID</span>
            <input
              type="text"
              value={roomId}
              onChange={(event) => setRoomId(event.target.value)}
              placeholder="참여할 회의 ID를 입력하세요"
            />
          </label>

          <div className="home-actions">
            <button type="button" className="home-button primary" onClick={handleCreateRoom}>
              새 회의 만들기
            </button>
            <button type="button" className="home-button secondary" onClick={handleJoinRoom}>
              회의 참여하기
            </button>
          </div>

          {errorMessage ? <p className="home-error">{errorMessage}</p> : null}
        </div>
      </section>
    </main>
  )
}

export default HomePage
