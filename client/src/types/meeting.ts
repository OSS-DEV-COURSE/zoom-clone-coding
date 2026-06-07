export type Participant = {
  userId: string
  nickname: string
}

export type MediaState = {
  isAudioEnabled: boolean
  isVideoEnabled: boolean
}

export type RemoteStream = {
  userId: string
  nickname: string
  stream: MediaStream
}

export type MediaStateUpdate = Participant & MediaState

export type RemoteMediaStateMap = Record<string, MediaState>
