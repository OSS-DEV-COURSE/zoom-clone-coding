import { useEffect, useMemo, useState } from 'react'
import { io, type Socket } from 'socket.io-client'

type ActivityLog = {
  id: string
  message: string
}

type UseSocketOptions = {
  roomId: string
  nickname: string
  enabled?: boolean
}

type UseSocketResult = {
  activityLogs: ActivityLog[]
  userId: string
}

const userIdStorageKey = 'zoom-clone-user-id'

function getOrCreateUserId() {
  const storedUserId = localStorage.getItem(userIdStorageKey)?.trim()

  if (storedUserId) {
    return storedUserId
  }

  const nextUserId = crypto.randomUUID()
  localStorage.setItem(userIdStorageKey, nextUserId)
  return nextUserId
}

export function useSocket({ roomId, nickname, enabled = true }: UseSocketOptions): UseSocketResult {
  const userId = useMemo(() => getOrCreateUserId(), [])
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([])

  useEffect(() => {
    if (!enabled || !roomId.trim() || !nickname.trim()) {
      return
    }

    const socket: Socket = io({
      path: '/socket.io',
      transports: ['websocket'],
    })

    socket.on('connect', () => {
      socket.emit('join-room', {
        roomId,
        userId,
        nickname,
      })
    })

    socket.on('user-joined', ({ nickname: joinedNickname }: { userId: string; nickname: string }) => {
      const message = `새 참가자 입장: ${joinedNickname}`
      console.log(message)
      setActivityLogs((previousLogs) => [
        { id: crypto.randomUUID(), message },
        ...previousLogs,
      ].slice(0, 8))
    })

    socket.on('user-left', ({ userId: leftUserId }: { userId: string }) => {
      const message = `참가자 퇴장: ${leftUserId}`
      console.log(message)
      setActivityLogs((previousLogs) => [
        { id: crypto.randomUUID(), message },
        ...previousLogs,
      ].slice(0, 8))
    })

    return () => {
      socket.emit('leave-room')
      socket.disconnect()
    }
  }, [enabled, nickname, roomId, userId])

  return {
    activityLogs,
    userId,
  }
}
