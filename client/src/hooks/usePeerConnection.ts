import { useEffect, useMemo, useRef, useState } from 'react'
import Peer, { type MediaConnection } from 'peerjs'
import { io, type Socket } from 'socket.io-client'
import type {
  MediaState,
  MediaStateUpdate,
  Participant,
  RemoteStream,
} from '../types/meeting'

type ActivityLog = {
  id: string
  message: string
}

type UsePeerConnectionOptions = {
  roomId: string
  nickname: string
  localStream: MediaStream | null
  mediaState: MediaState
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
  mediaState,
  enabled = true,
}: UsePeerConnectionOptions): UsePeerConnectionResult {
  const userId = useMemo(() => getOrCreateUserId(), [])
  const [activityLogs, setActivityLogs] = useState<ActivityLog[]>([])
  const [remoteStreams, setRemoteStreams] = useState<RemoteStream[]>([])
  const [isPeerReady, setIsPeerReady] = useState(false)
  const callsRef = useRef<Map<string, MediaConnection>>(new Map())
  const nicknamesRef = useRef<Map<string, string>>(new Map())
  const socketRef = useRef<Socket | null>(null)
  const mediaStateRef = useRef(mediaState)

  useEffect(() => {
    mediaStateRef.current = mediaState
  }, [mediaState])

  useEffect(() => {
    if (!enabled || !roomId.trim() || !nickname.trim() || !localStream) {
      return
    }

    const socket: Socket = io({
      path: '/socket.io',
      transports: ['websocket'],
    })

    socketRef.current = socket

    const peer = new Peer(userId)
    const calls = callsRef.current
    const nicknames = nicknamesRef.current

    function addLog(message: string) {
      console.log(message)
      setActivityLogs((previousLogs) => [
        { id: crypto.randomUUID(), message },
        ...previousLogs,
      ].slice(0, 8))
    }

    function removeRemoteParticipant(remoteUserId: string) {
      calls.delete(remoteUserId)
      nicknames.delete(remoteUserId)
      setRemoteStreams((previousStreams) =>
        previousStreams.filter((stream) => stream.userId !== remoteUserId),
      )
    }

    function bindCallEvents(call: MediaConnection, remoteUserId: string, remoteNickname?: string) {
      if (remoteNickname) {
        nicknames.set(remoteUserId, remoteNickname)
      }

      call.on('stream', (stream) => {
        const resolvedNickname =
          remoteNickname ??
          nicknames.get(remoteUserId) ??
          remoteUserId

        setRemoteStreams((previousStreams) =>
          upsertRemoteStream(previousStreams, {
            userId: remoteUserId,
            nickname: resolvedNickname,
            stream,
          }),
        )
      })

      call.on('close', () => {
        removeRemoteParticipant(remoteUserId)
      })

      call.on('error', () => {
        removeRemoteParticipant(remoteUserId)
      })
    }

    peer.on('open', () => {
      setIsPeerReady(true)
      socket.emit('join-room', {
        roomId,
        userId,
        nickname,
      })
      socket.emit('user-media-state-changed', {
        roomId,
        userId,
        isAudioEnabled: mediaStateRef.current.isAudioEnabled,
        isVideoEnabled: mediaStateRef.current.isVideoEnabled,
      })
    })

    peer.on('call', (call) => {
      const remoteUserId = call.peer
      const metadata = call.metadata as Partial<Participant> | undefined
      const remoteNickname =
        metadata?.nickname ??
        nicknames.get(remoteUserId) ??
        remoteUserId

      if (calls.has(remoteUserId)) {
        call.close()
        return
      }

      calls.set(remoteUserId, call)

      call.answer(localStream)
      bindCallEvents(call, remoteUserId, remoteNickname)
    })

    socket.on('user-joined', ({ userId: remoteUserId, nickname: remoteNickname }: Participant) => {
      nicknames.set(remoteUserId, remoteNickname)
      addLog(`새 참가자 입장: ${remoteNickname}`)

      if (remoteUserId === userId) {
        return
      }

      if (calls.has(remoteUserId)) {
        return
      }

      const call = peer.call(remoteUserId, localStream, {
        metadata: {
          userId,
          nickname,
        } satisfies Participant,
      })

      if (!call) {
        return
      }

      calls.set(remoteUserId, call)
      bindCallEvents(call, remoteUserId, remoteNickname)
    })

    socket.on('user-left', ({ userId: leftUserId }: { userId: string }) => {
      addLog(`참가자 퇴장: ${leftUserId}`)
      calls.get(leftUserId)?.close()
      removeRemoteParticipant(leftUserId)
    })

    socket.on('user-media-state-updated', ({
      userId: remoteUserId,
      nickname: remoteNickname,
      isAudioEnabled,
    }: MediaStateUpdate) => {
      if (remoteUserId === userId) {
        return
      }

      const resolvedNickname = remoteNickname || nicknames.get(remoteUserId) || remoteUserId
      nicknames.set(remoteUserId, resolvedNickname)
      addLog(
        isAudioEnabled
          ? `${resolvedNickname}님이 음소거를 해제했습니다.`
          : `${resolvedNickname}님이 음소거했습니다.`,
      )
    })

    return () => {
      socket.emit('leave-room')
      socket.disconnect()
      socketRef.current = null
      calls.forEach((call) => call.close())
      calls.clear()
      nicknames.clear()
      peer.destroy()
      setRemoteStreams([])
      setIsPeerReady(false)
    }
  }, [
    enabled,
    localStream,
    nickname,
    roomId,
    userId,
  ])

  useEffect(() => {
    if (!enabled || !roomId.trim() || !socketRef.current) {
      return
    }

    socketRef.current.emit('user-media-state-changed', {
      roomId,
      userId,
      isAudioEnabled: mediaState.isAudioEnabled,
      isVideoEnabled: mediaState.isVideoEnabled,
    })
  }, [
    enabled,
    mediaState.isAudioEnabled,
    mediaState.isVideoEnabled,
    roomId,
    userId,
  ])

  return {
    userId,
    activityLogs,
    remoteStreams,
    isPeerReady,
  }
}
