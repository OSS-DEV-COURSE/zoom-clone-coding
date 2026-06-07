# 06. Peer Video Call

## PeerJS를 사용하는 이유

WebRTC 자체를 직접 다루면 시그널링과 피어 연결 생성 과정이 복잡해집니다. PeerJS는 `peer.call`, `call.answer`, `call.on("stream")` 같은 단순한 API로 1:1 미디어 연결을 빠르게 구성할 수 있게 도와줍니다.

## Peer 객체 생성 흐름

1. `usePeerConnection` 훅에서 `userId`를 기준으로 `new Peer(userId)`를 생성합니다.
2. Peer가 `open` 상태가 되면 Peer ID가 사용할 준비가 끝난 것으로 간주합니다.
3. 그 이후에 Socket.IO의 `join-room` 이벤트를 보내 같은 roomId에 입장합니다.

## call을 거는 흐름

1. 기존 사용자는 `user-joined` 이벤트를 받습니다.
2. 새 사용자의 `userId`를 사용해 `peer.call(remoteUserId, localStream)`을 호출합니다.
3. `call.on("stream")`에서 상대방의 `remoteStream`을 받아 상태에 저장합니다.

## call을 받는 흐름

1. 새로 입장한 사용자는 기존 사용자의 call을 `peer.on("call")`로 받습니다.
2. `call.answer(localStream)`으로 자신의 스트림을 응답합니다.
3. `call.on("stream")`에서 상대방 스트림을 받아 화면에 표시합니다.

## remote stream 관리 방식

- `remoteStreams`는 배열로 관리합니다.
- 각 항목은 아래 구조를 가집니다.

```ts
{
  userId: string
  nickname?: string
  stream: MediaStream
}
```

- `user-left` 이벤트를 받거나 call이 닫히면 해당 `userId`의 stream을 배열에서 제거합니다.

## 테스트 방법

1. 루트 디렉터리에서 서버와 클라이언트를 실행합니다.

```bash
npm run dev
```

2. 첫 번째 브라우저에서 회의방에 입장합니다.
3. 두 번째 브라우저 또는 두 번째 탭에서 같은 `roomId`로 입장합니다.
4. 두 브라우저에서 서로의 영상이 표시되는지 확인합니다.
5. 한 사용자가 나가면 다른 쪽 화면에서 해당 영상이 사라지는지 확인합니다.

## 현재 한계점

- 이번 단계는 2명 연결을 우선 목표로 합니다.
- 여러 명이 동시에 입장할 때의 연결 중복이나 레이아웃 확장은 다음 단계에서 다룹니다.
- 원격 사용자 닉네임은 입장 이벤트를 통해 알 수 있을 때만 정확히 반영됩니다.
