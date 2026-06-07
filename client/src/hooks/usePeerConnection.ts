import { useEffect, useMemo, useState } from 'react'
import Peer, { type MediaConnection } from 'peerjs'
import { io, type Socket } from 'socket.io-client'

export type RemoteStream = {
  userId: string
  nickname?: string
  stream: MediaStream
}

type ActivityLog = {
  id: string
  message: string
}

type UsePeerConnectionOptions = {
  roomId: string
  nickname: string
  localStream: MediaStream | null
  enabled?: boolean
}

type UsePeerConnectionResult = {
  userId: string
  activityLogs: ActivityLog[]
  remoteStreams: RemoteStream[]
  isPeerReady: boolean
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

function upsertRemoteStream(
  previousStreams: RemoteStream[],
  nextStream: RemoteStream,
) {
  const withoutCurrent = previousStreams.filter((stream) => stream.userId !== nextStream.userId)
  return [...withoutCurrent, nextStream]
}

export function usePeerConnection({
  roomId,
  nickname,
  localStream,
  enabled = true,
}: UsePeerConnectionOptions): UsePeerConnectionResult {
  const userId = useMemo(() => getOrCreateUserId(), [])
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([])
  const [remoteStreams, setRemoteStreams] = useState<RemoteStream[]>([])
  const [isPeerReady, setIsPeerReady] = useState(false)

  useEffect(() => {
    if (!enabled || !roomId.trim() || !nickname.trim() || !localStream) {
      return
    }

    const socket: Socket = io({
      path: '/socket.io',
      transports: ['websocket'],
    })

    const peer = new Peer(userId)
    const calls = new Map<string, MediaConnection>()
    const nicknames = new Map<string, string>()

    function addLog(message: string) {
      console.log(message)
      setActivityLogs((previousLogs) => [
        { id: crypto.randomUUID(), message },
        ...previousLogs,
      ].slice(0, 8))
    }

    function bindCallEvents(call: MediaConnection, remoteUserId: string, remoteNickname?: string) {
      call.on('stream', (stream) => {
        setRemoteStreams((previousStreams) =>
          upsertRemoteStream(previousStreams, {
            userId: remoteUserId,
            nickname: remoteNickname ?? nicknames.get(remoteUserId),
            stream,
          }),
        )
      })

      call.on('close', () => {
        setRemoteStreams((previousStreams) =>
          previousStreams.filter((stream) => stream.userId !== remoteUserId),
        )
      })
    }

    peer.on('open', () => {
      setIsPeerReady(true)
      socket.emit('join-room', {
        roomId,
        userId,
        nickname,
      })
    })

    peer.on('call', (call) => {
      const remoteUserId = call.peer
      const remoteNickname = nicknames.get(remoteUserId)

      calls.get(remoteUserId)?.close()
      calls.set(remoteUserId, call)

      call.answer(localStream)
      bindCallEvents(call, remoteUserId, remoteNickname)
    })

    socket.on('user-joined', ({ userId: remoteUserId, nickname: remoteNickname }: { userId: string; nickname: string }) => {
      nicknames.set(remoteUserId, remoteNickname)
      addLog(`새 참가자 입장: ${remoteNickname}`)

      if (remoteUserId === userId) {
        return
      }

      if (calls.has(remoteUserId)) {
        return
      }

      const call = peer.call(remoteUserId, localStream)

      if (!call) {
        return
      }

      calls.set(remoteUserId, call)
      bindCallEvents(call, remoteUserId, remoteNickname)
    })

    socket.on('user-left', ({ userId: leftUserId }: { userId: string }) => {
      addLog(`참가자 퇴장: ${leftUserId}`)
      calls.get(leftUserId)?.close()
      calls.delete(leftUserId)
      nicknames.delete(leftUserId)
      setRemoteStreams((previousStreams) =>
        previousStreams.filter((stream) => stream.userId !== leftUserId),
      )
    })

    return () => {
      socket.emit('leave-room')
      socket.disconnect()
      calls.forEach((call) => call.close())
      peer.destroy()
      setRemoteStreams([])
      setIsPeerReady(false)
    }
  }, [enabled, localStream, nickname, roomId, userId])

  return {
    userId,
    activityLogs,
    remoteStreams,
    isPeerReady,
  }
}
