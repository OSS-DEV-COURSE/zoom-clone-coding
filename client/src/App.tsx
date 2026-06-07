import { useEffect, useMemo, useRef, useState } from 'react'
import { Navigate, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import { io, type Socket } from 'socket.io-client'
import './App.css'

type Participant = {
  id: string
  name: string
  joinedAt: string
}

type RoomState = {
  roomId: string
  createdAt: string
  participantCount: number
  participants: Participant[]
}

type NavigationState = {
  displayName?: string
}

const sessionNameKey = 'zoom-clone-display-name'

async function createRoom() {
  const response = await fetch('/api/rooms', {
    method: 'POST',
  })

  if (!response.ok) {
    throw new Error('회의방 생성에 실패했습니다.')
  }

  return (await response.json()) as { roomId: string }
}

async function fetchRoom(roomId: string) {
  const response = await fetch(`/api/rooms/${roomId}`)

  if (!response.ok) {
    throw new Error('회의방을 찾을 수 없습니다.')
  }

  return (await response.json()) as RoomState
}

function normalizeRoomId(value: string) {
  return value.replace(/[^a-zA-Z0-9]/g, '').slice(0, 8).toUpperCase()
}

function formatJoinedTime(joinedAt: string) {
  return new Intl.DateTimeFormat('ko-KR', {
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(joinedAt))
}

function HomePage() {
  const navigate = useNavigate()
  const [displayName, setDisplayName] = useState(() => sessionStorage.getItem(sessionNameKey) ?? '')
  const [roomId, setRoomId] = useState('')
  const [errorMessage, setErrorMessage] = useState('')
  const [isCreating, setIsCreating] = useState(false)
  const [isJoining, setIsJoining] = useState(false)

  const canSubmit = displayName.trim().length > 1

  async function handleCreateRoom() {
    if (!canSubmit) {
      setErrorMessage('표시 이름을 2자 이상 입력해주세요.')
      return
    }

    try {
      setIsCreating(true)
      setErrorMessage('')
      const createdRoom = await createRoom()
      sessionStorage.setItem(sessionNameKey, displayName.trim())
      navigate(`/room/${createdRoom.roomId}`, {
        state: { displayName: displayName.trim() } satisfies NavigationState,
      })
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : '회의방 생성에 실패했습니다.')
    } finally {
      setIsCreating(false)
    }
  }

  async function handleJoinRoom(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (!canSubmit) {
      setErrorMessage('표시 이름을 2자 이상 입력해주세요.')
      return
    }

    const normalizedRoomId = normalizeRoomId(roomId)

    if (normalizedRoomId.length < 6) {
      setErrorMessage('유효한 회의 ID를 입력해주세요.')
      return
    }

    try {
      setIsJoining(true)
      setErrorMessage('')
      await fetchRoom(normalizedRoomId)
      sessionStorage.setItem(sessionNameKey, displayName.trim())
      navigate(`/room/${normalizedRoomId}`, {
        state: { displayName: displayName.trim() } satisfies NavigationState,
      })
    } catch (error) {
      setErrorMessage(error instanceof Error ? error.message : '회의방에 입장할 수 없습니다.')
    } finally {
      setIsJoining(false)
    }
  }

  return (
    <main className="shell">
      <section className="hero-panel">
        <p className="eyebrow">Stage 01</p>
        <h1>Remote room, ready in seconds.</h1>
        <p className="hero-copy">
          첫 단계에서는 회의방 생성과 입장 플로우를 완성합니다. 방을 만들고 링크 대신 회의 ID로
          진입한 뒤, 참가자 목록과 연결 상태를 확인할 수 있습니다.
        </p>
        <div className="hero-band">
          <div>
            <span>Stack</span>
            <strong>React + TypeScript + Vite</strong>
          </div>
          <div>
            <span>Realtime</span>
            <strong>Node + Express + Socket.IO</strong>
          </div>
        </div>
      </section>

      <section className="control-grid">
        <article className="card">
          <div className="card-head">
            <p className="chip">Create</p>
            <h2>새 회의방 시작</h2>
          </div>
          <label className="field">
            <span>표시 이름</span>
            <input
              value={displayName}
              onChange={(event) => setDisplayName(event.target.value)}
              placeholder="예: 이진선"
              maxLength={20}
            />
          </label>
          <button type="button" className="primary-button" onClick={handleCreateRoom} disabled={isCreating}>
            {isCreating ? '회의방 생성 중...' : '새 회의방 만들기'}
          </button>
        </article>

        <article className="card accent-card">
          <div className="card-head">
            <p className="chip warm">Join</p>
            <h2>회의 ID로 입장</h2>
          </div>
          <form className="join-form" onSubmit={handleJoinRoom}>
            <label className="field">
              <span>회의 ID</span>
              <input
                value={roomId}
                onChange={(event) => setRoomId(normalizeRoomId(event.target.value))}
                placeholder="예: A1B2C3D4"
                maxLength={8}
              />
            </label>
            <button type="submit" className="secondary-button" disabled={isJoining}>
              {isJoining ? '입장 확인 중...' : '회의방 입장'}
            </button>
          </form>
        </article>
      </section>

      {errorMessage ? <p className="error-banner">{errorMessage}</p> : null}
    </main>
  )
}

function RoomPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const params = useParams()
  const socketRef = useRef<Socket | null>(null)
  const roomId = normalizeRoomId(params.roomId ?? '')
  const navigationState = location.state as NavigationState | null
  const [displayName, setDisplayName] = useState(
    navigationState?.displayName ?? sessionStorage.getItem(sessionNameKey) ?? '',
  )
  const [roomState, setRoomState] = useState<RoomState | null>(null)
  const [participantId, setParticipantId] = useState('')
  const [statusText, setStatusText] = useState('서버에 연결 중...')
  const [errorMessage, setErrorMessage] = useState('')
  const [nameDraft, setNameDraft] = useState('')

  const currentParticipant = useMemo(
    () => roomState?.participants.find((participant) => participant.id === participantId) ?? null,
    [participantId, roomState],
  )

  useEffect(() => {
    if (!roomId) {
      navigate('/', { replace: true })
    }
  }, [navigate, roomId])

  useEffect(() => {
    if (!displayName.trim() || !roomId) {
      return
    }

    sessionStorage.setItem(sessionNameKey, displayName.trim())
    const socket = io({
      path: '/socket.io',
      transports: ['websocket'],
    })

    socketRef.current = socket

    socket.on('connect', () => {
      setStatusText('회의방에 입장하는 중...')
      socket.emit('join-room', { roomId, participantName: displayName.trim() }, (response: {
        ok: boolean
        message?: string
        room?: RoomState
        participantId?: string
      }) => {
        if (!response.ok || !response.room || !response.participantId) {
          setErrorMessage(response.message ?? '회의방에 입장할 수 없습니다.')
          setStatusText('입장 실패')
          return
        }

        setParticipantId(response.participantId)
        setRoomState(response.room)
        setStatusText('연결 완료')
        setErrorMessage('')
      })
    })

    socket.on('room-state', (nextRoomState: RoomState) => {
      setRoomState(nextRoomState)
    })

    socket.on('disconnect', () => {
      setStatusText('연결이 종료되었습니다.')
    })

    return () => {
      socket.emit('leave-room')
      socket.disconnect()
      socketRef.current = null
    }
  }, [displayName, roomId])

  function handleSaveName(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()

    if (nameDraft.trim().length < 2) {
      setErrorMessage('표시 이름을 2자 이상 입력해주세요.')
      return
    }

    setDisplayName(nameDraft.trim())
    setErrorMessage('')
  }

  function handleLeaveRoom() {
    socketRef.current?.emit('leave-room')
    socketRef.current?.disconnect()
    navigate('/')
  }

  async function handleCopyRoomId() {
    try {
      await navigator.clipboard.writeText(roomId)
      setStatusText('회의 ID를 복사했습니다.')
    } catch {
      setStatusText('클립보드 복사에 실패했습니다.')
    }
  }

  if (!displayName.trim()) {
    return (
      <main className="room-shell centered-shell">
        <section className="identity-card">
          <p className="eyebrow">Participant setup</p>
          <h1>회의에 사용할 이름을 입력하세요.</h1>
          <form onSubmit={handleSaveName} className="join-form">
            <label className="field">
              <span>표시 이름</span>
              <input value={nameDraft} onChange={(event) => setNameDraft(event.target.value)} />
            </label>
            <button type="submit" className="primary-button">
              이름 저장 후 입장
            </button>
          </form>
          {errorMessage ? <p className="error-banner">{errorMessage}</p> : null}
        </section>
      </main>
    )
  }

  return (
    <main className="room-shell">
      <section className="stage-board">
        <div className="stage-meta">
          <p className="eyebrow">Meeting room</p>
          <div className="stage-actions">
            <span className="status-pill">{statusText}</span>
            <button type="button" className="ghost-button" onClick={handleCopyRoomId}>
              ID 복사
            </button>
            <button type="button" className="ghost-button danger" onClick={handleLeaveRoom}>
              나가기
            </button>
          </div>
        </div>

        <div className="stage-grid">
          <article className="screen-panel">
            <div className="screen-copy">
              <h1>{roomId}</h1>
              <p>영상/음성, 채팅, 화면 공유는 다음 단계에서 이 화면에 이어서 구현합니다.</p>
            </div>
            <div className="tile-grid">
              {roomState?.participants.map((participant) => (
                <div
                  key={participant.id}
                  className={participant.id === participantId ? 'video-tile active' : 'video-tile'}
                >
                  <span>{participant.id === participantId ? 'You' : 'Guest'}</span>
                  <strong>{participant.name}</strong>
                </div>
              ))}
            </div>
          </article>

          <aside className="side-panel">
            <article className="sidebar-card">
              <p className="chip">Me</p>
              <h2>{currentParticipant?.name ?? displayName}</h2>
              <p className="muted-copy">현재 단계에서는 참가자 목록 동기화와 안전한 입장/퇴장 정리에 집중합니다.</p>
            </article>

            <article className="sidebar-card">
              <div className="sidebar-header">
                <h2>참가자</h2>
                <span>{roomState?.participantCount ?? 0}명</span>
              </div>
              <ul className="participant-list">
                {roomState?.participants.map((participant) => (
                  <li key={participant.id}>
                    <div>
                      <strong>{participant.name}</strong>
                      <span>{participant.id === participantId ? '나' : '참가자'}</span>
                    </div>
                    <time>{formatJoinedTime(participant.joinedAt)}</time>
                  </li>
                ))}
              </ul>
            </article>
          </aside>
        </div>

        {errorMessage ? <p className="error-banner">{errorMessage}</p> : null}
      </section>
    </main>
  )
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<HomePage />} />
      <Route path="/room/:roomId" element={<RoomPage />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default App
